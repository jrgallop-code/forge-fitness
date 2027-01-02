import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {firefox,webkit} from "playwright";
const root=new URL("../",import.meta.url);
const read=p=>readFileSync(new URL(p,root));
// Load all production theme CSS in the original order, not merely the recap CSS.
const css=[...read("index.html").toString().matchAll(/href="(css\/[^"?]+\.css)(?:\?[^"]*)?"/g)].map(m=>m[1]).filter(p=>existsSync(new URL(p,root))).map(p=>read(p).toString()).join("\n");
const engine=process.env.REVIEW_ENGINE==="webkit"?webkit:firefox;
const browser=await engine.launch({headless:true});
const fixture={year:2026,workouts:156,activeDays:4,streak:2,sets:4100,minutes:9400,volume:987654,monthlyVolume:[60000,70000,80000,90000,100000,40000,60000,120000,100000,110000,70000,87654],prs:56,strength:{name:"Dumbbell Bench Press",percent:25},muscles:[{name:"Chest",sets:500},{name:"Back",sets:450},{name:"Biceps",sets:300}],favorite:{name:"Dumbbell Bench Press",sessions:30},months:Array(12).fill(13),foodDays:120,weighIns:50,activeDates:["2026-01-01","2026-01-02","2026-05-04","2026-12-31"],prDates:["2026-01-02"],trainingWeeks:["2025-12-29","2026-01-05"],weeklyStreak:2,streakStart:"2025-12-29",streakEnd:"2026-01-11",topLifts:[{name:"Leg Press",weight:400,reps:10},{name:"Bench Press",weight:180,reps:8}],programs:[{name:"Upper / Lower",sessions:87},{name:"Full body",sessions:69}]};
try{
 for(const [width,height,theme] of [[320,568,"light"],[390,844,"dark"]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("https://review.test/**",route=>{
   const path=new URL(route.request().url()).pathname.slice(1);
   if(!path)return route.fulfill({contentType:"text/html",body:`<!doctype html><html data-theme-mode="${theme}" data-theme="elevate-${theme}"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body><main id="content"><header>Dashboard</header></main><script type="module">import {initializeAnnualReviewCard} from "/js/progress/annual-review.js";initializeAnnualReviewCard(document.querySelector("main"));</script></body></html>`});
   if(path==="js/progress/monthly-report.js")return route.fulfill({contentType:"text/javascript",body:"export function hasAnnualReviewActivity(){return localStorage.getItem('review-test-has-history')==='1';} export function buildAnnualReview(){return "+JSON.stringify(fixture)+";}"});
   if(!existsSync(new URL(path,root)))return route.fulfill({status:404,body:"not found"});
   const contentType=path.endsWith(".js")?"text/javascript":path.endsWith(".css")?"text/css":path.endsWith(".webp")?"image/webp":path.endsWith(".png")?"image/png":"application/octet-stream";
   return route.fulfill({contentType,body:read(path)});
  });
  await page.goto("https://review.test/");
  await page.waitForFunction(()=>document.readyState==="complete");
  assert.equal(await page.locator("[data-annual-review-card]").count(),0);
  await page.evaluate(()=>localStorage.setItem("review-test-has-history","1"));
  await page.reload();
  await page.locator("[data-annual-review-card]").click();
  assert.equal(await page.locator(".annual-review-dialog[open]").count(),1);
  await page.getByRole("button",{name:"Close review"}).click();
  await page.locator(".annual-review-dialog").waitFor({state:"detached"});
  assert.equal(await page.locator("[data-annual-review-card]").count(),1);
  await page.locator("[data-annual-review-card]").click();
  await page.getByRole("button",{name:"Begin review →"}).click();
  const seen=new Set();
  for(let i=0;i<12;i++){
   let scene=await page.locator(".annual-review-dialog").getAttribute("data-scene");
   seen.add(scene);
   const geometry=await page.evaluate(()=>{
    const dialog=document.querySelector(".annual-review-dialog"),next=dialog.querySelector(".annual-next"),content=dialog.querySelector(".annual-story-page");
    const b=next.getBoundingClientRect();return {controlsVisible:b.top>=0&&b.bottom<=innerHeight+1,overflow:content.scrollWidth>content.clientWidth+1};
   });
   assert.ok(geometry.controlsVisible,scene+" navigation clipped on "+width);
   assert.equal(geometry.overflow,false,scene+" horizontal overflow on "+width);
   // The app theme formerly forced black text onto blue and dark recap backgrounds.
   const contrast=await page.evaluate(()=>{
    const dialog=document.querySelector(".annual-review-dialog");
    const rgb=s=>s.startsWith("#")?s.slice(1).match(/.{2}/g).map(x=>parseInt(x,16)):s.match(/[\d.]+/g).slice(0,3).map(Number);
    const l=values=>values.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    const bg=l(rgb(getComputedStyle(dialog).getPropertyValue("--bg").trim()));
    return [...dialog.querySelectorAll(".annual-story-page strong,.annual-story-page b,.annual-kicker,.annual-stat-label,.annual-sub-stat span,.annual-volume-month")].filter(n=>n.textContent.trim()).map(n=>{const fg=l(rgb(getComputedStyle(n).color));return {text:n.textContent.trim(),ratio:(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)};}).filter(x=>x.ratio<4.5);
   });
   assert.deepEqual(contrast,[],scene+" low contrast in Elevate "+theme);
   if(scene==="volume"){
      assert.equal(await page.locator(".annual-volume-bar").count(),12);
      assert.equal(await page.locator(".annual-volume-column.peak").count(),1);
      assert.match(await page.locator(".annual-volume-peak").textContent(),/Aug/i);
      assert.equal(await page.locator(".annual-plates").count(),0);
   }
   if(scene==="calendar"){assert.equal(await page.locator(".annual-month").count(),12);assert.equal(await page.locator(".annual-day.active,.annual-day.pr").count(),4);}
   if(scene==="muscle")assert.equal(await page.locator(".annual-muscle-body").count(),2);
   if(scene==="final"){assert.equal(await page.getByRole("button",{name:/share|save image/i}).count(),0);await page.getByRole("button",{name:"Done",exact:true}).click();break;}
   await page.getByRole("button",{name:"Next →",exact:true}).click();
  }
  assert.deepEqual([...seen],["volume","strength","program","muscle","calendar","streak","nutrition","final"]);
  await page.locator(".annual-review-dialog").waitFor({state:"detached"});
  assert.equal(await page.locator("[data-annual-review-card]").count(),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem("level_up_annual_review_dismissed_2026:guest")),"1");
  await page.reload();
  await page.waitForFunction(()=>document.readyState==="complete");
  assert.equal(await page.locator("[data-annual-review-card]").count(),0);
  await page.evaluate(()=>localStorage.removeItem("level_up_annual_review_dismissed_2026:guest"));
  await page.reload();
  await page.getByRole("button",{name:"Dismiss 2026 recap from dashboard"}).click();
  assert.equal(await page.locator("[data-annual-review-card]").count(),0);
  assert.equal(await page.locator(".annual-review-dialog").count(),0);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log(engine.name()+": annual recap layout and text contrast pass in both Elevate themes.");
}finally{await browser.close();}
