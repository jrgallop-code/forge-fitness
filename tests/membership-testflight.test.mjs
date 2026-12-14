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
test("internal More screen puts the entry first without requiring a working StoreKit bridge",async()=>{
 const {readFileSync}=await import("node:fs");
 const source=readFileSync(new URL("../js/more/more-ui-v2.js",import.meta.url),"utf8");
 assert.ok(source.indexOf('${purchaseTestCard()}')<source.indexOf('${renderFounderCard()}'));
 const card=source.slice(source.indexOf("function purchaseTestCard"),source.indexOf("function installPurchaseTest"));
 const render=new Function("showTestEntry","testingPurchases","simulatorAvailable","ICONS",card+";return purchaseTestCard()");
 assert.match(render(true,()=>false,()=>false,{account:""}),/Test Apple Purchases/);
 assert.equal(render(false,()=>false,()=>false,{account:""}),"");
 globalThis.Capacitor={Plugins:{}};
 await assert.rejects(()=>setPurchaseTest(true),/Apple purchase tools/);
});
test("internal TestFlight founder can start and purchase without admin rights and recover their grant",async()=>{
 const {readFileSync}=await import("node:fs");
 const src=readFileSync(new URL("../js/core/referral-membership.js",import.meta.url),"utf8").replace("const internalFounderTests = false;","const internalFounderTests = true;");
 const mod=await import("data:text/javascript;base64,"+Buffer.from(src).toString("base64"));
 const owner="founding-user",product={id:"levelup.pro.annual",displayPrice:"$49.99"};
 let sandbox=false,grant={permanentPro:true,tier:"founder"},calls=0;
 globalThis.localStorage={getItem:key=>JSON.stringify(key.endsWith("session")?{token:"current"}:{id:owner})};
 globalThis.fetch=async()=>({status:200,json:async()=>({user:{id:owner,isAdmin:false},membership:grant})});
 globalThis.Capacitor={Plugins:{LevelUpStoreKit:{
  testEnvironment:async()=>({sandbox}),entitlements:async()=>({transactions:[]}),
  purchase:async x=>{
   assert.equal(x.sandboxOnly,true);calls++;
   return {state:"verified",transaction:{account:await mod.accountUUID(owner),productId:x.id,expires:Date.now()+60000}};
  }
 }}};
 await assert.rejects(()=>mod.setPurchaseTest(true),/sandbox/);
 sandbox=true;
 await mod.setPurchaseTest(true);
 assert.equal(mod.membershipMode(),"free");
 grant={tier:"unassigned",permanentPro:false};
 await assert.rejects(()=>mod.startSubscription(product),/ended/);
 grant={tier:"founder",permanentPro:true};
 assert.equal(await mod.startSubscription(product),"active");
 assert.equal(calls,1);
 assert.equal(mod.membershipMode(),"pro");
 await mod.setPurchaseTest(false);
 assert.equal(mod.membershipMode(),"founder");
});
