import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const source=read("js/privacy/basic-engagement.js").replace(/\bexport /g,"");
function setup({allowed,actionFlags,initialToken="test"}){
 const calls=[],listeners={},timers={};const state={allowed,actionFlags};let token=initialToken;
 const ctx={localStorage:{getItem:()=>token?JSON.stringify({token}):null},navigator:{onLine:true},document:{hidden:false,addEventListener(){}},window:{Capacitor:{Plugins:{App:{addListener:(n,fn)=>{listeners[n]=fn;return Promise.resolve();}}}},addEventListener:(n,fn)=>listeners[n]=fn,dispatchEvent(){}},CustomEvent:class{},setTimeout(){},setInterval(fn,ms){timers[ms]=fn;},fetch:async(url,options)=>{
  const body=options.body?JSON.parse(options.body):null;calls.push({url,method:options.method,body});
  if(options.method==="PUT"){state.allowed=body.allowed;state.actionFlags=body.actionFlags;}
  return {ok:true,json:async()=>({...state})};
 }};
 const api=vm.runInNewContext(source+"\n({reportBasic,reportBasicFunnel,setBasicChoice,loadBasicChoice})",ctx);return {api,calls,listeners,timers,restore(t){token=t;}};
}
test("declined and unset basic permission sends no action or paywall events",async()=>{
 for(const allowed of [false,null]){const {api,calls}=setup({allowed,actionFlags:false});await api.reportBasic("active");await api.reportBasic("workout");await api.reportBasicFunnel("onboarding_paywall_viewed");assert.equal(calls.filter(c=>c.method==="POST").length,0);}
});
test("old basic-only grant is not silently expanded",async()=>{
 const {api,calls}=setup({allowed:true,actionFlags:false});await api.reportBasic("active");await api.reportBasic("workout");await api.reportBasic("food");await api.reportBasicFunnel("onboarding_paywall_viewed");
 assert.deepEqual(calls.filter(c=>c.method==="POST").map(c=>c.body),[{kind:"active"}]);
});
test("explicit basic action grant sends only categorical indicators and deduplicates",async()=>{
 const {api,calls}=setup({allowed:true,actionFlags:true});await api.reportBasic("active");await api.reportBasic("active");await api.reportBasic("workout");await api.reportBasic("workout");await api.reportBasic("food");await api.reportBasicFunnel("onboarding_paywall_viewed");await api.reportBasicFunnel("onboarding_membership_choice","trial_selected");await api.reportBasicFunnel("onboarding_membership_choice","sensitive value");await api.setBasicChoice(false);await api.reportBasic("workout");
 assert.deepEqual(calls.filter(c=>c.method==="POST").map(c=>c.body),[{kind:"active"},{kind:"workout"},{kind:"food"},{kind:"onboarding_paywall_viewed"},{kind:"onboarding_membership_choice",stage:"trial_selected"}]);
});
test("detailed choice does not enable master; master off disables detailed reporting",()=>{
 const ui=read("js/more/account-cloud-ui.js"),a=ui.slice(ui.indexOf("function updateAnalyticsChoice"),ui.indexOf("async function updateBasicActivity"));assert.match(a,/setAnalyticsConsent/);assert.doesNotMatch(a,/setBasicChoice/);
 const b=ui.slice(ui.indexOf("async function updateBasicActivity"),ui.indexOf("async function createTransferCode"));assert.match(b,/setBasicChoice/);assert.match(b,/if\(!allowed\)setAnalyticsConsent\(false\)/);
 const p=read("js/privacy/analytics-consent.js");assert.match(p,/finishChoice\(true,false\)/);assert.match(p,/finishChoice\(false,false\)/);
});

test("a late-restored native session reports an authorized open without detailed analytics; declined remains silent",async()=>{
 for(const allowed of [true,false,null]){
  const f=setup({allowed,actionFlags:false,initialToken:""});f.timers[5000]();assert.equal(f.calls.length,0);
  f.restore("restored");f.timers[5000]();await new Promise(r=>setImmediate(r));f.listeners.appStateChange({isActive:true});await new Promise(r=>setImmediate(r));
  assert.equal(f.calls.filter(c=>c.method==="POST").length,allowed===true?1:0);
  assert(f.calls.filter(c=>c.method==="POST").every(c=>c.body.kind==="active"));
 }
});
