import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {recordCampaignRedemption,recordCampaignNotification,campaignReport,CAMPAIGN_START} from "../src/apple-offer-campaign.js";
import {accountUUID} from "../src/apple-account.js";
import {renderPromoRedemptions,renderPromoCampaign} from "../../admin/promo-redemptions.js";
import {syncCampaignHistory} from "../src/apple-subscription-sync.js";
const now=CAMPAIGN_START+86400000;
const t={bundleId:"com.leveluphypertrophy.app",productId:"levelup.pro.monthly",environment:"Production",offerType:3,offerIdentifier:"New Year 2027 - LEVELUP30",offerDiscountType:"FREE_TRIAL",transactionId:"123",originalTransactionId:"123",signedDate:now,purchaseDate:now-1000};
function fixture(){
 const sql=new DatabaseSync(":memory:");
 sql.exec(readFileSync(new URL("../migrations/20261228_apple_offer_campaign.sql",import.meta.url),"utf8"));
 sql.exec(readFileSync(new URL("../migrations/20261214_apple_memberships.sql",import.meta.url),"utf8"));
 sql.exec(readFileSync(new URL("../migrations/20261230_zz_apple_offer_reports.sql",import.meta.url),"utf8"));
 sql.exec("CREATE TABLE users(id TEXT PRIMARY KEY,email,display_name)");
 const reads=[];
 const db={prepare:q=>{const execute=(...a)=>({run:()=>sql.prepare(q).run(...a),all:()=>{reads.push(q);return {results:sql.prepare(q).all(...a)};}});return {...execute(),bind:execute};},sql,reads};
 return db;
}
test("campaign counts signed offer redemption even without an account, once per subscription chain, not normal trials or sandbox",async()=>{
 const db=fixture();
 assert.deepEqual(await recordCampaignRedemption(db,t,now),{matched:true,added:true});
 assert.deepEqual(await recordCampaignRedemption(db,t,now),{matched:true,added:false});
 for(const extra of [{offerType:1},{offerIdentifier:"other"},{productId:"levelup.pro.annual"},{offerDiscountType:"PAY_UP_FRONT"},{bundleId:"invalid"}])
  assert.equal((await recordCampaignRedemption(db,{...t,...extra},now)).matched,false);
 await recordCampaignRedemption(db,{...t,environment:"Sandbox"},now);
 assert.equal((await campaignReport(db,"Production")).recorded,1);
 assert.equal((await campaignReport(db,"Sandbox")).recorded,1);
 assert.equal((await campaignReport(db,"Production")).daily[0].count,1);
});
test("verified history recovers only matching production subscriptions, idempotently",async()=>{
 const db=fixture();
 const n=x=>({signedPayload:{notificationType:"SUBSCRIBED",data:{environment:x.environment,signedTransactionInfo:x}}});
 const verify={verifyAndDecodeNotification:async x=>x,verifyAndDecodeTransaction:async x=>x};
 const request=async(path,body)=>{
  assert.equal(body.notificationType,"SUBSCRIBED");
  return {notificationHistory:[n(t),n(t),n({...t,environment:"Sandbox"}),n({...t,offerType:1})],hasMore:true,paginationToken:"next"};
 };
 const r=await syncCampaignHistory(db,request,verify,"Production",{startDate:CAMPAIGN_START,endDate:now},now);
 assert.equal(r.checked,2);assert.equal(r.updated,1);assert.equal(r.nextToken,"next");
 assert.equal((await campaignReport(db,"Production")).recorded,1);
});

