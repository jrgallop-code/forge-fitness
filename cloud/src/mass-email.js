import {broadcastReportRoute} from "./broadcast-reports.js";
import {marketingBroadcastRoute} from "./marketing-broadcast.js";
import {getAudience,requestProvider,tokenHash,normalizeRecipient,LEGACY_SOURCE} from "./reactivation-campaign.js";
import {NEW_YEAR_KEY,NEW_YEAR_SUBJECT,NEW_YEAR_DESTINATIONS,newYearEmailContent} from "./new-year-email.js";

export const MASS_PREFIX="/v1/admin/email/mass";
export const DAILY_BATCH_LIMIT=50;
const CAMPAIGNS=Object.freeze({[NEW_YEAR_KEY]:{subject:NEW_YEAR_SUBJECT,content:newYearEmailContent,destinations:NEW_YEAR_DESTINATIONS,expires:"2027-01-31"}});
const SENDER="Level Up <support@leveluphypertrophy.com>";
const ORIGIN="https://api.leveluphypertrophy.com";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const rows=r=>r?.results||[];
const changes=r=>Number(r?.meta?.changes||0);
const now=()=>new Date().toISOString();
const utcDay=()=>now().slice(0,10);
const fail=(message,status=400)=>Object.assign(Error(message),{status});
const getCampaign=key=>Object.hasOwn(CAMPAIGNS,key)?CAMPAIGNS[key]:null;
const validEmail=v=>v.length<=254&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v);

