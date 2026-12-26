import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {firefox,webkit} from "playwright";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const engine=process.env.PAYWALL_ENGINE==="webkit"?webkit:firefox;
const browser=await engine.launch({headless:true});
try{
 for(const theme of ["light","dark"]){
  const page=await browser.newPage({viewport:{width:375,height:667}});
  const palette=theme==="light"?"--bg:#fff;--card:#fff;--text:#16181d;--muted:#5f6775;--line:#dce0e6":"--bg:#0c0d0f;--card:#111216;--text:#f5f6f8;--muted:#a3a6b0;--line:#303038";
  await page.setContent('<style>'+read("css/onboarding.css")+'</style><main class="levelup-onboarding"><section class="ob-personal-details" style="'+palette+';--accent:#3586f4;width:100%"><div class="onboarding-profile-grid" id="host"></div></section></main>');
  await page.addScriptTag({content:read("js/onboarding/measurement-ruler.js").replace(/^export /gm,"")+'\nwindow.mount=(config)=>{const h=document.querySelector("#host");h.innerHTML=measurementRuler(config);bindMeasurementRulers(h);window.events=0;h.addEventListener("input",()=>window.events++);};'});
  const config={id:"age",label:"Age",unit:"years",min:18,max:100,initial:30,precision:0,value:""};
  await page.evaluate(config=>window.mount(config),config);
  const input=page.locator("input"),track=page.getByRole("slider");
  assert.equal(await input.inputValue(),"");
  const b=await track.boundingBox();
  await page.mouse.move(b.x+b.width/2,b.y+30);await page.mouse.down();await page.mouse.move(b.x+b.width/2-69,b.y+30,{steps:5});await page.mouse.up();
  assert.equal(await input.inputValue(),"33");
  assert.equal(await page.evaluate(()=>window.events),1);
  await track.focus();await page.keyboard.press("ArrowRight");assert.equal(await input.inputValue(),"34");
  await input.fill("38");assert.equal(await track.getAttribute("aria-valuenow"),"38");
  await page.getByRole("button",{name:"Decrease Age"}).click();assert.equal(await input.inputValue(),"37");
  await track.focus();await page.keyboard.press("Home");assert.equal(await input.inputValue(),"18");
  await page.evaluate(()=>window.mount({id:"goalWeightLb",label:"Goal weight",unit:"lb",min:1,max:1100,initial:165,precision:1,value:""}));
  assert.equal(await input.inputValue(),"");await input.fill("172.5");assert.equal(await track.getAttribute("aria-valuenow"),"172.5");await input.fill("");assert.equal(await input.inputValue(),"");
  assert.equal(await page.locator(".ob-measurement").evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  await page.close();
 }
 console.log(engine.name()+": age dragging, keyboard, precision, blank optional values and compact light/dark layout passed.");
}finally{await browser.close();}