test("promo identities use verified membership chains, survive expiry, exclude ordinary trials and sandbox, and keep unmatched redemptions",async()=>{
 const db=fixture();
 const token=await accountUUID("alice");
 const bob=await accountUUID("bob");
 db.sql.prepare("INSERT INTO users VALUES(?,?,?)").run("alice","alice@example.test","<Alice>");
 db.sql.prepare("INSERT INTO users VALUES(?,?,?)").run("bob","bob@example.test","Bob");
 const add=(id,environment="Production",account=token)=>db.sql.prepare("INSERT INTO apple_memberships VALUES(?,?,?,?,?,?,?,?,?)").run(environment,id,account,id,"levelup.pro.monthly",now-5000,now-1000,now-10,1);
 add("123");add("second");add("third","Sandbox",bob);add("not-a-promo","Production",bob);
 add("unknown","Production",await accountUUID("deleted-account"));
 for(const id of ["123","second","third","unknown"])await recordCampaignRedemption(db,{...t,transactionId:id,originalTransactionId:id},now);
 await recordCampaignRedemption(db,{...t,transactionId:"third",originalTransactionId:"third",environment:"Sandbox"},now);
 const r=await campaignReport(db,"Production");
 assert.equal(r.recorded,4);assert.equal(r.linkedUsers,1);assert.equal(r.linkedRedemptions,2);assert.equal(r.unlinkedRedemptions,2);
 assert.deepEqual(r.redemptions.filter(x=>x.user).map(x=>x.user.id),["alice","alice"]);
 assert.equal(r.redemptions.filter(x=>x.user===null).length,2);
 assert.ok(!JSON.stringify(r).includes(token));assert.ok(!JSON.stringify(r).includes("bob@example.test"));
 const html=renderPromoRedemptions(r);
 assert.match(html,/&lt;Alice&gt;/);assert.match(html,/alice@example.test/);assert.match(html,/Not linked to a Level Up account/);assert.ok(!html.includes("<Alice>"));
 assert.match(renderPromoCampaign(r),/30-day promo · LEVELUP30/);
 const sandbox=await campaignReport(db,"Sandbox");assert.equal(sandbox.recorded,1);assert.equal(sandbox.redemptions[0].user.id,"bob");
 db.reads.length=0;
 const users=db.sql.prepare("SELECT id,email,display_name FROM users").all();
 assert.deepEqual(await campaignReport(db,"Production",{users}),r);
 assert.equal(db.reads.filter(q=>/FROM users|FROM apple_offer_redemptions/.test(q)).length,1);
 db.reads.length=0;
 assert.deepEqual(await campaignReport(db,"Production",{accountDirectory:new Map([[token,{id:"alice",name:"<Alice>",email:"alice@example.test"}]])}),r);
 assert.equal(db.reads.filter(q=>/FROM users|FROM apple_offer_redemptions/.test(q)).length,1);
});
test("unlinked-only redemptions do not read the user directory; unsupported attribution never shows false zeroes",async()=>{
 const db=fixture();await recordCampaignRedemption(db,t,now);
 const r=await campaignReport(db,"Production");
 assert.equal(r.unlinkedRedemptions,1);assert.equal(db.reads.filter(q=>/FROM users|FROM apple_offer_redemptions/.test(q)).length,1);
 assert.match(renderPromoRedemptions({recorded:1}),/not available yet/);
});


test("returning customers and signed scheduled redemptions count once, without altering entitlement",async()=>{
 const db=fixture();
 const returning={...t,transactionId:"456",originalTransactionId:"previous"};
 assert.equal((await recordCampaignRedemption(db,returning,now)).added,true);
 const old={...t,transactionId:"999",originalTransactionId:"old",offerType:undefined,offerIdentifier:undefined,offerDiscountType:undefined,purchaseDate:CAMPAIGN_START-1000};
 const renewal={environment:"Production",originalTransactionId:"old",autoRenewProductId:"levelup.pro.monthly",offerType:3,offerIdentifier:"LEVELUPADS30",offerDiscountType:"FREE_TRIAL"};
 const n={notificationType:"OFFER_REDEEMED",signedDate:now-1000,data:{environment:"Production"}};
 assert.equal((await recordCampaignNotification(db,old,{...renewal,originalTransactionId:"wrong"},n,now)).matched,false);
 assert.equal((await recordCampaignNotification(db,old,renewal,n,now)).added,true);
 assert.equal((await recordCampaignRedemption(db,{...returning,originalTransactionId:"old"},now)).added,false);
 assert.equal((await campaignReport(db,"Production")).recorded,2);
 const verify={verifyAndDecodeNotification:async x=>x,verifyAndDecodeTransaction:async x=>x,verifyAndDecodeRenewalInfo:async x=>x};
 const request=async(_,q)=>{assert.equal(q.notificationType,"OFFER_REDEEMED");return {notificationHistory:[{signedPayload:{...n,data:{...n.data,signedTransactionInfo:old,signedRenewalInfo:renewal}}}]};};
 const recovered=await syncCampaignHistory(db,request,verify,"Production",{startDate:CAMPAIGN_START,endDate:now,campaignPhase:"OFFER_REDEEMED"},now);
 assert.equal(recovered.checked,1);assert.equal(recovered.updated,0);assert.equal(recovered.nextPhase,null);
});
