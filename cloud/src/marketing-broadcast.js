import {getAudience,requestProvider,listProvider,recipientHash,digest,normalizeRecipient,LEGACY_SOURCE} from "./reactivation-campaign.js";
import {NEW_YEAR_KEY,NEW_YEAR_SUBJECT,NEW_YEAR_DESTINATIONS,newYearEmailContent} from "./new-year-email.js";

const FREE_CONTACT_CAP=1000;
const CAMPAIGNS=Object.freeze({[NEW_YEAR_KEY]:{subject:NEW_YEAR_SUBJECT,content:newYearEmailContent,destinations:NEW_YEAR_DESTINATIONS,expires:"2027-01-31"}});
const SENDER="Level Up <support@leveluphypertrophy.com>";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const rows=r=>r?.results||[];
const changes=r=>Number(r?.meta?.changes||0);
const now=()=>new Date().toISOString();
const fail=(message,status=400)=>Object.assign(Error(message),{status});
const stop=(campaign)=>{if(now().slice(0,10)>campaign.expires)throw fail("The campaign offer has expired.",409)};
const validId=value=>UUID.test(String(value||""));
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fetchJob=(env,key)=>env.DB.prepare("SELECT * FROM marketing_broadcast_jobs WHERE campaign_key=?").bind(key).first();
const setState=(env,key,state,message)=>env.DB.prepare("UPDATE marketing_broadcast_jobs SET state=?,message=?,updated_at=? WHERE campaign_key=?").bind(state,message,now(),key).run();

