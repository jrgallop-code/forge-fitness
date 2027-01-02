import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {detailedBodyMarkup} from "../js/core/detailed-anatomy.js";
const read=p=>readFileSync(p,"utf8");
const source=read("js/core/smart-build-promo.js");
function setup({pro=false,guest=false,seen=false,blocked=false,known=true}={}){
 const values=new Map([
  ["level_up_cloud_session",guest?"null":JSON.stringify({token:"session"})],
  ["level_up_cloud_account",guest?"null":JSON.stringify({id:"person"})],
  ["level_up_verified_membership_v1",known?JSON.stringify({token:"session",owner:"person"}):"null"],
  ["level_up_guest_mode",guest?"1":"0"],
 ]);
 const queue=[],events=[],buttons={},listeners={},navigation=[];
 let dialog,appendCount=0,paywalls=0;
 function button(key){return buttons[key]??=( {addEventListener:(name,fn)=>listeners[key+name]=fn} );}
 const doc={hidden:false,documentElement:{classList:{contains:()=>false}},getElementById:()=>null,
  querySelector:s=>s==="#content .dashboard-welcome"?{}:blocked?{}:null,
  createElement:()=>dialog={setAttribute(){},querySelector:button,querySelectorAll:()=>[button("dismiss")],addEventListener:(n,f)=>listeners[n]=f,showModal(){this.open=true},close(){this.open=false;listeners.close?.()},remove(){}},
  body:{append(){appendCount++}},addEventListener:(n,f)=>events.push(f),removeEventListener(){},dispatchEvent:e=>navigation.push(e.detail.page)};
 const c={localStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)},document:doc,console,Date,encodeURIComponent,CustomEvent:class {constructor(name,opts){this.detail=opts.detail}},
  simulatorAvailable:()=>true,onboardingIsHandled:()=>true,hasVerifiedPro:()=>pro,testingPurchases:()=>false,
  getAnatomySex:()=>"female",detailedBodyMarkup,openMembershipOffer:()=>paywalls++,setTimeout:f=>queue.push(f)};
 vm.createContext(c);
 vm.runInContext(source.replace(/^import .*;\n/gm,"").replace(/^export /gm,"")+"\nObject.assign(this,{campaignKey,promoEligible,smartBuildPromoMarkup,initializeSmartBuildPromotion});",c);
 if(seen)values.set(c.campaignKey(guest?"guest":"person"),"1");
 return {c,queue,values,listeners,buttons,navigation, get dialog(){return dialog},get appendCount(){return appendCount},get paywalls(){return paywalls},start(){c.initializeSmartBuildPromotion();queue.shift()?.()}};
}
test("both memberships see the campaign; only free users enter the paywall",()=>{
 for(const pro of [false,true]){
  const h=setup({pro});h.start();assert.equal(h.appendCount,1);assert.ok(h.dialog.open);
  assert.match(h.dialog.innerHTML,pro?/Open Smart Build/:/Explore Level Up Pro/);
  assert.match(h.dialog.innerHTML,/data-detailed-sex="female"/);assert.match(h.dialog.innerHTML,/data-detailed-side="front"/);assert.match(h.dialog.innerHTML,/data-detailed-side="back"/);
  assert.equal(h.values.get(h.c.campaignKey("person")),"1");h.listeners["[data-sbp-action]click"]();
  assert.equal(h.dialog.open,false);assert.equal(h.paywalls,pro?0:1);assert.deepEqual(h.navigation,pro?["program-builder"]:[]);
 }
});
test("dismissal, duplicate initialization and unsafe startup guards",()=>{
 const h=setup();h.start();h.listeners.dismissclick();assert.equal(h.dialog.open,false);h.c.initializeSmartBuildPromotion();assert.equal(h.appendCount,1);assert.equal(h.queue.length,0);
 for(const options of [{seen:true},{blocked:true},{known:false}]){const t=setup(options);t.start();assert.equal(t.appendCount,0);}
 const guest=setup({guest:true});guest.start();assert.equal(guest.appendCount,1);
 const eligible=h.c.promoEligible;
 const base={native:true,handled:true,viewer:{known:true,pro:true},seen:false,blocked:false,testing:false};
 assert.equal(eligible(base),true);
 for(const flag of ["native","handled","seen","blocked","testing"])assert.equal(eligible({...base,[flag]:!base[flag]}),false);
});
test("release wires the independent theme, reduced motion, and native launch",()=>{
 assert.match(read("index.html"),/smart-build-promo\.css\?v=1/);
 assert.match(read("js/app.js"),/navigate\("home"\);\s*initializeSmartBuildPromotion\(\)/);
 assert.match(read("service-worker.js"),/smart-build-promo\.js\?v=1/);
 const css=read("css/smart-build-promo.css");assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/100dvh/);assert.match(css,/sbp-muscle/);assert.match(css,/sbp-scan/);
});
