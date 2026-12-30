import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {massEmailRoute,sendDailyBatch,publicMassEmailRoute,DAILY_BATCH_LIMIT} from "../src/mass-email.js";
import {NEW_YEAR_KEY,newYearEmailContent,OFFER_URL} from "../src/new-year-email.js";
const prefix="/v1/admin/email/mass/"+NEW_YEAR_KEY;
const req=(path,method="GET")=>new Request("https://api.leveluphypertrophy.com"+path,{method});
const json=(data,status)=>({data,status});
const migration=name=>readFileSync(new URL("../migrations/"+name,import.meta.url),"utf8");
function fixture(){
 const sql=new DatabaseSync(":memory:");
 sql.exec("CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT,beta_status TEXT);CREATE TABLE email_campaign_sends(campaign_key TEXT,status TEXT,recipient_count INTEGER,sent_at TEXT);CREATE TABLE email_unsubscribe_tokens(token TEXT,user_id TEXT,email TEXT,created_at TEXT,unsubscribed_at TEXT);");
 sql.exec(migration("0032_reactivation_campaign.sql"));
 sql.exec(migration("20261229_mass_email_jobs.sql"));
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
test("owner-only queue, verified audience, quota-safe sending, suppression, duplicate prevention and tracking",async t=>{
 t.mock.timers.enable({apis:["Date"],now:new Date("2026-12-29T14:00:00Z")});
 const {sql,env,call}=fixture();
 for(let i=0;i<DAILY_BATCH_LIMIT+2;i++)sql.prepare("INSERT INTO users VALUES(?,?,'active')").run("u"+i,"member"+i+"@example.com");
 const original=globalThis.fetch;let payloads=[];let quota=false;
 globalThis.fetch=async(url,opts)=>{
  const path=new URL(url).pathname;
  if(path==="/contacts"||path==="/suppressions")return Response.json({data:[],has_more:false});
  if(path==="/emails/batch"){payloads.push(JSON.parse(opts.body));if(quota)return Response.json({name:"daily_quota_exceeded"},{status:429});return Response.json({data:payloads.at(-1).map(()=>({id:crypto.randomUUID()}))});}
  if(path==="/emails")return Response.json({id:crypto.randomUUID()});
  throw Error("Unexpected provider path "+path);
 };
 try{
  assert.equal((await call("",undefined,false)).status,403);
  assert.equal((await call("/approve",{confirmed:false})).status,400);
  const p=await call("/preview",{confirmed:true});
  assert.equal(p.status,200,JSON.stringify(p.data));assert.equal(p.data.eligibleCount,DAILY_BATCH_LIMIT+2);
  const a=await call("/approve",{confirmed:true,expectedCount:p.data.eligibleCount,audienceFingerprint:p.data.audienceFingerprint});
  assert.equal(a.status,200);assert.equal(a.data.state,"queued");assert.equal(payloads.length,0);
  // Late users are not included, and opted-out addresses are rechecked.
  sql.prepare("INSERT INTO users VALUES('late','late@example.com','active')").run();
  sql.prepare("INSERT INTO email_unsubscribe_tokens VALUES('x','u0','member0@example.com','now','now')").run();
  const s=await sendDailyBatch(env,NEW_YEAR_KEY);
  assert.equal(s.accepted,DAILY_BATCH_LIMIT);
  assert.equal(s.state,"queued");
  assert.equal(payloads[0].length,DAILY_BATCH_LIMIT);
  assert.ok(payloads[0].every(p=>p.from==="Level Up <support@leveluphypertrophy.com>"&&p.to.length===1&&!["member0@example.com","late@example.com"].includes(p.to[0])));
  assert.equal((await sendDailyBatch(env,NEW_YEAR_KEY)).accepted,DAILY_BATCH_LIMIT);
  assert.equal(payloads.length,1);
  const token=payloads[0][0].headers["List-Unsubscribe"].match(/[0-9a-f-]{36}/i)[0];
  const click=await publicMassEmailRoute(req("/r/mass-email/"+token+"/promo"),env);
  assert.equal(click.status,302);assert.equal(click.headers.get("Location"),OFFER_URL);
  assert.equal((await publicMassEmailRoute(req("/r/mass-email/"+token+"/constructor"),env)).status,404);
  assert.equal((await call("")).data.links[0].clicks,1);
  // A definitive provider quota rejection leaves the remaining recipient pending.
  sql.exec("UPDATE mass_email_jobs SET last_attempt_day='2026-12-01'");
  quota=true;
  const blocked=await sendDailyBatch(env,NEW_YEAR_KEY);
  assert.equal(blocked.state,"queued");assert.equal(blocked.unknown,0);assert.equal(blocked.accepted,DAILY_BATCH_LIMIT);
  sql.exec("UPDATE mass_email_jobs SET last_attempt_day='2026-12-01'");
  quota=false;
  const done=await sendDailyBatch(env,NEW_YEAR_KEY);
  assert.equal(done.state,"complete");assert.equal(done.accepted,DAILY_BATCH_LIMIT+1);assert.equal(done.pending,1);
  assert.equal((await sendDailyBatch(env,NEW_YEAR_KEY)).accepted,DAILY_BATCH_LIMIT+1);
 }finally{globalThis.fetch=original;sql.close();}
});
