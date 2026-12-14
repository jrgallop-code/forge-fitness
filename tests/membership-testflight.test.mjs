import test from "node:test";
import assert from "node:assert/strict";
import {accountUUID,setPurchaseTest,startSubscription,membershipMode,testingPurchases,refreshVerifiedMembership} from "../js/core/referral-membership.js";
test("only sandbox admin can temporarily exercise StoreKit over a founder grant",async()=>{
 let sandbox=false,isAdmin=true,token="session",purchases=0;
 globalThis.localStorage={getItem:k=>JSON.stringify(k.endsWith("session")?{token}:{id:"owner"})};
 globalThis.fetch=async()=>({status:200,json:async()=>({user:{id:"owner",isAdmin},membership:{tier:"founder",permanentPro:true}})});
 globalThis.Capacitor={Plugins:{LevelUpStoreKit:{
  testEnvironment:async()=>({sandbox}),entitlements:async()=>({transactions:[]}),
  purchase:async input=>{
   assert.equal(input.sandboxOnly,true);purchases++;
   return {state:"verified",transaction:{account:await accountUUID("owner"),productId:input.id,expires:Date.now()+5000}};
  }
 }}};
 await refreshVerifiedMembership();
 assert.equal(membershipMode(),"founder");
 await assert.rejects(()=>setPurchaseTest(true));
 sandbox=true;isAdmin=false;
 await assert.rejects(()=>setPurchaseTest(true));
 isAdmin=true;
 await setPurchaseTest(true);
 await refreshVerifiedMembership();
 assert.equal(membershipMode(),"free");
 await startSubscription({id:"levelup.pro.monthly",displayPrice:"$7.99"});
 assert.equal(membershipMode(),"pro");
 assert.equal(purchases,1);
 await setPurchaseTest(false);
 assert.equal(membershipMode(),"founder");
 await setPurchaseTest(true);
 token="switched";
 assert.equal(testingPurchases(),false);
 assert.equal(membershipMode(),"free");
});
