import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {syncTrialCurrent,syncTrialHistory,appleSubscriptionSync} from "../src/apple-subscription-sync.js";
import {recordTrialRenewalSnapshot} from "../src/subscription-report.js";
const now=Date.now(),day=86400000,account="00000000-0000-5000-8000-000000000001";
const t={bundleId:"com.leveluphypertrophy.app",productId:"levelup.pro.monthly",environment:"Production",transactionId:"10",originalTransactionId:"10",appAccountToken:account,offerDiscountType:"FREE_TRIAL",purchaseDate:now-day*3,expiresDate:now+day*11};
const renew=(status,date,extra={})=>({autoRenewStatus:status,signedDate:date,originalTransactionId:t.originalTransactionId,environment:t.environment,...extra});
const n=(status,date)=>({notificationType:"DID_CHANGE_RENEWAL_STATUS",subtype:status?"AUTO_RENEW_ENABLED":"AUTO_RENEW_DISABLED",signedDate:date,data:{environment:"Production",signedTransactionInfo:t,signedRenewalInfo:renew(status,date)}});
function fixtures(){
 const db=new DatabaseSync(":memory:");
 for(const migration of ["20261214_apple_memberships.sql","20261214_subscription_revenue.sql","20261225_trial_renewal_status.sql"])db.exec(readFileSync(new URL("../migrations/"+migration,import.meta.url),"utf8"));
 db.prepare("INSERT INTO apple_memberships(environment,original_id,transaction_id,account_token,product_id,purchased_ms,signed_ms,expires_ms,revoked) VALUES(?,?,?,?,?,?,?,?,0)").run(t.environment,t.originalTransactionId,t.transactionId,account,t.productId,t.purchaseDate,t.purchaseDate,t.expiresDate);
 db.prepare("INSERT INTO subscription_sales(environment,original_id,transaction_id,account_token,product_id,started_ms,purchased_ms,expires_ms,signed_ms,trial) VALUES(?,?,?,?,?,?,?,?,?,1)").run(t.environment,t.originalTransactionId,t.transactionId,account,t.productId,t.purchaseDate,t.purchaseDate,t.expiresDate,t.purchaseDate);
 const wrap=(sql,args=[])=>({bind:(...a)=>wrap(sql,a),all:()=>({results:db.prepare(sql).all(...args)}),run:()=>db.prepare(sql).run(...args)});
 return {d1:{prepare:sql=>wrap(sql)},row:()=>db.prepare("SELECT * FROM subscription_sales").get()};
}
const verify={verifyAndDecodeTransaction:async x=>x,verifyAndDecodeRenewalInfo:async x=>x,verifyAndDecodeNotification:async x=>x};
test("current status does not invent a cancellation date; historical event backfills without overriding a newer snapshot",async()=>{
 const {d1,row}=fixtures();
 const response=await syncTrialCurrent(d1,async path=>{
  assert.equal(path,"/inApps/v1/subscriptions/10");
  return {data:[{lastTransactions:[{originalTransactionId:"10",signedTransactionInfo:t,signedRenewalInfo:renew(0,now)}]}]};
 },verify,"Production","",now);
 assert.equal(response.updated,1);assert.equal(row().auto_renew_status,0);assert.equal(row().trial_first_disabled_ms,null);
 const early=t.purchaseDate+60*60*1000;
 const history=await syncTrialHistory(d1,async(path,body)=>{
  assert.equal(path,"/inApps/v1/notifications/history");
  assert.equal(body.notificationType,"DID_CHANGE_RENEWAL_STATUS");
  return {notificationHistory:[{signedPayload:n(0,early)},{signedPayload:n(1,early+1000)}],hasMore:true,paginationToken:"next"};
 },verify,"Production",{startDate:now-4*day,endDate:now},now);
 assert.equal(history.updated,2);assert.equal(history.nextToken,"next");assert.equal(row().trial_first_disabled_ms,early);assert.equal(row().auto_renew_status,0);assert.equal(row().renewal_observed_ms,now);
 assert.equal(await recordTrialRenewalSnapshot(d1,t,renew(1,now+1000),now),true);assert.equal(row().auto_renew_status,1);assert.equal(row().trial_first_disabled_ms,early);
});
test("current status rejects unrelated accounts and mismatched environment; missing credentials never read D1",async()=>{
 const {d1,row}=fixtures();
 const r=await syncTrialCurrent(d1,async()=>({data:[{lastTransactions:[{originalTransactionId:"10",signedTransactionInfo:{...t,appAccountToken:"other"},signedRenewalInfo:renew(0,now)}]}]}),verify,"Production","",now);
 assert.equal(r.updated,0);assert.equal(r.unavailable,1);assert.equal(row().auto_renew_status,null);
 assert.equal(await recordTrialRenewalSnapshot(d1,t,renew(0,now,{environment:"Sandbox"}),now),false);
 assert.equal((await appleSubscriptionSync({}, {kind:"current"})).status,503);
});