async function stats(env,key){
 const job=await env.DB.prepare("SELECT j.*,r.expected_count,r.segment_id FROM reactivation_campaign_runs r LEFT JOIN mass_email_jobs j USING(campaign_key) WHERE r.campaign_key=?").bind(key).first();
 const count=await env.DB.prepare("SELECT SUM(status='accepted') AS accepted,SUM(status='unknown') AS unknown,SUM(status='pending') AS pending FROM reactivation_campaign_recipients WHERE campaign_key=?").bind(key).first();
 const links=rows(await env.DB.prepare("SELECT l.link_key,SUM(l.click_count) AS clicks,COUNT(*) AS unique_clickers FROM reactivation_campaign_links l JOIN reactivation_campaign_recipients r USING(token_hash) WHERE r.campaign_key=? AND r.status='accepted' GROUP BY l.link_key").bind(key).all());
 return {key,subject:getCampaign(key).subject,configured:Boolean(env.RESEND_API_KEY),state:job?.state||(job?"blocked":"draft"),expected:Number(job?.expected_count||0),accepted:Number(count?.accepted||0),unknown:Number(count?.unknown||0),pending:Number(count?.pending||0),lastAttemptDay:job?.last_attempt_day||null,message:job?.message||(job&&!job.state?"Audience setup interrupted. No further send is allowed.":null),links,dailyLimit:DAILY_BATCH_LIMIT,canSendToday:job?.state==="queued"&&job.last_attempt_day!==utcDay()};
}
async function queueJob(env,key,audience,source){
 const stamp=now();
 // Unique campaign key prevents two approvals from creating duplicate sends.
 const claim=await env.DB.prepare("INSERT OR IGNORE INTO reactivation_campaign_runs(campaign_key,segment_id,status,expected_count,created_at,updated_at) VALUES(?,?,'sending',?,?,?)").bind(key,source,audience.recipients.length,stamp,stamp).run();
 if(changes(claim)!==1)throw fail("This campaign has already been approved.",409);
 try{
  await env.DB.prepare("INSERT INTO mass_email_jobs(campaign_key,state,updated_at) VALUES(?,'preparing',?)").bind(key,stamp).run();
  for(let i=0;i<audience.recipients.length;i+=50){
   const group=audience.recipients.slice(i,i+50);
   await env.DB.batch(await Promise.all(group.map(async c=>env.DB.prepare("INSERT INTO reactivation_campaign_recipients(campaign_key,recipient_hash,token_hash,contact_id,status) VALUES(?,?,?,?,'pending')").bind(key,c.hash,await tokenHash(crypto.randomUUID()),c.contactId))));
  }
  await env.DB.prepare("UPDATE mass_email_jobs SET state='queued',updated_at=?,message=? WHERE campaign_key=?").bind(now(),"Approved. Waiting for the first daily batch.",key).run();
 }catch{
  await env.DB.prepare("UPDATE mass_email_jobs SET state='blocked',updated_at=?,message=? WHERE campaign_key=?").bind(now(),"Audience preparation failed; no email was sent.",key).run();
  throw fail("Campaign preparation failed; no email was sent. Do not reapprove.",503);
 }
 return stats(env,key);
}
async function setJob(env,key,state,message){
 await env.DB.prepare("UPDATE mass_email_jobs SET state=?,updated_at=?,message=? WHERE campaign_key=?").bind(state,now(),message,key).run();
}
export async function sendDailyBatch(env,key){
 const campaign=getCampaign(key);
 if(!campaign)throw fail("Unknown campaign.",404);
 const day=utcDay();
 const job=await env.DB.prepare("SELECT j.*,r.segment_id FROM mass_email_jobs j JOIN reactivation_campaign_runs r USING(campaign_key) WHERE j.campaign_key=?").bind(key).first();
 if(!job||job.state!=="queued"||job.last_attempt_day===day)return stats(env,key);
 if(day>campaign.expires){await setJob(env,key,"paused","Offer ended. Remaining recipients will not be emailed.");return stats(env,key);}
 const claim=await env.DB.prepare("UPDATE mass_email_jobs SET state='working',last_attempt_day=?,updated_at=? WHERE campaign_key=? AND state='queued' AND (last_attempt_day IS NULL OR last_attempt_day<>?)").bind(day,now(),key,day).run();
 if(changes(claim)!==1)return stats(env,key);
 let sentRequest=false;
 let group=[];
 try{
  // Recheck current membership, provider suppression and all local opt-outs.
  // Match only recipients from the approved snapshot, never newly registered accounts.
  const audience=await getAudience(env,job.segment_id);
  const eligible=new Map(audience.recipients.map(c=>[c.hash,c]));
  const pending=rows(await env.DB.prepare("SELECT recipient_hash,contact_id FROM reactivation_campaign_recipients WHERE campaign_key=? AND status='pending' ORDER BY recipient_hash").bind(key).all());
  group=pending.filter(r=>eligible.get(r.recipient_hash)?.contactId===r.contact_id).slice(0,DAILY_BATCH_LIMIT).map(r=>({...eligible.get(r.recipient_hash),token:crypto.randomUUID()}));
  if(!group.length){
   await setJob(env,key,"complete",pending.length?"Complete; remaining recipients are no longer eligible.":"All approved recipients processed.");
   await env.DB.prepare("UPDATE reactivation_campaign_runs SET status='sent',updated_at=? WHERE campaign_key=?").bind(now(),key).run();
   return stats(env,key);
  }
  const suppressed=new Set(rows(await env.DB.prepare("SELECT recipient_hash FROM reactivation_marketing_suppressions").all()).map(r=>r.recipient_hash));
  const legacyOptOuts=new Set(rows(await env.DB.prepare("SELECT email FROM email_unsubscribe_tokens WHERE unsubscribed_at IS NOT NULL").all()).map(r=>normalizeRecipient(r.email)));
  if(group.some(c=>suppressed.has(c.hash)||legacyOptOuts.has(c.email)))throw fail("Audience opt-out changed before send; no email was attempted.",409);
  const ledger=await env.DB.batch(await Promise.all(group.map(async c=>env.DB.prepare("UPDATE reactivation_campaign_recipients SET token_hash=?,status='unknown' WHERE campaign_key=? AND recipient_hash=? AND status='pending'").bind(await tokenHash(c.token),key,c.hash))));
  if(ledger.some(r=>changes(r)!==1))throw fail("Recipient ledger changed; sending blocked.",409);
  const payload=group.map(c=>{
   const unsub=ORIGIN+"/email/reactivation-unsubscribe/"+c.token;
   return {from:SENDER,to:[c.email],...campaign.content({token:c.token}),headers:{"List-Unsubscribe":"<"+unsub+">","List-Unsubscribe-Post":"List-Unsubscribe=One-Click"},tags:[{name:"campaign",value:key}]};
  });
  sentRequest=true;
  let result;
  try{
   result=await requestProvider(env,"/emails/batch",{method:"POST",headers:{"Idempotency-Key":key+"/"+day},body:JSON.stringify(payload)});
  }catch(e){
   // A definitive 429 is documented as a rejected, not queued, request.
   // Never retry ambiguous timeouts, malformed responses or server errors.
   if(e?.providerStatus===429){
    await env.DB.batch(group.map(c=>env.DB.prepare("UPDATE reactivation_campaign_recipients SET status='pending' WHERE campaign_key=? AND recipient_hash=? AND status='unknown'").bind(key,c.hash)));
    await setJob(env,key,"queued","Provider quota/rate limit reached. No batch accepted; next UTC day may resume.");
    return stats(env,key);
   }
   throw e;
  }
  if(!Array.isArray(result.data)||result.data.length!==group.length||result.data.some(r=>!UUID.test(String(r?.id||"")))||new Set(result.data.map(r=>r.id)).size!==group.length)throw Error("Unconfirmed provider acceptance.");
  const marked=await env.DB.batch(group.map((c,i)=>env.DB.prepare("UPDATE reactivation_campaign_recipients SET status='accepted',provider_id=?,accepted_at=? WHERE campaign_key=? AND recipient_hash=? AND status='unknown'").bind(result.data[i].id,now(),key,c.hash)));
  if(marked.some(r=>changes(r)!==1))throw Error("Recipient acceptance ledger changed.");
  const remaining=pending.filter(r=>!group.some(c=>c.hash===r.recipient_hash)&&eligible.get(r.recipient_hash)?.contactId===r.contact_id).length;
  await setJob(env,key,remaining?"queued":"complete",remaining?"Batch accepted. Next batch runs on the next UTC day.":"All currently eligible approved recipients processed.");
  if(!remaining)await env.DB.prepare("UPDATE reactivation_campaign_runs SET status='sent',updated_at=? WHERE campaign_key=?").bind(now(),key).run();
 }catch(e){
  // Fail closed: unknown recipients never automatically retry.
  await setJob(env,key,"blocked",sentRequest?"Send could not be reconciled. Do not retry; inspect provider records.":"Pre-send verification failed. No provider send was attempted; inspect campaign before resuming.");
  await env.DB.prepare("UPDATE reactivation_campaign_runs SET status='blocked',updated_at=?,error_message=? WHERE campaign_key=?").bind(now(),"Mass-email campaign blocked.",key).run();
 }
 return stats(env,key);
}
export async function massEmailScheduled(env){
 // Legacy daily transport retired; previously accepted records remain intact.
}
export async function massEmailRoute({request,env,user,isAdmin,json,readJson}){
 if(!user||isAdmin!==true)return json({error:"Admin access required."},403,request,env);
 const url=new URL(request.url);
 if(url.pathname==="/v1/admin/email/mass/broadcasts"||url.pathname.startsWith("/v1/admin/email/mass/broadcasts/"))return broadcastReportRoute({request,env,user,isAdmin,json});
 if(url.pathname.includes("/broadcast"))return marketingBroadcastRoute({request,env,user,isAdmin,json,readJson});
 const match=url.pathname.match(/^\/v1\/admin\/email\/mass\/([a-z0-9_]+)(?:\/(preview|creative|test|approve|send-next|pause|resume))?$/);
 const key=match?.[1],action=match?.[2]||"",campaign=getCampaign(key);
 if(!campaign)return json({error:"Unknown campaign."},404,request,env);
 try{
  if(request.method==="GET"&&!action)return json(await stats(env,key),200,request,env);
  if(request.method==="GET"&&action==="creative")return json(campaign.content({broadcastMode:true}),200,request,env);
  if(request.method!=="POST")throw fail("Method not allowed.",405);
  if(action==="test"){
   const email=normalizeRecipient(user.email);
   if(!validEmail(email))throw fail("Verified owner email required.",409);
   await requestProvider(env,"/emails",{method:"POST",body:JSON.stringify({from:SENDER,to:[email],...campaign.content({testMode:true}),tags:[{name:"campaign",value:key+"_test"}]})});
   return json({ok:true},200,request,env);
  }
  if(["approve","send-next","pause","resume"].includes(action))throw fail("Daily batch sending has been retired. Use the marketing broadcast workflow.",409);
  const body=await readJson(request,4096);
  if(body?.confirmed!==true)throw fail("Explicit owner confirmation required.");
  if(action==="send-next")return json(await sendDailyBatch(env,key),200,request,env);
  if(action==="pause"||action==="resume"){
   const from=action==="pause"?"queued":"paused",to=action==="pause"?"paused":"queued";
   if(action==="resume"&&utcDay()>campaign.expires)throw fail("Campaign offer has expired.",409);
   const r=await env.DB.prepare("UPDATE mass_email_jobs SET state=?,updated_at=?,message=? WHERE campaign_key=? AND state=?").bind(to,now(),action==="pause"?"Paused by owner.":"Resumed by owner.",key,from).run();
   if(changes(r)!==1)throw fail("Campaign state changed; refresh first.",409);
   return json(await stats(env,key),200,request,env);
  }
  if(!["preview","approve"].includes(action))throw fail("Unknown action.",404);
  if(utcDay()>campaign.expires)throw fail("Campaign offer has expired.",409);
  // Current registered account list, subject to affirmative owner verification.
  // Later campaigns can reuse this registry and queue with another approved template.
  const audience=await getAudience(env,LEGACY_SOURCE);
  if(action==="preview")return json({eligibleCount:audience.recipients.length,excludedCount:audience.excludedCount,audienceFingerprint:audience.audienceFingerprint},200,request,env);
  if(!Number.isInteger(body.expectedCount)||body.expectedCount<1||body.expectedCount!==audience.recipients.length||body.audienceFingerprint!==audience.audienceFingerprint)throw fail("Audience changed; preview again before approving.",409);
  return json(await queueJob(env,key,audience,LEGACY_SOURCE),200,request,env);
 }catch(e){return json({error:e.status?e.message:"Campaign request failed. Check current status before retrying."},e.status||500,request,env);}
}
export async function publicMassEmailRoute(request,env){
 const url=new URL(request.url),m=url.pathname.match(/^\/r\/mass-email\/([^/]+)\/([^/]+)$/);
 if(!m||!UUID.test(m[1])||!["GET","HEAD"].includes(request.method))return new Response("Invalid campaign link.",{status:404});
 const hash=await tokenHash(m[1]);
 const recipient=await env.DB.prepare("SELECT campaign_key FROM reactivation_campaign_recipients WHERE token_hash=?").bind(hash).first();
 const campaign=getCampaign(recipient?.campaign_key);
 const destination=campaign&&Object.hasOwn(campaign.destinations,m[2])?campaign.destinations[m[2]]:null;
 if(!destination)return new Response("Invalid campaign link.",{status:404});
 if(request.method==="GET"&&!/prefetch|prerender/i.test((request.headers.get("purpose")||"")+" "+(request.headers.get("sec-purpose")||""))){
  try{const stamp=now();await env.DB.prepare("INSERT INTO reactivation_campaign_links(token_hash,link_key,click_count,first_clicked_at,last_clicked_at) VALUES(?,?,1,?,?) ON CONFLICT(token_hash,link_key) DO UPDATE SET click_count=click_count+1,last_clicked_at=excluded.last_clicked_at").bind(hash,m[2],stamp,stamp).run();}catch{}
 }
 return new Response(null,{status:302,headers:{Location:destination,"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});
}
