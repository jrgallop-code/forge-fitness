import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,existsSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('js/nutrition/expenditure-intro.js');
function setup({pro=false,known=true,handled=true,nutrition=false,blocked=false,guest=false,seen=false}={}){
 const values=new Map([
 ["level_up_cloud_session",guest?"null":JSON.stringify({token:"session"})],
 ["level_up_cloud_account",guest?"null":JSON.stringify({id:"owner"})],
 ["level_up_verified_membership_v1",known?JSON.stringify({token:"session",owner:"owner"}):"null"],
 ["level_up_guest_mode",guest?"1":"0"]
 ]);
 const buttons={},listeners={},queue=new Map(),navigation=[];
 let id=0,observer,dialog,appendCount=0,paywalls=0,onNutrition=nutrition;
 const make=()=>({dataset:{},classList:{toggle(){}},setAttribute(k,v){this[k]=v}});
 const pages=[0,1,2].map(i=>({...make(),dataset:{neiPage:String(i)}}));
 const close=[make(),make()];
 const doc={hidden:false,documentElement:{classList:{contains:()=>false}},getElementById:key=>key==="content"?{}:null,
 querySelector:s=>s==="#content [data-calories-hub]"?(onNutrition?{}:null):blocked?{}:null,querySelectorAll:()=>[],
 createElement:()=>dialog={setAttribute(){},querySelector:s=>buttons[s]??=(make()),querySelectorAll:s=>s==="[data-nei-page]"?pages:close,addEventListener:(name,fn)=>listeners[name]=fn,showModal(){this.open=true},close(){this.open=false;listeners.close?.()},remove(){}},
 body:{append(){appendCount++}},addEventListener(){},removeEventListener(){},dispatchEvent:e=>navigation.push(e.detail)};
 const c={localStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)},document:doc,
 window:{addEventListener(){}},hasVerifiedPro:()=>pro,testingPurchases:()=>false,simulatorAvailable:()=>true,onboardingIsHandled:()=>handled,openMembershipOffer:()=>paywalls++,Date,encodeURIComponent,
 MutationObserver:class{constructor(cb){observer=cb}observe(){}},
 CustomEvent:class{constructor(n,o){this.detail=o.detail}},setTimeout:fn=>{queue.set(++id,fn);return id},clearTimeout:i=>queue.delete(i)};
 vm.createContext(c);
 vm.runInContext(source.replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+'\nObject.assign(this,{initializeExpenditureIntroduction,expenditureIntroEligible,expenditureIntroKey,expenditureSceneMarkup,expenditureIntroAction});',c);
 if(seen)values.set(c.expenditureIntroKey(guest?"guest":"owner"),"1");
 const flush=()=>{const entry=queue.entries().next().value;if(entry){queue.delete(entry[0]);entry[1]()}};
 return {c,values,buttons,pages,close,navigation,flush,enter(){onNutrition=true;observer();flush()},leave(){onNutrition=false;observer()},start(){c.initializeExpenditureIntroduction();flush()},get dialog(){return dialog},get appendCount(){return appendCount},get paywalls(){return paywalls}};
}
test('intro only appears on the first Nutrition visit after onboarding',()=>{
 const h=setup();h.start();assert.equal(h.appendCount,0);h.enter();assert.equal(h.appendCount,1);assert.equal(h.dialog.open,true);
 assert.equal(h.values.get(h.c.expenditureIntroKey("owner")),"1");
 h.close[0].onclick();assert.equal(h.dialog.open,false);h.leave();h.enter();assert.equal(h.appendCount,1);
 for(const params of [{seen:true},{handled:false},{blocked:true}]){const t=setup({...params,nutrition:true});t.start();assert.equal(t.appendCount,0)}
});
test('three scenes and membership-aware actions use existing destinations',()=>{
 for(const options of [{pro:true},{pro:false},{known:false},{guest:true}]){
  const h=setup({...options,nutrition:true});h.start();
  const next=h.buttons["[data-nei-next]"],body=h.buttons["[data-nei-content]"];
  assert.match(body.innerHTML,/Level Up algorithm/);
  next.onclick();assert.match(body.innerHTML,/Smoothed trend/);
  h.buttons["[data-nei-back]"].onclick();assert.match(body.innerHTML,/Food log/);
  h.pages[2].onclick();assert.match(body.innerHTML,/Example daily expenditure/);
  assert.match(body.innerHTML,/Estimated, not measured/);
  assert.match(next.innerHTML,options.pro?/View my expenditure/:options.known===false?/Got it/:/Explore Level Up Pro/);
  next.onclick();
  assert.equal(h.dialog.open,false);
  assert.equal(h.paywalls,options.pro||options.known===false?0:1);
  assert.equal(h.navigation.length,options.pro?1:0);
  if(options.pro)assert.equal(h.navigation[0].tab,"nutrition");
 }
});
test('route departure closes intro and never modifies expenditure data',()=>{
 const h=setup({nutrition:true});h.start();h.leave();assert.equal(h.dialog.open,false);
 assert.doesNotMatch(source,/calculateMaintenanceEstimate|getEnergyBalanceState|saveNutritionGoal/);
 assert.match(read('js/nutrition/calculated-maintenance.js'),/length: 21/);
 assert.match(read('js/nutrition/energy-balance-state.js'),/mode: "holding"/);
});
test('production wiring, artwork, reduced-motion and safe-area styling',()=>{
 assert.match(read('js/app.js'),/initializeExpenditureIntroduction\(\)/);
 assert.match(read('index.html'),/css\/expenditure-intro\.css\?v=2/);
 assert.match(read('service-worker.js'),/expenditure-intro-20270102-2/);
 assert.match(read('service-worker.js'),/js\/nutrition\/expenditure-intro\.js\?v=2/);
 assert.ok(existsSync(new URL('../assets/home-icons/elevate-gradient.png',import.meta.url)));
 const css=read('css/expenditure-intro.css');assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/100dvh/);assert.match(css,/@keyframes nei-line/);assert.match(css,/@keyframes nei-grow/);
});

test('new campaign permits one review after the original card; surfaces follow theme',()=>{
 const h=setup({nutrition:true});h.values.set("level_up_promo_seen:adaptive-expenditure-intro-v1:owner","1");h.start();assert.equal(h.appendCount,1);assert.match(h.c.expenditureIntroKey("owner"),/intro-v2/);
 const css=read("css/expenditure-intro.css");assert.match(css,/--nei-card:var\(--card/);assert.match(css,/--nei-ink:var\(--heading/);assert.match(css,/--nei-accent:var\(--accent/);assert.doesNotMatch(css,/radial-gradient|linear-gradient|#77eaff|#ffd48b/i);
});
