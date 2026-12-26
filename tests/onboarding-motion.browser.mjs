import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {firefox,webkit} from "playwright";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const engine=process.env.PAYWALL_ENGINE==="webkit"?webkit:firefox;
const browser=await engine.launch({headless:true});
try{
 for(const reducedMotion of ["no-preference","reduce"]){
  const page=await browser.newPage({viewport:{width:390,height:720},reducedMotion});
  await page.setContent('<style>'+read("css/onboarding.css")+'</style><div class="ob-adaptive"><div id="scroll" style="height:300px;overflow:auto"><div style="height:620px">Plan overview</div><section id="card" class="ob-nutrition-plan-card" style="height:160px">Actual nutrition plan</section></div><button id="choice"><span class="ob-choice-art">Training</span></button></div>');
  await page.addScriptTag({content:read("js/onboarding/onboarding-motion.js").replace(/^export /gm,"")+'\nwindow.reveal=createOnboardingReveal(document.querySelector("#scroll"));window.reveal.observe([document.querySelector("#card")]);'});
  await page.waitForTimeout(120);
  assert.equal(await page.locator("#card").evaluate(el=>el.classList.contains("ob-reveal-in-view")),false);
  await page.locator("#scroll").evaluate(el=>{el.scrollTop=el.scrollHeight});
  if(reducedMotion==="no-preference"){
   await page.waitForFunction(()=>document.querySelector("#card").classList.contains("ob-reveal-in-view"));
   assert.equal(await page.locator("#card").evaluate(el=>getComputedStyle(el).animationName),"ob-visible-card");
  }else{
   await page.waitForTimeout(120);
   assert.equal(await page.locator("#card").evaluate(el=>el.classList.contains("ob-reveal-in-view")),false);
  }
  const tap=await page.evaluate(()=>{const b=document.querySelector("#choice");replayChoiceMotion(b);return b.querySelector(".ob-choice-art").getAnimations().some(animation=>animation.id==="ob-choice-tap");});
  assert.equal(tap,reducedMotion==="no-preference");
  await page.close();
 }
 console.log(engine.name()+": plan animation starts on visible scroll; choice art animates on tap; reduced motion respected.");
} finally{await browser.close();}