async function legacyCounts(env,key){
 const run=await env.DB.prepare("SELECT state FROM mass_email_jobs WHERE campaign_key=?").bind(key).first();
 const counts=await env.DB.prepare("SELECT SUM(status='accepted') AS accepted,SUM(status='unknown') AS unknown FROM reactivation_campaign_recipients WHERE campaign_key=?").bind(key).first();
 return {legacyAccepted:Number(counts?.accepted||0),legacyUnknown:Number(counts?.unknown||0),legacyWorking:run?.state==="working"};
}
async function eligible(env,key){
 const previous=await legacyCounts(env,key);
 if(previous.legacyUnknown||previous.legacyWorking)throw fail("The old campaign has unconfirmed sends. Reconcile those recipients before preparing a broadcast.",409);
 const audience=await getAudience(env,LEGACY_SOURCE);
 const old=rows(await env.DB.prepare("SELECT recipient_hash FROM reactivation_campaign_recipients WHERE campaign_key=? AND status IN ('accepted','unknown')").bind(key).all());
 const excluded=new Set(old.map(x=>x.recipient_hash));
 const recipients=audience.recipients.filter(c=>!excluded.has(c.hash));
 return {...previous,recipients,excludedCount:audience.contactCount-recipients.length,providerContactEmails:audience.providerContactEmails,
  audienceFingerprint:await digest(key+"\n"+recipients.map(c=>c.hash+"\t"+c.contactId).join("\n"))};
}
async function planCheck(env,audience,{needsSegment=false}={}){
 // Fetch current provider plan before any contact import. Fail closed to prevent
 // accidental overages (user chose the free marketing plan).
 const usage=await requestProvider(env,"/usage");
 const used=usage?.contacts?.used,limit=usage?.contacts?.limit;
 if(!Number.isInteger(used)||used<0||!Number.isInteger(limit)||limit<0)throw fail("Provider contact quota could not be verified. No contacts were uploaded.",503);
 const cap=Math.min(limit,FREE_CONTACT_CAP),existing=new Set(audience.providerContactEmails||[]);
 const newContacts=audience.recipients.filter(x=>!existing.has(x.email)).length;
 const segments=usage?.segments;
 if(needsSegment&&(!Number.isInteger(segments?.used)||!(segments.limit===null||Number.isInteger(segments.limit))))throw fail("Provider segment quota could not be verified.",503);
 const withinQuota=used+newContacts<=cap&&audience.recipients.length<=cap;
 const segmentAvailable=!needsSegment||segments.limit===null||segments.used<segments.limit;
 return {used,limit:cap,newContacts,withinQuota,segmentAvailable};
}
async function status(env,key){
 const job=await fetchJob(env,key);
 const previous=await legacyCounts(env,key);
 return {key,subject:CAMPAIGNS[key].subject,state:job?.state||"draft",recipientCount:Number(job?.recipient_count||0),
  message:job?.message||null,broadcastId:job?.broadcast_id||null,canReset:!!job&&!job.broadcast_id&&["blocked","ready"].includes(job.state),
  ...previous};
}
export function importForm(audience,segmentId){
 if(!validId(segmentId))throw fail("Invalid segment.",503);
 // A single email-only CSV; no 'unsubscribed' column means existing opt-outs
 // are never overwritten by the import. Quoted fields prevent CSV injection.
 const csv="email\r\n"+audience.map(c=>'"'+normalizeRecipient(c.email).replaceAll('"','""')+'"').join("\r\n")+"\r\n";
 const form=new FormData();
 form.append("file",new Blob([csv],{type:"text/csv"}),"level-up-consented-audience.csv");
 form.append("column_map",JSON.stringify({email:"email"}));
 form.append("on_conflict","upsert");
 form.append("segments",JSON.stringify([{id:segmentId}]));
 return form;
}
async function prepare(env,key,body){
 const campaign=CAMPAIGNS[key];stop(campaign);
 if(await fetchJob(env,key))throw fail("A broadcast is already prepared or sent. Refresh first.",409);
 const a=await eligible(env,key);
 if(!Number.isInteger(body.expectedCount)||body.expectedCount<1||body.expectedCount!==a.recipients.length||body.audienceFingerprint!==a.audienceFingerprint)throw fail("Audience changed. Verify the mailing list again.",409);
 const plan=await planCheck(env,a,{needsSegment:true});
 if(!plan.withinQuota)throw fail("The eligible audience would exceed the free 1,000-contact quota. No contacts were uploaded.",409);
 if(!plan.segmentAvailable)throw fail("No free Resend segment is available. Remove an unused segment in Resend before preparing.",409);
 const stamp=now();
 const claim=await env.DB.prepare("INSERT OR IGNORE INTO marketing_broadcast_jobs(campaign_key,state,recipient_count,audience_fingerprint,created_at,updated_at,message) VALUES(?,'preparing',?,?,?,?,?)").bind(key,a.recipients.length,a.audienceFingerprint,stamp,stamp,"Preparing the exact approved audience; no messages sent.").run();
 if(changes(claim)!==1)throw fail("Broadcast already exists.",409);
 try{
  // Store only hashes and account IDs in the durable approval snapshot.
  for(let i=0;i<a.recipients.length;i+=50){
   await env.DB.batch(a.recipients.slice(i,i+50).map(c=>env.DB.prepare("INSERT INTO marketing_broadcast_members(campaign_key,recipient_hash,contact_id) VALUES(?,?,?)").bind(key,c.hash,c.contactId)));
  }
  await wait(600);
  const segment=await requestProvider(env,"/segments",{method:"POST",body:JSON.stringify({name:"Level Up · "+key+" · "+crypto.randomUUID().slice(0,8)})});
  if(!validId(segment?.id))throw Error("Unconfirmed segment creation.");
  await env.DB.prepare("UPDATE marketing_broadcast_jobs SET segment_id=?,updated_at=? WHERE campaign_key=?").bind(segment.id,now(),key).run();
  await wait(600);
  const imported=await requestProvider(env,"/contacts/imports",{method:"POST",body:importForm(a.recipients,segment.id)});
  if(!validId(imported?.id))throw Error("Unconfirmed contact import.");
  await env.DB.prepare("UPDATE marketing_broadcast_jobs SET import_id=?,state='importing',updated_at=?,message=? WHERE campaign_key=?").bind(imported.id,now(),"Approved audience imported into a dedicated segment. Check synchronization before sending.",key).run();
 }catch(e){
  await setState(env,key,"blocked","Audience preparation failed. No campaign emails were sent. "+(e.status?e.message:"Check the provider contact import."));
  throw fail("Audience preparation failed; no messages were sent. Refresh for details.",503);
 }
 return status(env,key);
}
async function verifySegment(env,key,job){
 if(!validId(job.segment_id))throw fail("Missing approved recipient segment.",409);
 const saved=rows(await env.DB.prepare("SELECT recipient_hash,contact_id FROM marketing_broadcast_members WHERE campaign_key=?").bind(key).all());
 if(saved.length!==job.recipient_count||!saved.length)throw fail("Recipient snapshot is incomplete.",409);
 const current=await eligible(env,key),currentMap=new Map(current.recipients.map(c=>[c.hash,c.contactId]));
 if(saved.some(c=>currentMap.get(c.recipient_hash)!==c.contact_id))throw fail("Someone opted out, changed email or was already sent the campaign. Reset and verify again.",409);
 // Check the provider's segment exactly. No unexpected or unsubscribed contact
 // can slip into a broadcast through a stale/imported segment.
 await wait(600);
 const segment=await listProvider(env,"/segments/"+job.segment_id+"/contacts",FREE_CONTACT_CAP);
 const expected=new Set(saved.map(c=>c.recipient_hash));
 const seen=new Set();
 for(const c of segment){
  if(c?.unsubscribed!==false)throw fail("Provider segment contains an unsubscribed or unknown contact. Reset and verify again.",409);
  const hash=await recipientHash(c.email);
  if(!expected.has(hash)||seen.has(hash))throw fail("Provider segment differs from the approved audience. Reset and verify again.",409);
  seen.add(hash);
 }
 if(seen.size!==expected.size)throw fail("Contact synchronization did not include the exact audience. Reset and verify again.",409);
 const plan=await planCheck(env,current);
 // After import, do not require capacity for new accounts outside the snapshot.
 if(plan.used>plan.limit||job.recipient_count>plan.limit)throw fail("Free marketing contact limit exceeded; no messages were sent.",409);
}
async function checkImport(env,key){
 const job=await fetchJob(env,key);
 if(job?.state!=="importing")return status(env,key);
 if(!validId(job.import_id))throw fail("Missing import ID.",409);
 const result=await requestProvider(env,"/contacts/imports/"+job.import_id);
 if(["queued","in_progress"].includes(result.status))return status(env,key);
 if(result.status!=="completed"){await setState(env,key,"blocked","Provider contact import failed. No emails sent. Reset and prepare again.");return status(env,key);}
 try{
  await verifySegment(env,key,job);
  await env.DB.prepare("UPDATE marketing_broadcast_jobs SET state='ready',updated_at=?,message=? WHERE campaign_key=? AND state='importing'").bind(now(),"The complete approved audience is synchronized. Ready to submit one broadcast.",key).run();
 }catch(e){
  await env.DB.prepare("UPDATE marketing_broadcast_jobs SET state='blocked',updated_at=?,message=? WHERE campaign_key=? AND state='importing'").bind(now(),e.status?e.message:"Contact verification failed; no messages sent.",key).run();
 }
 return status(env,key);
}
async function sendAll(env,key){
 const campaign=CAMPAIGNS[key];stop(campaign);
 const job=await fetchJob(env,key);
 if(job?.state!=="ready"||job.broadcast_id)throw fail("Campaign is not ready or has already been submitted.",409);
 const claim=await env.DB.prepare("UPDATE marketing_broadcast_jobs SET state='sending',updated_at=?,message=? WHERE campaign_key=? AND state='ready' AND broadcast_id IS NULL").bind(now(),"Checking permission and submitting one broadcast.",key).run();
 if(changes(claim)!==1)throw fail("Another send is in progress.",409);
 let attempted=false;
 try{
  await verifySegment(env,key,job);
  const creative=campaign.content({broadcastMode:true});
  if(!creative.html.includes("{{{RESEND_UNSUBSCRIBE_URL}}}"))throw fail("Unsubscribe placeholder missing.",503);
  // Create a draft first. Persist the provider ID *before* requesting send.
  await wait(600);
  const broadcast=await requestProvider(env,"/broadcasts",{method:"POST",body:JSON.stringify({name:"Level Up · "+key,segment_id:job.segment_id,from:SENDER,reply_to:["support@leveluphypertrophy.com"],...creative,send:false})});
  if(!validId(broadcast?.id))throw Error("Unconfirmed broadcast draft.");
  await env.DB.prepare("UPDATE marketing_broadcast_jobs SET broadcast_id=?,updated_at=? WHERE campaign_key=?").bind(broadcast.id,now(),key).run();
  await wait(600);
  attempted=true;
  const sent=await requestProvider(env,"/broadcasts/"+broadcast.id+"/send",{method:"POST",body:JSON.stringify({})});
  if(sent?.id!==broadcast.id)throw Error("Unconfirmed send response.");
  await setState(env,key,"submitted","One marketing broadcast submitted for the approved audience. Delivery status is tracked by Resend.");
 }catch(e){
  await setState(env,key,"blocked",attempted?"Provider send was not confirmed. Do not retry; inspect the stored broadcast in Resend.":(e.status?e.message:"Broadcast preparation failed. No send was requested."));
 }
 return status(env,key);
}
async function reset(env,key){
 const job=await fetchJob(env,key);
 if(!job||job.broadcast_id||!["blocked","ready"].includes(job.state))throw fail("Cannot reset an in-progress or submitted broadcast.",409);
 // Only remove the segment created by this job. The contacts and their
 // global unsubscribe preferences remain intact.
 const claim=await env.DB.prepare("UPDATE marketing_broadcast_jobs SET state='preparing',updated_at=? WHERE campaign_key=? AND state=? AND broadcast_id IS NULL").bind(now(),key,job.state).run();
 if(changes(claim)!==1)throw fail("Campaign state changed.",409);
 try{
  if(validId(job.segment_id))await requestProvider(env,"/segments/"+job.segment_id,{method:"DELETE"});
  await env.DB.batch([env.DB.prepare("DELETE FROM marketing_broadcast_members WHERE campaign_key=?").bind(key),env.DB.prepare("DELETE FROM marketing_broadcast_jobs WHERE campaign_key=? AND state='preparing' AND broadcast_id IS NULL").bind(key)]);
 }catch{await setState(env,key,"blocked","Could not remove the unused campaign segment. Check Resend before resetting.");}
 return status(env,key);
}
async function performance(env,key){
 const job=await fetchJob(env,key);
 if(!validId(job?.broadcast_id))throw fail("No provider broadcast is available.",409);
 const b=await requestProvider(env,"/broadcasts/"+job.broadcast_id);
 if(b.id!==job.broadcast_id)throw fail("Provider returned an unexpected broadcast.",503);
 await wait(600);
 let links=[],trackingAvailable=true;
 try{
  const returned=await listProvider(env,"/broadcasts/"+job.broadcast_id+"/clicked-links",1000);
  links=Object.entries(CAMPAIGNS[key].destinations).map(([link_key,url])=>{
   const l=returned.find(r=>r.url===url);
   return {link_key,clicks:Number(l?.clicks||0),unique_clickers:Number(l?.unique_clicks||0)};
  });
 }catch{trackingAvailable=false;}
 // Fetch individual event-type counts on demand so idle dashboard loads
 // do not consume network requests or D1 rows. Do not claim delivery based on submission.
 const counts={};
 for(const type of ["sent","delivered","bounced","unsubscribed"]){
  try{
   await wait(600);
   // This endpoint already contains a query parameter, so use its own paging.
   let after="",total=0;
   for(let page=0;page<12;page++){
    if(page)await wait(600);
    const p=await requestProvider(env,"/broadcasts/"+job.broadcast_id+"/recipients?type="+type+"&limit=100"+(after?"&after="+encodeURIComponent(after):""));
    if(!Array.isArray(p.data)||typeof p.has_more!=="boolean")throw Error("Invalid event list.");
    total+=p.data.length;
    if(!p.has_more){counts[type]=total;break;}
    const next=p.data.at(-1)?.id;if(!next||next===after)throw Error("Incomplete event list.");after=next;
   }
  }catch{counts[type]=null;}
 }
 return {providerStatus:b.status||"unknown",sentAt:b.sent_at||null,links,trackingAvailable,counts};
}
export async function marketingBroadcastRoute({request,env,user,isAdmin,json,readJson}){
 if(!user||isAdmin!==true)return json({error:"Admin access required."},403,request,env);
 const m=new URL(request.url).pathname.match(/^\/v1\/admin\/email\/mass\/([a-z0-9_]+)\/broadcast(?:\/(preview|prepare|check|send|reset|performance|usage))?$/);
 const key=m?.[1],action=m?.[2]||"";
 if(!key||!Object.hasOwn(CAMPAIGNS,key))return json({error:"Unknown marketing campaign."},404,request,env);
 try{
  if(request.method==="GET"){
   if(!action)return json(await status(env,key),200,request,env);
   if(action==="usage"){
    const usage=await requestProvider(env,"/usage");
    return json({contactsUsed:usage?.contacts?.used,contactsLimit:Math.min(FREE_CONTACT_CAP,usage?.contacts?.limit??FREE_CONTACT_CAP),segmentsUsed:usage?.segments?.used,segmentsLimit:usage?.segments?.limit},200,request,env);
   }
   if(action==="performance")return json(await performance(env,key),200,request,env);
   throw fail("Method not allowed.",405);
  }
  if(request.method!=="POST")throw fail("Method not allowed.",405);
  const body=await readJson(request,4096);
  if(body?.confirmed!==true)throw fail("Explicit owner consent confirmation required.");
  if(action==="preview"){
   stop(CAMPAIGNS[key]);const a=await eligible(env,key),plan=await planCheck(env,a,{needsSegment:true});
   return json({eligibleCount:a.recipients.length,excludedCount:a.excludedCount,previouslyAccepted:a.legacyAccepted,audienceFingerprint:a.audienceFingerprint,plan},200,request,env);
  }
  if(action==="prepare")return json(await prepare(env,key,body),200,request,env);
  if(action==="check")return json(await checkImport(env,key),200,request,env);
  if(action==="send")return json(await sendAll(env,key),200,request,env);
  if(action==="reset")return json(await reset(env,key),200,request,env);
  throw fail("Unknown action.",404);
 }catch(e){return json({error:e.status?e.message:"Campaign request failed. Check current status before retrying."},e.status||500,request,env);}
}
