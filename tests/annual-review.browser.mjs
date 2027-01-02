import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {firefox,webkit} from "playwright";
const root=new URL("../",import.meta.url);
const read=p=>readFileSync(new URL(p,root));
const engine=process.env.REVIEW_ENGINE==="webkit"?webkit:firefox;
const browser=await engine.launch({headless:true});
const fixture={year:2026,workouts:156,activeDays:4,streak:2,sets:4100,minutes:9400,volume:987654,prs:56,strength:{name:"Dumbbell Bench Press",percent:25},muscles:[{name:"Chest",sets:500},{name:"Back",sets:450},{name:"Biceps",sets:300}],favorite:{name:"Dumbbell Bench Press",sessions:30},months:Array(12).fill(13),foodDays:120,weighIns:50,activeDates:["2026-01-01","2026-01-02","2026-05-04","2026-12-31"],prDates:["2026-01-02"],trainingWeeks:["2025-12-29","2026-01-05"],weeklyStreak:2,streakStart:"2025-12-29",streakEnd:"2026-01-11",topLifts:[{name:"Leg Press",weight:400,reps:10},{name:"Bench Press",weight:180,reps:8}],programs:[{name:"Upper / Lower",sessions:87},{name:"Full body",sessions:69}]};
try{
 for(const [width,height,theme] of [[320,568,"light"],[390,844,"dark"]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("https://review.test/**",route=>{
   const path=new URL(route.request().url()).pathname.slice(1);
   if(!path)return route.fulfill({contentType:"text/html",body:`<!doctype html><html data-theme-mode="${theme}" data-theme="elevate-${theme}"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/css/styles.css"><link rel="stylesheet" href="/css/detailed-anatomy.css"><link rel="stylesheet" href="/css/annual-review.css"></head><body><main id="content"><header>Dashboard</header></main><script type="module">import {initializeAnnualReviewCard} from "/js/progress/annual-review.js";initializeAnnualReviewCard(document.querySelector("main"));</script></body></html>`});
   if(path==="js/progress/monthly-report.js")return route.fulfill({contentType:"text/javascript",body:"export function buildAnnualReview(){return "+JSON.stringify(fixture)+";}"});
   if(!existsSync(new URL(path,root)))return route.fulfill({status:404,body:"not found"});
   const contentType=path.endsWith(".js")?"text/javascript":path.endsWith(".css")?"text/css":path.endsWith(".webp")?"image/webp":path.endsWith(".png")?"image/png":"application/octet-stream";
   return route.fulfill({contentType,body:read(path)});
  });
  await page.goto("https://review.test/");
  await page.locator("[data-annual-review-card]").click();
  assert.equal(await page.locator(".annual-review-dialog[open]").count(),1);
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
   if(scene==="calendar"){assert.equal(await page.locator(".annual-month").count(),12);assert.equal(await page.locator(".annual-day.active,.annual-day.pr").count(),4);}
   if(scene==="muscle")assert.equal(await page.locator(".annual-muscle-body").count(),2);
   if(scene==="final"){assert.equal(await page.getByRole("button",{name:/share|save image/i}).count(),0);await page.getByRole("button",{name:"Done",exact:true}).click();break;}
   await page.getByRole("button",{name:"Next →",exact:true}).click();
  }
  assert.deepEqual([...seen],["volume","strength","program","muscle","calendar","streak","nutrition","final"]);
  await page.locator(".annual-review-dialog").waitFor({state:"detached"});assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log(engine.name()+": full annual recap fits compact and standard iPhone viewports.");
}finally{await browser.close();}
