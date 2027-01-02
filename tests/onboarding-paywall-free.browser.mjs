import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {firefox,webkit} from 'playwright';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('index.html');
const css=[...html.matchAll(/href="(css\/[^"?]+\.css)(?:\?[^"]*)?"/g)].map(m=>m[1]).filter(p=>existsSync(new URL('../'+p,import.meta.url))).map(read).join('\n');
const code=read('js/core/membership-simulator.js').replace(/^import .*\n/gm,'').replace(/^export \{membershipMode\};\n/m,'').replace(/\bexport /g,'');
const stripModules=source=>source.replace(/^import .*\n/gm,'').replace(/^export /gm,'');
const visuals=['js/core/detailed-anatomy-masks.js','js/core/detailed-anatomy.js','js/core/paywall-feature-previews.js'].map(p=>stripModules(read(p))).join('\n');
const engine=process.env.PAYWALL_ENGINE==='webkit'?webkit:firefox;
const browser=await engine.launch({headless:true});
try{
 for(const [width,height,theme,unavailable] of [[320,568,'elevate-light',false],[320,568,'elevate-dark',true],[375,667,'elevate-dark',true],[375,667,'elevate-light',false],[390,844,'elevate-dark',false],[390,844,'elevate-light',false]]){
  const page=await browser.newPage({viewport:{width,height}});
  await page.setContent('<!doctype html><html data-theme="'+theme+'" data-theme-mode="'+(theme.endsWith('light')?'light':'dark')+'"><head><style>'+css+'</style></head><body></body></html>');
  await page.addScriptTag({content:'window.Capacitor={getPlatform:()=>"ios"}; window.purchaseCalls=0; window.selection=null; const testingPurchases=()=>true,hasVerifiedPro=()=>false,membershipMode=()=>"free",productIds=["levelup.pro.annual","levelup.pro.monthly"],store=()=>({products:async()=>{'+(unavailable?'throw Error("offline");':'return {products:productIds.map(id=>({id,displayPrice:"$5.99",purchaseEnabled:true,introTrialEligible:true}))};')+'}}),startSubscription=()=>{window.purchaseCalls++;},restoreSubscription=()=>{window.purchaseCalls++;},refreshVerifiedMembership=()=>{},paywallFeatureVisual=(()=>{ '+visuals+'\nreturn paywallFeatureVisual;})();'+code+'\nopenMembershipOffer({onboarding:true,complimentaryPlanReady:true,onSelect:s=>window.selection=s});'});
  assert.equal(await page.locator('.sim-pro-highlights .sim-pro-visual').count(),8);
  assert.ok(await page.locator('.sim-pro-visual--muscle svg polyline').count());
  assert.ok(await page.locator('.sim-pro-visual--volume svg image[href$="male-front-light.webp"]').count());
  assert.ok(await page.locator('.sim-pro-visual--premium img[src$="strength-big-three.webp"]').count());
  await page.getByRole('button',{name:unavailable?'Plans unavailable':'Start 14-day free trial'}).waitFor();
  const visibility=await page.evaluate(()=>{
   const d=document.querySelector('#membership-simulator-dialog'),free=d.querySelector('[data-sim-continue]'),primary=d.querySelector('[data-sim-trial]'),scroll=d.querySelector('.sim-paywall-scroll'),actions=d.querySelector('.sim-purchase-actions');
   const shortcut=d.querySelector('[data-sim-top-free]'),shortcutBox=shortcut.getBoundingClientRect();
   const initial=free.getBoundingClientRect(),initialDialog=d.getBoundingClientRect(),context=d.querySelector('.sim-purchase-context'),contextBox=context.getBoundingClientRect();
   scroll.scrollTop=scroll.scrollHeight;
   const b=free.getBoundingClientRect(),p=primary.getBoundingClientRect(),dialog=d.getBoundingClientRect(),a=actions.getBoundingClientRect();
   return {shortcutHit:shortcut.contains(document.elementFromPoint(shortcutBox.left+shortcutBox.width/2,shortcutBox.top+shortcutBox.height/2)),initialBottom:initial.bottom,initialDialogBottom:initialDialog.bottom,contextHeight:contextBox.height,top:b.top,bottom:b.bottom,trialBottom:p.bottom,dialogBottom:dialog.bottom,height:innerHeight,actionBottom:a.bottom,unchanged:Math.abs(initial.top-b.top)<1,hit:free.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)),clip:getComputedStyle(d.querySelector('.sim-brand img')).clipPath};
  });
  assert.ok(visibility.shortcutHit && visibility.initialBottom<=visibility.initialDialogBottom+1 && visibility.contextHeight>0 && visibility.top>=visibility.trialBottom && visibility.bottom<=visibility.dialogBottom+1 && visibility.bottom<=visibility.height && visibility.bottom<=visibility.actionBottom+1 && visibility.unchanged && visibility.hit,JSON.stringify(visibility));
  assert.notEqual(visibility.clip,'none');
  await page.getByRole('button',{name:'Continue with Free'}).click();
  assert.deepEqual(await page.evaluate(()=>[window.selection,window.purchaseCalls]),['free',0]);
  await page.evaluate(()=>{window.selection=null;openMembershipOffer({preview:true,complimentaryPlanReady:true,onSelect:s=>window.selection=s});});
  await page.getByRole('button',{name:'Continue with Free',exact:true}).waitFor();
  await page.getByRole('button',{name:'Continue free',exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>[window.selection,window.purchaseCalls]),[null,0]);
  await page.close();
 }
 console.log(engine.name()+' onboarding paywall: Free stays visible and makes no purchase in 6 compact and standard iPhone configurations, including unavailable pricing.');
}finally{await browser.close();}
