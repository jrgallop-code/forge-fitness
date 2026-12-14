import test from "node:test";
import assert from "node:assert/strict";
import {accountUUID,refreshVerifiedMembership,startSubscription,restoreSubscription,membershipMode} from "../js/core/referral-membership.js";
import {routineLockLabel,isSimulatedLocked} from "../js/core/membership-simulator.js";
import {programLocked} from "../js/workouts/program-access.js";
test("StoreKit access is account bound and expires independently of permanent grants",async()=>{
 let token="session",membership={},transactions=[],state="pending",count=0;
 const product={id:"levelup.pro.annual",displayPrice:"$49.99",introTrialEligible:true};
 const row={account:await accountUUID("one"),productId:product.id,transactionId:"12",expires:Date.now()+60000};
 globalThis.localStorage={getItem:k=>JSON.stringify(k.endsWith("session")?{token}:{id:"one"})};
 globalThis.fetch=async()=>({status:200,json:async()=>({membership,user:{id:"one"}})});
 globalThis.Capacitor={getPlatform:()=>"ios",Plugins:{LevelUpStoreKit:{
  entitlements:async()=>({transactions}),restore:async()=>({transactions}),
  purchase:async input=>{count++;assert.equal(input.account,row.account);return {state,transaction:row}}
 }}};
 globalThis.window={Capacitor};
 await refreshVerifiedMembership();
 assert.ok(isSimulatedLocked()&&programLocked({id:"adaptive-overload"}));
 assert.ok(routineLockLabel("smart")&&routineLockLabel("import")&&!routineLockLabel("manual"));
 for(state of ["pending","cancelled","verified"]){
  await startSubscription(product);
  assert.equal(isSimulatedLocked(),state!=="verified");
 }
 token="other";
 assert.equal(membershipMode(),"free");
 token="session";
 for(const change of [{revoked:true},{expires:1},{account:"someone-else"}]){
  transactions=[{...row,...change}];
  await refreshVerifiedMembership();
  assert.ok(isSimulatedLocked());
  await assert.rejects(restoreSubscription);
 }
 await assert.rejects(()=>startSubscription(product),/another/);
 transactions=[row];await restoreSubscription();assert.equal(membershipMode(),"pro");
 transactions=[];
 membership={permanentPro:true,tier:"founder"};
 await startSubscription(product);assert.equal(membershipMode(),"founder");
 membership={referralPro:true,referralExpiresAt:"2099-01-01"};
 await startSubscription(product);assert.equal(membershipMode(),"referral");
 assert.equal(count,3);token=null;await refreshVerifiedMembership();
});
