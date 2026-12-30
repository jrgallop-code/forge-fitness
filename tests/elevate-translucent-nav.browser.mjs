import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {existsSync} from "node:fs";
import {webkit,firefox} from "playwright";
const read=p=>readFile(new URL("../"+p,import.meta.url),"utf8");
const index=await read("index.html");
const paths=[...index.matchAll(/<link\b[^>]*href="(css\/[^"?]+)(?:\?[^"]*)?"[^>]*>/g)].map(m=>m[1]);
assert.ok(paths.includes("css/elevate-translucent-nav.css"));
// The browser ignores unavailable legacy stylesheet links. Match that
// behavior in the fixture while still requiring the tint stylesheet above.
const available=paths.filter(p=>existsSync(new URL("../"+p,import.meta.url)));
const missing=paths.filter(p=>!available.includes(p));
if(missing.length)console.warn("Legacy stylesheet links unavailable:",missing.join(", "));
const before=(await Promise.all(available.filter(p=>p!=="css/elevate-translucent-nav.css").map(read))).join("\n");
const tint=await read("css/elevate-translucent-nav.css");
for(const engine of [firefox,webkit]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  for(const [theme,expected] of [["elevate-dark","rgba(16, 18, 22, 0.84)"],["elevate-light","rgba(255, 255, 255, 0.87)"]]){
   await page.setContent(`<!doctype html><html class="levelup-native-ios" data-theme="${theme}"><body><div id="app"><main id="content"><div class="progress-page">Progress</div></main></div><nav class="bottom-nav ios-quick-log-nav-enabled has-ios-tab-glass">${["dashboard","workout","energy","progress","more"].map((tab,i)=>`<button class="nav-btn ${i===0?"active":""}" data-page="${tab}"><svg class="nav-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg><span>${tab}</span></button>`).join("")}</nav><button class="ios-quick-log-nav"><span>+</span></button></body></html>`);
   await page.addStyleTag({content:before});
   const measure=()=>page.locator(".bottom-nav").evaluate(el=>{
    const rect=e=>{let r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
    const s=getComputedStyle(el);
    return {background:s.backgroundColor,filter:s.backdropFilter||s.webkitBackdropFilter||"none",nav:rect(el),tabs:[...el.querySelectorAll("button")].map(b=>({rect:rect(b),color:getComputedStyle(b).color,opacity:getComputedStyle(b).opacity,background:getComputedStyle(b).backgroundColor,pointer:getComputedStyle(b).pointerEvents})),orb:rect(document.querySelector("body > .ios-quick-log-nav"))};
   });
   const original=await measure();
   await page.addStyleTag({content:tint});
   const updated=await measure();
   assert.equal(updated.background,expected);
   assert.equal(updated.filter,"none");
   assert.deepEqual(updated.nav,original.nav);
   assert.deepEqual(updated.tabs,original.tabs);
   assert.deepEqual(updated.orb,original.orb);
   for(const tab of updated.tabs)assert.equal(tab.opacity,"1");
   // Same stylesheet must leave the PWA's appearance alone.
   await page.locator("html").evaluate(el=>el.classList.remove("levelup-native-ios"));
   assert.notEqual((await measure()).background,expected);
  }
  console.log("Verified theme-specific translucency and unchanged navigation geometry:",engine.name());
 }finally{await browser.close();}
}
