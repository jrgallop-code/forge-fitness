import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {massEmailRoute,publicMassEmailRoute,massEmailScheduled} from "../src/mass-email.js";
import {tokenHash,recipientHash} from "../src/reactivation-campaign.js";
import {NEW_YEAR_KEY,NEW_YEAR_SUBJECT,newYearEmailContent,OFFER_URL} from "../src/new-year-email.js";
const prefix="/v1/admin/email/mass/"+NEW_YEAR_KEY;
const req=(path,method="GET")=>new Request("https://api.leveluphypertrophy.com"+path,{method});
const json=(data,status)=>({data,status});
const migration=name=>readFileSync(new URL("../migrations/"+name,import.meta.url),"utf8");
function fixture(){
 const sql=new DatabaseSync(":memory:");
 sql.exec("CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT,beta_status TEXT);CREATE TABLE email_campaign_sends(campaign_key TEXT,status TEXT,recipient_count INTEGER,sent_at TEXT);CREATE TABLE email_unsubscribe_tokens(token TEXT,user_id TEXT,email TEXT,created_at TEXT,unsubscribed_at TEXT);");
 sql.exec(migration("0032_reactivation_campaign.sql"));
 sql.exec(migration("20261229_mass_email_jobs.sql"));
 sql.exec(migration("20261230_marketing_broadcasts.sql"));
 sql.exec(migration("20261230_marketing_engagement_tracking.sql"));
 const db={prepare(q){const bind=(...v)=>{const st=sql.prepare(q);return {first:async()=>st.get(...v),all:async()=>({results:st.all(...v)}),run:async()=>({meta:{changes:Number(st.run(...v).changes)}})}};return {...bind(),bind};},async batch(sts){sql.exec("BEGIN");try{const out=[];for(const st of sts)out.push(await st.run());sql.exec("COMMIT");return out;}catch(e){sql.exec("ROLLBACK");throw e;}}};
 const env={DB:db,RESEND_API_KEY:"mock"};
 const call=(action,body,admin=true)=>massEmailRoute({request:req(prefix+action,body===undefined?"GET":"POST"),env,user:{email:"owner@example.com"},isAdmin:admin,json,readJson:async()=>body});
 return {sql,env,call};
}
test("New Year email uses the current logo, Apple promo and unsubscribe; tests use direct links",()=>{
 const preview=newYearEmailContent({testMode:true});
 const token=crypto.randomUUID(),email=newYearEmailContent({token});
 assert.match(preview.subject,/^\[TEST\]/);
 assert.match(email.html,/level-up-share-logo-v2\.png/);
 assert.match(email.html,/LEVELUP30/);
 assert.match(email.html,/January 31, 2027/);
 assert.match(email.html,/renews at the price shown by Apple/);
 assert.ok(preview.text.includes(OFFER_URL));
 assert.ok(email.html.includes("/r/mass-email/"+token+"/promo"));
 assert.ok(email.html.includes("/email/reactivation-unsubscribe/"+token));
 assert.doesNotMatch(preview.html,/\/r\/mass-email\//);
});
test("marketing creative has provider unsubscribe placeholder, direct links and no test banner",()=>{
 const content=newYearEmailContent({broadcastMode:true});
 assert.match(content.html,/\{\{\{RESEND_UNSUBSCRIBE_URL\}\}\}/);
 assert.match(content.text,/\{\{\{RESEND_UNSUBSCRIBE_URL\}\}\}/);
 assert.doesNotMatch(content.html,/OWNER TEST|\/r\/mass-email\//);
 assert.match(content.subject,/^Make 2027/);
});
function mockProvider({used=0,contacts=[]}={}){
 let original=globalThis.fetch, segmentId=crypto.randomUUID(), importId=crypto.randomUUID(), broadcastId=crypto.randomUUID(), imported=[],created=0,sends=0,body=null,status="draft",segment=[],limit=1000,extraSegmentContacts=[], quotaUsed=used;
 const history=[];
 globalThis.fetch=async(url,opts={})=>{
  const u=new URL(url),p=u.pathname,method=opts.method||"GET";
  history.push({p,method});
  if(p==="/contacts")return Response.json({data:contacts,has_more:false});
  if(p==="/suppressions")return Response.json({data:[],has_more:false});
  if(p==="/usage")return Response.json({contacts:{used:quotaUsed,limit},segments:{used:created,limit:3},broadcasts:{limit:null}});
  if(p==="/segments"&&method==="POST"){created++;return Response.json({id:segmentId,object:"segment"});}
  if(p==="/contacts/imports"&&method==="POST"){
   assert.ok(opts.body instanceof FormData);assert.equal(opts.headers["Content-Type"],undefined);
   const csv=await opts.body.get("file").text();
   assert.equal(csv.split("\r\n")[0],"email");assert.ok(!csv.includes("unsubscribed"));
   assert.deepEqual(JSON.parse(opts.body.get("segments")),[{id:segmentId}]);
   assert.equal(opts.body.get("on_conflict"),"upsert");
   imported=csv.trim().split("\r\n").slice(1).map(s=>s.replace(/^"|"$/g,"").replaceAll('""','"'));
   segment=imported.map(email=>({id:crypto.randomUUID(),email,unsubscribed:false}));
   for(const c of segment)if(!contacts.some(x=>x.email===c.email)){contacts.push(c);quotaUsed++;}
   return Response.json({id:importId,object:"contact_import"});
  }
  if(p==="/contacts/imports/"+importId)return Response.json({id:importId,status:"completed"});
  if(p==="/segments/"+segmentId+"/contacts")return Response.json({data:[...segment,...extraSegmentContacts],has_more:false});
  if(p==="/segments/"+segmentId&&method==="DELETE"){created--;return Response.json({id:segmentId});}
  if(p==="/broadcasts"&&method==="POST"){body=JSON.parse(opts.body);assert.equal(body.send,false);assert.equal(body.segment_id,segmentId);assert.match(body.html,/RESEND_UNSUBSCRIBE_URL/);return Response.json({id:broadcastId});}
  if(p==="/broadcasts/"+broadcastId+"/send"){sends++;status="queued";return Response.json({id:broadcastId});}
  if(p==="/broadcasts/"+broadcastId)return Response.json({id:broadcastId,status,created_at:"2026-12-29T14:00:00Z",sent_at:"2026-12-29T14:00:01Z"});
  if(p==="/emails/metrics"){assert.equal(u.searchParams.get("broadcast_id"),broadcastId);return Response.json({data:[{broadcast_id:broadcastId,sent:0,delivered:0,bounced:0,suppressed:0,unsubscribed:0}]});}
  if(p==="/domains")return Response.json({data:[{name:"leveluphypertrophy.com",click_tracking:true,open_tracking:true}],has_more:false});
  if(p==="/emails"&&method==="GET")return Response.json({data:[],has_more:false});
  if(p==="/broadcasts/"+broadcastId+"/clicked-links")return Response.json({data:[{id:"c1",url:OFFER_URL,clicks:5,unique_clicks:3}],has_more:false});
  if(p==="/broadcasts/"+broadcastId+"/recipients")return Response.json({data:[],has_more:false});
  if(p==="/emails"&&method==="POST")return Response.json({id:crypto.randomUUID()});
  throw Error("Unexpected provider path "+p);
 };
 return {history,restore:()=>{globalThis.fetch=original},get imported(){return imported},get sends(){return sends},get body(){return body},get created(){return created},addExtra:email=>extraSegmentContacts.push({id:crypto.randomUUID(),email,unsubscribed:false}),setUsed:n=>{quotaUsed=n;}};
}
async function legacyAccepted(sql,email){
 const stamp="2026-12-29T12:00:00Z",token=crypto.randomUUID();
 sql.prepare("INSERT INTO reactivation_campaign_runs VALUES(?,?,'sending',1,?,?,NULL)").run(NEW_YEAR_KEY,"legacy-registered",stamp,stamp);
 sql.prepare("INSERT INTO mass_email_jobs(campaign_key,state,updated_at) VALUES(?,'paused',?)").run(NEW_YEAR_KEY,stamp);
 sql.prepare("INSERT INTO reactivation_campaign_recipients(campaign_key,recipient_hash,token_hash,contact_id,status,provider_id,accepted_at) VALUES(?,?,?,?,'accepted',?,?)").run(NEW_YEAR_KEY,await recipientHash(email),await tokenHash(token),"legacy:u0",crypto.randomUUID(),stamp);
 return token;
}
test("full approved audience is imported once, opt-outs and past sends excluded, a single marketing broadcast submitted",async t=>{
 t.mock.timers.enable({apis:["Date"],now:new Date("2026-12-29T14:00:00Z")});
 const {sql,env,call}=fixture();for(let i=0;i<65;i++)sql.prepare("INSERT INTO users VALUES(?,?,'active')").run("u"+i,"member"+i+"@example.com");
 const pastToken=await legacyAccepted(sql,"member0@example.com");
 sql.prepare("INSERT INTO email_unsubscribe_tokens VALUES('x','u1','member1@example.com','now','now')").run();
 const mock=mockProvider({used:1,contacts:[{id:crypto.randomUUID(),email:"member2@example.com",unsubscribed:true}]});
 try{
  assert.equal((await call("/broadcast",undefined,false)).status,403);
  assert.equal((await call("/broadcast/preview",{confirmed:false})).status,400);
  assert.equal((await call("/approve",{confirmed:true})).status,409);
  await massEmailScheduled(env);assert.equal(mock.sends,0);
  const p=await call("/broadcast/preview",{confirmed:true});
  assert.equal(p.status,200,JSON.stringify(p.data));assert.equal(p.data.eligibleCount,62);assert.equal(p.data.previouslyAccepted,1);
  const a=await call("/broadcast/prepare",{confirmed:true,expectedCount:p.data.eligibleCount,audienceFingerprint:p.data.audienceFingerprint});
  assert.equal(a.status,200,JSON.stringify(a.data));assert.equal(a.data.state,"importing");assert.equal(mock.imported.length,62);assert.equal(mock.sends,0);
  assert.ok(!mock.imported.some(e=>["member0@example.com","member1@example.com","member2@example.com"].includes(e)));
  assert.equal((await call("/broadcast/send",{confirmed:true})).status,409);
  sql.prepare("INSERT INTO users VALUES('late','late@example.com','active')").run();
  const ready=await call("/broadcast/check",{confirmed:true});assert.equal(ready.status,200);assert.equal(ready.data.state,"ready",ready.data.message);
  const sent=await call("/broadcast/send",{confirmed:true});assert.equal(sent.status,200);assert.equal(sent.data.state,"submitted",sent.data.message);
  assert.equal(mock.sends,1);assert.equal(mock.body.from,"Level Up <support@leveluphypertrophy.com>");assert.equal(mock.body.segment_id!=null,true);assert.equal(mock.history.filter(x=>x.p==="/emails/batch").length,0);
  assert.equal((await call("/broadcast/send",{confirmed:true})).status,409);
  assert.equal((await call("/broadcast/reset",{confirmed:true})).status,409);assert.equal(mock.sends,1);
  const oldClick=await publicMassEmailRoute(req("/r/mass-email/"+pastToken+"/promo"),env);assert.equal(oldClick.status,302);assert.equal(oldClick.headers.get("Location"),OFFER_URL);
  const stats=await call("/broadcast/performance");assert.equal(stats.status,200);assert.equal(stats.data.providerStatus,"queued");assert.equal(stats.data.links[0].clicks,5);assert.equal(stats.data.counts.delivered,0);assert.deepEqual(stats.data.trackingAtSend,{open:"enabled",click:"enabled"});
 }finally{mock.restore();sql.close();}
});
test("free contact quota blocks import even if approval is attempted",async t=>{
 t.mock.timers.enable({apis:["Date"],now:new Date("2026-12-29T14:00:00Z")});
 const {sql,call}=fixture();sql.prepare("INSERT INTO users VALUES('u','member@example.com','active')").run();
 const mock=mockProvider({used:1000});
 try{
  const p=await call("/broadcast/preview",{confirmed:true});assert.equal(p.status,200);assert.equal(p.data.plan.withinQuota,false);
  const result=await call("/broadcast/prepare",{confirmed:true,expectedCount:1,audienceFingerprint:p.data.audienceFingerprint});assert.equal(result.status,409);
  assert.equal(mock.created,0);assert.equal(mock.sends,0);
 }finally{mock.restore();sql.close();}
});
test("mis-matched provider list blocks sending; an unsent preparation may reset",async t=>{
 t.mock.timers.enable({apis:["Date"],now:new Date("2026-12-29T14:00:00Z")});
 const {sql,call}=fixture();sql.prepare("INSERT INTO users VALUES('u','member@example.com','active')").run();
 const mock=mockProvider();
 try{
  const p=await call("/broadcast/preview",{confirmed:true});
  assert.equal((await call("/broadcast/prepare",{confirmed:true,expectedCount:1,audienceFingerprint:p.data.audienceFingerprint})).data.state,"importing");
  mock.addExtra("unapproved@example.net");
  const check=await call("/broadcast/check",{confirmed:true});assert.equal(check.data.state,"blocked",check.data.message);
  assert.equal((await call("/broadcast/send",{confirmed:true})).status,409);assert.equal(mock.sends,0);
  assert.equal((await call("/broadcast/reset",{confirmed:true})).data.state,"draft");assert.equal(mock.created,0);
 }finally{mock.restore();sql.close();}
});

test("delivery report uses broadcast-specific aggregates, not the broken recipient query",async()=>{
 const {sql,call}=fixture(),id=crypto.randomUUID(),stamp="2026-12-29T14:00:00Z";
 sql.prepare("INSERT INTO marketing_broadcast_jobs(campaign_key,state,broadcast_id,recipient_count,audience_fingerprint,created_at,updated_at) VALUES(?,'submitted',?,502,'f',?,?)").run(NEW_YEAR_KEY,id,stamp,stamp);
 const orig=globalThis.fetch;
 globalThis.fetch=async(url)=>{
  const u=new URL(url);
  if(u.pathname==="/broadcasts/"+id)return Response.json({id,status:"sent",created_at:stamp,sent_at:stamp});
  if(u.pathname==="/emails/metrics"){
   assert.equal(u.searchParams.get("broadcast_id"),id);
   assert.equal(u.searchParams.get("dimensions"),"broadcast");
   return Response.json({totals:{sent:999},data:[{broadcast_id:id,sent:502,delivered:408,bounced:91,suppressed:0,unsubscribed:0}]});
  }
  if(u.pathname==="/domains")return Response.json({data:[{name:"leveluphypertrophy.com",click_tracking:false}],has_more:false});
  throw Error("unexpected "+u.pathname);
 };
 try{
  const r=await call("/broadcast/performance");assert.equal(r.status,200);assert.equal(r.data.source,"broadcast_metrics");assert.equal(r.data.counts.delivered,408);assert.equal(r.data.counts.bounced,91);assert.equal(r.data.counts.sent,502);assert.equal(r.data.trackingAvailable,false);assert.equal(r.data.reportUrl,"https://resend.com/broadcasts/"+id);
 }finally{globalThis.fetch=orig;sql.close();}
});
test("empty sent-broadcast metrics fall back to approved message history and never expose emails",async()=>{
 const {sql,call}=fixture(),id=crypto.randomUUID(),stamp="2026-12-29T14:00:00Z",addr=["one@example.net","two@example.net","three@example.net"];
 sql.prepare("INSERT INTO marketing_broadcast_jobs(campaign_key,state,broadcast_id,recipient_count,audience_fingerprint,created_at,updated_at) VALUES(?,'submitted',?,3,'f',?,?)").run(NEW_YEAR_KEY,id,stamp,stamp);
 for(let i=0;i<addr.length;i++)sql.prepare("INSERT INTO marketing_broadcast_members VALUES(?,?,?)").run(NEW_YEAR_KEY,await recipientHash(addr[i]),"u"+i);
 const orig=globalThis.fetch; let empty=false;
 const msg=(to,event,subject=NEW_YEAR_SUBJECT,from="Level Up <support@leveluphypertrophy.com>",created_at=stamp)=>({id:crypto.randomUUID(),to:[to],last_event:event,subject,from,created_at});
 globalThis.fetch=async(url)=>{
  const u=new URL(url);
  if(u.pathname==="/broadcasts/"+id)return Response.json({id,status:"sent",created_at:stamp,sent_at:stamp});
  if(u.pathname==="/emails/metrics")return Response.json({totals:{sent:1000},data:[{broadcast_id:id,sent:0,delivered:0,bounced:0}]});
  if(u.pathname==="/emails")return Response.json({data:empty?[]:[msg(addr[0],"delivered"),msg(addr[1],"bounced"),msg(addr[2],"sent"),msg("outside@example.net","delivered"),msg(addr[0],"delivered","[TEST] "+NEW_YEAR_SUBJECT),msg(addr[1],"delivered",NEW_YEAR_SUBJECT,"other@example.net"),msg(addr[2],"delivered",NEW_YEAR_SUBJECT,"Level Up <support@leveluphypertrophy.com>","2026-12-28T14:00:00Z")],has_more:false});
  if(u.pathname==="/domains")return Response.json({data:[{name:"leveluphypertrophy.com",click_tracking:false}],has_more:false});
  throw Error("unexpected "+u.pathname);
 };
 try{
  let r=await call("/broadcast/performance");assert.equal(r.status,200);assert.equal(r.data.source,"email_history");assert.equal(r.data.complete,true);assert.equal(r.data.matched,3);assert.equal(r.data.counts.delivered,1);assert.equal(r.data.counts.bounced,1);assert.equal(r.data.counts.sent,3);assert.equal(r.data.counts.unsubscribed,null);assert.doesNotMatch(JSON.stringify(r.data),/example.net/);
  empty=true;r=await call("/broadcast/performance");assert.equal(r.data.source,"unavailable");assert.equal(r.data.counts.delivered,null);assert.equal(r.data.counts.bounced,null);
 }finally{globalThis.fetch=orig;sql.close();}
});

test("historical campaign with tracking disabled shows no zero engagement even when provider returns zeros",async()=>{
 const {sql,call}=fixture(),id=crypto.randomUUID(),stamp="2026-12-29T14:00:00Z";
 sql.prepare("INSERT INTO marketing_broadcast_jobs(campaign_key,state,broadcast_id,recipient_count,audience_fingerprint,created_at,updated_at,open_tracking_at_send,click_tracking_at_send) VALUES(?,'submitted',?,502,'f',?,?,0,0)").run(NEW_YEAR_KEY,id,stamp,stamp);
 const orig=globalThis.fetch;let clickQueries=0;
 globalThis.fetch=async(url)=>{
  const u=new URL(url);
  if(u.pathname==="/broadcasts/"+id)return Response.json({id,status:"sent",created_at:stamp,sent_at:stamp});
  if(u.pathname==="/emails/metrics")return Response.json({data:[{broadcast_id:id,sent:502,delivered:408,bounced:91,unique_opened:0,unique_clicked:0,opened:0,clicked:0}]});
  if(u.pathname.includes("clicked-links")){clickQueries++;return Response.json({data:[],has_more:false});}
  throw Error("unexpected "+u.pathname);
 };
 try{
  let r=await call("/broadcast/performance");assert.equal(r.status,200);assert.equal(r.data.engagement.uniqueOpened,null);assert.equal(r.data.engagement.uniqueClicked,null);assert.deepEqual(r.data.trackingAtSend,{open:"disabled",click:"disabled"});assert.equal(clickQueries,0);
  sql.prepare("UPDATE marketing_broadcast_jobs SET open_tracking_at_send=1,click_tracking_at_send=1").run();
  r=await call("/broadcast/performance");assert.equal(r.data.engagement.openRate,0);assert.equal(r.data.engagement.clickRate,0);assert.equal(r.data.engagement.uniqueOpened,0);assert.equal(clickQueries,1);
 }finally{globalThis.fetch=orig;sql.close();}
});

test("provider broadcast report selects only the requested broadcast, rejects writes and non-admins, and identifies review clicks",async()=>{
 const id="5bdd50e0-d83c-43c4-9e9f-e12b3f2daaad",old="3cff67b0-908a-476c-bb05-5cf8acdf4657";
 const original=globalThis.fetch,paths=[];
 const call=(path,method="GET",admin=true)=>massEmailRoute({request:req("/v1/admin/email/mass/broadcasts"+path,method),env:{RESEND_API_KEY:"mock"},user:{email:"owner@example.com"},isAdmin:admin,json,readJson:async()=>({})});
 globalThis.fetch=async(url,options)=>{
  const u=new URL(url);paths.push(u.pathname);assert.equal(options.method||"GET","GET");
  if(u.pathname==="/broadcasts")return Response.json({data:[{id,name:"New Year reviews",status:"sent",created_at:"2026-12-31T18:02:00Z"},{id:old,name:"Old promo",status:"sent",created_at:"2026-12-29T18:02:00Z"}],has_more:false});
  if(u.pathname==="/broadcasts/"+id)return Response.json({id,name:"New Year reviews",subject:"Happy New Year!",status:"sent",created_at:"2026-12-31T18:02:00Z"});
  if(u.pathname==="/emails/metrics"){
   assert.equal(u.searchParams.get("broadcast_id"),id);
   return Response.json({data:[{broadcast_id:old,unique_opened:999,sent:999,delivered:999,bounced:0},{broadcast_id:id,unique_opened:58,unique_clicked:1,sent:496,delivered:402,bounced:87}]});
  }
  if(u.pathname==="/broadcasts/"+id+"/clicked-links")return Response.json({data:[{url:"https://apps.apple.com/app/id6810024008?action=write-review",clicks:2,unique_clicks:1}],has_more:false});
  if(u.pathname==="/broadcasts/"+id+"/recipients"){assert.equal(u.searchParams.get("type"),"clicked");return Response.json({data:[{id:"cursor",email:"owner@example.com",count:1,clicked_links:[{url:"https://apps.apple.com/app/id6810024008?action=write-review",clicks:1}]}],has_more:false});}
  throw Error("Unexpected path "+u.pathname);
 };
 try{
  assert.equal((await call("","GET",false)).status,403);
  assert.equal((await call("","POST")).status,405);
  assert.equal(paths.length,0);
  const list=await call("");assert.equal(list.data.campaigns.length,2);
  const report=await call("/"+id+"/performance");assert.equal(report.status,200);assert.equal(report.data.campaign.id,id);assert.equal(report.data.counts.unique_opened,58);assert.equal(report.data.links[0].review,true);assert.equal(report.data.links[0].clicks,2);
  const people=await call("/"+id+"/recipients?type=clicked");assert.equal(people.data.recipients[0].clickedLinks[0].review,true);
  assert.equal((await call("/"+old+"/recipients?type=clicked")).status,409);
 }finally{globalThis.fetch=original;}
});
