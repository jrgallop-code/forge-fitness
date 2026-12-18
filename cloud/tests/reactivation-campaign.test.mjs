import { test } from "node:test";
import assert from "node:assert/strict";
import { acceptedRate,destinationFor,eligibleContacts,eligibleLegacyContacts,LEGACY_SOURCE,RECOVERY_LOG_ID,recoveryLedgerIsExact,assertRejectedBatch,assertProviderHistory,publicReactivationRoute,reactivationCampaignRoute } from "../src/reactivation-campaign.js";
import { reactivationEmailContent, REACTIVATION_SUBJECT } from "../src/reactivation-email.js";
const token = "11111111-1111-4111-8111-111111111111";
const id2 = "22222222-2222-4222-8222-222222222222";
const id3 = "33333333-3333-4333-8333-333333333333";
const id4 = "44444444-4444-4444-8444-444444444444";
const req = (p, opts) => new Request("https://api.leveluphypertrophy.com"+p,opts);
test("hardcoded click destinations only",()=>{
  assert.match(destinationFor("booty-maker"),/^https:\/\/leveluphypertrophy\.com\//);
  assert.equal(destinationFor("https://attacker.invalid"),null);
  assert.equal(destinationFor("__proto__"),null);
  assert.equal(destinationFor("constructor"),null);
});
test("deduplicate, require explicit subscribed status and suppress opted-out duplicates",()=>{
  const contacts=[
    {id:token,email:" Member@EXAMPLE.com ",unsubscribed:false},
    {id:id2,email:"member@example.com",unsubscribed:false},
    {id:id3,email:"optout@example.com",unsubscribed:false},
    {id:id4,email:"OPTOUT@example.com",unsubscribed:true},
    {id:id4,email:"unknown@example.com"},
    {id:id4,email:"blocked@example.com",unsubscribed:false}
  ];
  assert.deepEqual(eligibleContacts(contacts,new Set(["blocked@example.com"])),{eligible:[{email:"member@example.com",contactId:token}],excluded:5});
});
test("rates use accepted rather than claimed delivered recipients",()=>{
  assert.equal(acceptedRate(2,5),40);
  assert.equal(acceptedRate(1,3),33.3);
  assert.equal(acceptedRate(0,0),null);
});
test("test content has direct URLs and no production click tracking",()=>{
  const content=reactivationEmailContent({testMode:true});
  assert.match(content.subject,/^\[TEST\]/);
  assert.doesNotMatch(content.html,/\/r\/reactivation\//);
  assert.doesNotMatch(content.text,/\/r\/reactivation\//);
});
test("nonadmin cannot use any campaign route",async()=>{
  for (const suffix of ["","/segments","/preview","/test","/send","/recover-preview","/recover-send"]) {
    const result=await reactivationCampaignRoute({request:req("/v1/admin/email/reactivation"+suffix),env:{},user:{email:"test@example.com"},isAdmin:false,json:(data,status)=>({data,status})});
    assert.equal(result.status,403);
  }
});
test("click events aggregate by recipient token and allowlist; HEAD/prefetch aren't counted",async()=>{
  let writes=0;
  const env={DB:{prepare(sql){return {bind(){return this},first(){return {exists:1}},run(){assert.match(sql,/ON CONFLICT\(token_hash,link_key\)/);writes++}}}}};
  const path="/r/reactivation/"+token+"/booty-maker";
  assert.equal((await publicReactivationRoute(req(path),env)).status,302);
  assert.equal(writes,1);
  await publicReactivationRoute(req(path,{method:"HEAD"}),env);
  await publicReactivationRoute(req(path,{headers:{"Sec-Purpose":"prefetch"}}),env);
  assert.equal(writes,1);
  assert.equal((await publicReactivationRoute(req("/r/reactivation/"+token+"/constructor"),env)).status,404);
  assert.equal((await publicReactivationRoute(req("/r/reactivation/not-a-token/booty-maker"),env)).status,404);
});
test("send requires explicit audience confirmation and rejects absent segment",async()=>{
  const json=(data,status)=>({data,status});
  const call=body=>reactivationCampaignRoute({request:req("/v1/admin/email/reactivation/send",{method:"POST"}),env:{},user:{email:"test@example.com"},isAdmin:true,json,readJson:async()=>body});
  assert.equal((await call({confirmed:false})).status,400);
  assert.equal((await call({confirmed:true,expectedCount:10})).status,400);
});

test("original active list excludes paused, opted-out, duplicate and provider-suppressed addresses; new accounts included",()=>{
  const row=(user_id,email,fields={})=>({user_id,email,current_email:email,beta_status:"active",created_at:"2026-09-20",unsubscribed_at:null,...fields});
  const list=[
    row("google-one"," Original@EXAMPLE.com "),
    row("google-dupe","original@example.com"),
    row("apple:paused","paused@example.com",{beta_status:"paused"}),
    row("email:new","new@example.com",{created_at:null}),
    row("email:out","optout@example.com",{unsubscribed_at:"2026-09-21"}),
    row("duplicate-out","OPTOUT@example.com"),
    row("provider-out","blocked@example.com"),
    row("invalid","invalid")
  ];
  assert.deepEqual(eligibleLegacyContacts(list,new Set(["blocked@example.com"])),{eligible:[{email:"original@example.com",contactId:"legacy:google-one"},{email:"new@example.com",contactId:"legacy:email:new"}],excluded:6});
});
test("legacy preview uses the exact original active account source even if historical send failed, and respects opt-outs",async()=>{
  const originalFetch=globalThis.fetch;
  const candidate=(user_id,email)=>({user_id,email,beta_status:"active",unsubscribed_at:null});
  const candidates=[candidate("one","ok@example.com"),candidate("two","provider-out@example.com"),candidate("three","blocked@example.com"),candidate("four","local-legacy@example.com")];
  const env={RESEND_API_KEY:"fake-test",DB:{prepare(sql){let values;return {bind(...args){values=args;return this},first:async()=>({status:"failed",recipient_count:2,sent_at:null}),all:async()=>{
    if(sql.includes("FROM users u LEFT JOIN")) {assert.match(sql,/u.beta_status='active'/);assert.match(sql,/trim\(u.email\)<>''/);assert.equal(values[0],1001);return {results:candidates};}
    if(sql.includes("email_unsubscribe_tokens"))return {results:[{email:" LOCAL-LEGACY@example.com "}]};
    if(sql.includes("reactivation_marketing_suppressions"))return {results:[]};
    throw new Error("unexpected query");
  }}}}};
  try {
    globalThis.fetch=async url=>{
      assert.match(url,/^https:\/\/api\.resend\.com\//);
      const path=new URL(url).pathname;
      if(path==="/contacts")return Response.json({data:[{id:token,email:"PROVIDER-OUT@example.com",unsubscribed:true}],has_more:false});
      if(path==="/suppressions")return Response.json({data:[{id:id2,email:"blocked@example.com"}],has_more:false});
      throw new Error("unexpected provider API");
    };
    const result=await reactivationCampaignRoute({request:req("/v1/admin/email/reactivation/preview",{method:"POST"}),env,user:{email:"test@example.com"},isAdmin:true,json:(data,status)=>({data,status}),readJson:async()=>({segmentId:LEGACY_SOURCE})});
    assert.equal(result.status,200);
    assert.equal(result.data.sourceType,"legacy");assert.equal(result.data.contactCount,4);assert.equal(result.data.eligibleCount,1);
    assert.equal(result.data.excludedCount,3);assert.equal(result.data.historicalSentCount,null);
    assert.equal(result.data.historicalExpectedCount,2);assert.equal(result.data.historicalStatus,"failed");
    assert.match(result.data.audienceFingerprint,/^[0-9a-f]{64}$/);assert.equal(JSON.stringify(result.data).includes("@"),false);
  } finally {globalThis.fetch=originalFetch;}
});
test("legacy opt-out syncs normalized original email across old duplicate tokens without storing a raw email in campaign ledger",async()=>{
  const originalFetch=globalThis.fetch;
  const encoded=new TextEncoder().encode("level-up-marketing-recipient-v1:old@example.com");
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",encoded)),n=>n.toString(16).padStart(2,"0")).join("");
  const writes=[];
  const env={RESEND_API_KEY:"fake-test",DB:{prepare(sql){let args;return {bind(...v){args=v;return this},first:async()=>{
    if(sql.includes("reactivation_campaign_recipients"))return {recipient_hash:hash,contact_id:"legacy:user"};
    if(sql.includes("email_unsubscribe_tokens")){assert.equal(args[0],"user");return {current_email:" Old@Example.com ",previous_email:null};}
    throw new Error("unexpected query");
  },run:async()=>{writes.push({sql,args});return {};}}}}};
  try{
    globalThis.fetch=async(url,options)=>{assert.equal(new URL(url).pathname,"/contacts/old%40example.com");assert.equal(options.method,"PATCH");assert.deepEqual(JSON.parse(options.body),{unsubscribed:true});return Response.json({id:token});};
    const result=await publicReactivationRoute(req("/email/reactivation-unsubscribe/"+token,{method:"POST"}),env);
    assert.equal(result.status,200);
    assert.equal(writes.length,3);assert.equal(writes[0].args[0],hash);
    assert.match(writes[1].sql,/INSERT OR IGNORE INTO email_unsubscribe_tokens/);
    assert.equal(writes[1].args[3],"user");assert.equal(writes[1].args[4],"old@example.com");
    assert.match(writes[2].sql,/lower\(trim\(email\)\)=\?/);
    assert.equal(writes[2].args[1],"user");assert.equal(writes[2].args[2],"old@example.com");
  }finally{globalThis.fetch=originalFetch;}
});

async function fixture() {
  const hash=async email=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("level-up-marketing-recipient-v1:"+email))),n=>n.toString(16).padStart(2,"0")).join("");
  const list=await Promise.all(Array.from({length:422},async(_,i)=>{
    const email="user"+i+"@example.com",id="00000000-0000-4000-8000-"+String(i).padStart(12,"0");
    return {email,recipient_hash:await hash(email),status:i<200?"accepted":i<300?"unknown":"pending",provider_id:i<200?id:null};
  }));
  const run={status:"blocked",error_message:"Send interrupted; some emails may have been accepted. Reconcile provider records manually. Do not retry.",segment_id:LEGACY_SOURCE,expected_count:422,created_at:"2026-12-18T14:00:00.000Z",updated_at:"2026-12-18T14:01:00.000Z"};
  const request_body=list.slice(200,300).map(r=>({subject:REACTIVATION_SUBJECT,to:[r.email],tags:[{name:"campaign",value:"reactivation_2026_12_18"}]}));
  const log={id:RECOVERY_LOG_ID,method:"POST",endpoint:"/emails/batch",response_status:429,request_body:JSON.stringify(request_body)};
  const history=list.slice(0,200).map(r=>({id:r.provider_id,subject:REACTIVATION_SUBJECT,to:[r.email]}));
  return {list,run,log,history};
}
test("recovery ledger permits exactly the known 200 accepted, 100 unknown, 122 pending run",async()=>{
  const {list,run}=await fixture();
  assert.equal(recoveryLedgerIsExact(run,list),true);
  assert.equal(recoveryLedgerIsExact({...run,expected_count:421},list),false);
  assert.equal(recoveryLedgerIsExact({...run,error_message:"recovery interrupted"},list),false);
  assert.equal(recoveryLedgerIsExact({...run,updated_at:null},list),false);
  assert.equal(recoveryLedgerIsExact(run,[...list.slice(0,200),{...list[200],status:"accepted"},...list.slice(201)]),false);
});
test("recovery requires exact 429 log and exact unknown recipient hashes, rejects truncated or overlapping body",async()=>{
  const {list,log}=await fixture(),unknown=list.slice(200,300);
  await assertRejectedBatch(log,unknown);
  await assert.rejects(assertRejectedBatch({...log,response_status:500},unknown));
  await assert.rejects(assertRejectedBatch({...log,id:token},unknown));
  await assert.rejects(assertRejectedBatch({...log,request_body:"truncated"},unknown));
  const body=JSON.parse(log.request_body);body[0].to=[list[0].email];
  await assert.rejects(assertRejectedBatch({...log,request_body:body},unknown));
});
test("reconciliation requires every known provider ID and no history entry for any remaining recipient",async()=>{
  const {list,history}=await fixture();
  await assertProviderHistory(history,list);
  await assert.rejects(assertProviderHistory(history.slice(1),list));
  await assert.rejects(assertProviderHistory([...history,{id:token,subject:REACTIVATION_SUBJECT,to:[list[250].email]}],list));
});
test("recovery send requires owner confirmation, exact log evidence and explicit count before any provider call",async()=>{
  const result=await reactivationCampaignRoute({request:req("/v1/admin/email/reactivation/recover-send",{method:"POST"}),env:{},user:{email:"owner@example.com"},isAdmin:true,json:(data,status)=>({data,status}),readJson:async()=>({confirmed:true,evidenceLogId:token,expectedCount:222})});
  assert.equal(result.status,400);
});

test("specific pinned 429 rejection can have exact empty object; full provider history remains required",async()=>{
  const {list,log}=await fixture(),unknown=list.slice(200,300);
  const response_body={statusCode:429,message:"Too many requests: You have exceeded the rate limit, which is 10 requests per second."};
  assert.equal(await assertRejectedBatch({...log,request_body:{},response_body},unknown),"rejected-before-body-logging");
  assert.equal(await assertRejectedBatch({...log,request_body:"{}",response_body:JSON.stringify(response_body)},unknown),"rejected-before-body-logging");
  for(const request_body of [null,undefined,"{",[],{to:"redacted"},'{"a":1}']) {
    await assert.rejects(assertRejectedBatch({...log,request_body,response_body},unknown));
  }
  assert.equal(await assertRejectedBatch({...log,request_body:{},response_body:{}},unknown),"rejected-before-body-logging");
  assert.equal(await assertRejectedBatch({...log,request_body:{},response_body:{message:"Rate limited"}},unknown),"rejected-before-body-logging");
  await assert.rejects(assertRejectedBatch({...log,request_body:{},response_body:{...response_body,statusCode:500}},unknown));
  await assert.rejects(assertRejectedBatch({...log,id:token,request_body:{},response_body},unknown));
  await assert.rejects(assertRejectedBatch({...log,request_body:{},response_body},unknown.slice(1)));
});
test("provider history refuses a second message to an already accepted recipient with an unrecognized provider ID",async()=>{
  const {list,history}=await fixture();
  await assert.rejects(assertProviderHistory([...history,{id:token,subject:REACTIVATION_SUBJECT,to:[list[0].email]}],list));
});
