import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {recordCampaignRedemption,campaignReport,CAMPAIGN_START} from "../src/apple-offer-campaign.js";
import {syncCampaignHistory} from "../src/apple-subscription-sync.js";
const now=CAMPAIGN_START+86400000;
const t={bundleId:"com.leveluphypertrophy.app",productId:"levelup.pro.monthly",environment:"Production",offerType:3,offerIdentifier:"New Year 2027 - LEVELUP30",offerDiscountType:"FREE_TRIAL",transactionId:"123",originalTransactionId:"123",signedDate:now,purchaseDate:now-1000};
function fixture(){
 const sql=new DatabaseSync(":memory:");
 sql.exec(readFileSync(new URL("../migrations/20261228_apple_offer_campaign.sql",import.meta.url),"utf8"));
 return {prepare:q=>({bind:(...a)=>({run:()=>sql.prepare(q).run(...a),all:()=>({results:sql.prepare(q).all(...a)})})})};
}
test("campaign counts signed offer redemption even without an account, once per subscription chain, not normal trials or sandbox",async()=>{
 const db=fixture();
 assert.deepEqual(await recordCampaignRedemption(db,t,now),{matched:true,added:true});
 assert.deepEqual(await recordCampaignRedemption(db,t,now),{matched:true,added:false});
 for(const extra of [{offerType:1},{offerIdentifier:"other"},{productId:"levelup.pro.annual"},{transactionId:"456"},{offerDiscountType:"PAY_UP_FRONT"},{bundleId:"invalid"}])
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
