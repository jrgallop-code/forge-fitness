import assert from "node:assert/strict";
import fs from "node:fs";
import { firefox, webkit } from "playwright";
import { DETAILED_BODY_TEST } from "../js/core/detailed-anatomy.js";
const browser = await (process.env.ANATOMY_ENGINE === "webkit" ? webkit : firefox).launch({headless:true});
const css = ["css/detailed-anatomy.css","css/logger-swipe-navigation.css"].map(p=>fs.readFileSync(p,"utf8")).join("\n");
try {
  for(const sex of ["male","female"])for(const theme of ["elevate-light","elevate-dark"]){
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.route("https://live-anatomy.test/**",async route=>{
      const url=new URL(route.request().url());
      if(url.pathname==="/")return route.fulfill({contentType:"text/html",body:`<!doctype html><html data-theme="${theme}" data-theme-mode="${theme==="elevate-light"?"light":"dark"}"><style>${css}body{margin:0;--card:#151515;--text:#ddd;--line:#888;--accent:#3788fa;--muted:#aaa}</style><body><section id="workout-session-logger"><header class="logger-compact-workout-header"></header></section></body></html>`});
      const path=url.pathname.slice(1);
      if(!fs.existsSync(path))return route.fulfill({status:404,body:"Missing fixture asset"});
      return route.fulfill({contentType:path.endsWith(".js")?"text/javascript":path.endsWith(".webp")?"image/webp":path.endsWith(".svg")?"image/svg+xml":"application/octet-stream",body:fs.readFileSync(path)});
    });
    await page.goto("https://live-anatomy.test/");
    await page.evaluate(async({sex,theme})=>{
      window.__levelUpAnatomySexPreview=sex;
      localStorage.setItem("level_up_appearance_settings",JSON.stringify({theme}));
      const {refreshLiveWorkoutSummary}=await import("/js/workouts/logger-live-summary.js?v=live-summary-2");
      const {applyAppearanceTheme}=await import("/js/core/appearance-theme.js?v=appearance-themes-3");
      const {getSetBandColor}=await import("/js/core/muscle-map-colors.js?v=set-spectrum-1");
      const logger=document.querySelector("#workout-session-logger");
      const session={id:"live-anatomy-test",exercises:[{exerciseId:"standing-calf-raise",muscleGroup:"Calves",type:"isolation",sets:[{weight:40,reps:10,completed:false},{weight:10,reps:10,completed:true,isWarmup:true}]}]};
      window.testLive={
        confirm:completed=>{session.exercises[0].sets[0].completed=completed;refreshLiveWorkoutSummary(logger,session);},
        theme:t=>applyAppearanceTheme(t),
        color:t=>{const el=document.createElement("span");el.style.color=getSetBandColor(1,t);document.body.append(el);const color=getComputedStyle(el).color;el.remove();return color;}
      };
      window.testLive.confirm(false);
    },{sex,theme});
    const miniature=page.locator(".logger-live-map-button");
    assert.equal(await miniature.locator("svg").count(),2);
    assert.equal(await page.locator("[data-live-sets]").textContent(),"0");
    if(!DETAILED_BODY_TEST){await page.close();continue;}
    assert.equal(await miniature.locator("svg.levelup-detailed-anatomy").count(),2);
    const check=async(scope,active,selectedTheme)=>{
      const result=await scope.evaluate(async(scope,{active,selectedTheme})=>{
        const maps=[...scope.querySelectorAll("svg.levelup-detailed-anatomy")];
        const result=[];
        for(const map of maps){
          const visible=[...map.querySelectorAll("image")].filter(n=>getComputedStyle(n).display!=="none");
          for(const n of visible){const i=new Image();i.src=n.getAttribute("href");await i.decode();}
          const calf=[...map.querySelectorAll('[data-live-muscle="Calves"]')];
          result.push({sex:map.dataset.detailedSex,image:visible.map(n=>n.getAttribute("href")),opacity:getComputedStyle(map.querySelector(".detailed-anatomy-overlays")).opacity,calves:calf.map(n=>({id:n.dataset.detailedMask,fill:getComputedStyle(n).fill,opacity:getComputedStyle(n).fillOpacity})),expected:window.testLive.color(selectedTheme)});
        }
        return result;
      },{active,selectedTheme});
      assert.equal(result.length,2);
      for(const map of result){
        assert.equal(map.sex,sex);
        assert.equal(map.image.length,1);
        assert.ok(map.image[0].endsWith(selectedTheme==="elevate-light"?"-light.webp":"-dark.webp"));
        assert.equal(Number(map.opacity),.68);
        assert.ok(map.calves.length>=2);
        assert.ok(map.calves.some(n=>n.id.includes("tibialis")));
        assert.ok(map.calves.every(n=>n.opacity===(active?"1":"0")));
        if(active)assert.ok(map.calves.every(n=>n.fill===map.expected),JSON.stringify(map.calves));
      }
    };
    await check(miniature,false,theme);
    await page.evaluate(()=>window.testLive.confirm(true));
    assert.equal(await page.locator("[data-live-sets]").textContent(),"1");
    await check(miniature,true,theme);
    await miniature.click();
    const dialog=page.locator(".logger-live-muscle-dialog");
    await dialog.waitFor({state:"visible"});
    await check(dialog,true,theme);
    assert.match(await dialog.locator(".logger-live-breakdown").textContent(),/Calves/);
    const other=theme==="elevate-light"?"elevate-dark":"elevate-light";
    await page.evaluate(other=>window.testLive.theme(other),other);
    await check(dialog,true,other);
    await page.evaluate(()=>window.testLive.confirm(false));
    await check(dialog,false,other);
    await dialog.locator(".logger-live-close").click();
    await dialog.waitFor({state:"detached"});
    assert.equal(await page.locator("[data-live-sets]").textContent(),"0");
    await check(miniature,false,other);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    console.log("PASS",sex,theme,"live header and detail, complete/undo, calf and shin shading, and theme switch");
    await page.close();
  }
}finally{await browser.close();}
