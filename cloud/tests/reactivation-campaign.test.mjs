import { test } from "node:test";
import assert from "node:assert/strict";
import { acceptedRate,destinationFor,eligibleContacts,publicReactivationRoute,reactivationCampaignRoute } from "../src/reactivation-campaign.js";
import { reactivationEmailContent } from "../src/reactivation-email.js";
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
  for (const suffix of ["","/segments","/preview","/test","/send"]) {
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
