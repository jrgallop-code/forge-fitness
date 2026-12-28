import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const source=read("js/privacy/basic-engagement.js").replace(/\bexport /g,"");
function setup({allowed,actionFlags}){
 const calls=[],listeners={};const state={allowed,actionFlags};
 const ctx={localStorage:{getItem:()=>JSON.stringify({token:"test"})},navigator:{onLine:true},document:{hidden:false,addEventListener(){}},window:{addEventListener:(n,fn)=>listeners[n]=fn,dispatchEvent(){}},CustomEvent:class{},setTimeout(){},setInterval(){},fetch:async(url,options)=>{
  const body=options.body?JSON.parse(options.body):null;calls.push({url,method:options.method,body});
  if(options.method==="PUT"){state.allowed=body.allowed;state.actionFlags=body.actionFlags;}
  return {ok:true,json:async()=>({...state})};
 }};
 const api=vm.runInNewContext(source+"\n({reportBasic,reportBasicFunnel,setBasicChoice,loadBasicChoice})",ctx);return {api,calls,listeners};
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
test("detailed choice never changes basic choice in account settings",()=>{
 const ui=read("js/more/account-cloud-ui.js"),a=ui.slice(ui.indexOf("function updateAnalyticsChoice"),ui.indexOf("async function updateBasicActivity"));assert.match(a,/setAnalyticsConsent/);assert.doesNotMatch(a,/setBasicChoice/);
 const b=ui.slice(ui.indexOf("async function updateBasicActivity"),ui.indexOf("async function createTransferCode"));assert.match(b,/setBasicChoice/);assert.doesNotMatch(b,/setAnalyticsConsent/);
 const p=read("js/privacy/analytics-consent.js");assert.match(p,/finishChoice\(true,false\)/);assert.match(p,/finishChoice\(false,false\)/);
});
