import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const read=p=>readFileSync(p,"utf8");
test("annual data excludes other years and demo sessions, reuses authoritative metrics",()=>{
 const source=read("js/progress/monthly-report.js");
 const fn=source.slice(source.indexOf("export function buildAnnualReview"),source.indexOf("function trainingSummary(")).replace("export ","");
 const workout=(id,date,isDemo=false)=>({id,date,isDemo,durationMinutes:60,planId:"p1",planName:"Training",exercises:[{exerciseId:"bench",sets:[{weight:100,reps:10}]}]});
 const data={sessions:[workout("a","2026-01-01"),workout("b","2026-01-02"),workout("c","2027-01-01"),workout("demo","2026-01-03",true)],weights:[{date:"2026-05-01",weight:165}]};
 const context={SESSION_KEY:"sessions",WEIGHT_KEY:"weights",readArray:key=>data[key],byDate:(a,b)=>a.date.localeCompare(b.date),calculatePrCounts:()=>new Map([["b",1]]),isRecordedSet:()=>true,validWeight:()=>true,isNutritionEnabled:()=>true,readFoodLog:()=>({"2026-02-01":[{}],"2027-02-01":[{}]}),longestDateStreak:()=>2,countRecordedSets:()=>1,calculateWorkoutVolume:()=>1000,strengthSummary:()=>({best:null}),muscleSummary:()=>({rows:[{name:"Chest",sets:2}]}),monthBounds:()=>({}),exerciseName:()=>"Bench press"};
 const r=vm.runInNewContext(fn+"\nbuildAnnualReview(2026)",context);
 assert.equal(r.workouts,2);assert.equal(r.activeDays,2);assert.equal(r.sets,2);assert.equal(r.minutes,120);assert.equal(r.volume,2000);assert.equal(r.monthlyVolume.length,12);assert.equal(r.monthlyVolume[0],2000);assert.equal(r.monthlyVolume[1],0);assert.equal(r.monthlyVolume.reduce((a,b)=>a+b,0),r.volume);assert.equal(r.prs,1);assert.equal(r.foodDays,1);assert.equal(r.weighIns,1);assert.equal(r.favorite.sessions,2);assert.equal(r.months[0],2);assert.equal(r.months[1],0);assert.equal(r.weeklyStreak,1);assert.equal(r.activeDates.length,2);assert.equal(r.prDates[0],"2026-01-02");assert.equal(r.topLifts[0].weight,100);assert.equal(r.topLifts[0].reps,10);assert.equal(r.programs[0].sessions,2);
});
test("dashboard, service worker, accessibility and motion controls are wired without sharing",()=>{
 const router=read("js/core/router.js"),ui=read("js/progress/annual-review.js"),css=read("css/annual-review.css"),sw=read("service-worker.js");
 assert.equal((router.match(/initializeAnnualReviewCard\(content\)/g)||[]).length,2);
 assert.match(ui,/showModal\(\)/);assert.doesNotMatch(ui,/shareNativeImageFile|annual-share|Share your recap|calendar-art\//i);assert.match(ui,/requestAnimationFrame/);assert.match(ui,/annualReviewSlides/);assert.match(ui,/Pause automatic advance/);assert.match(ui,/detailedBodyMarkup/);
 assert.match(css,/prefers-reduced-motion/);assert.match(ui,/monthlyVolumeChart/);assert.doesNotMatch(ui,/annual-plates/);assert.match(css,/--heading:var\(--fg\);--text:var\(--fg\)/);assert.match(sw,/annual-review\.js/);assert.match(sw,/annual-review\.css/);
});

test("dashboard dismissal persists per local owner without removing the recap",()=>{
 const ui=read("js/progress/annual-review.js");
 const source=ui.slice(ui.indexOf("const YEAR ="),ui.indexOf("const number =")).replace(/^export /gm,"");
 const store=new Map();let removed=0;
 const context=vm.createContext({localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value)},document:{querySelectorAll:()=>[{remove:()=>removed++}]}});
 vm.runInContext(source+"\nObject.assign(this,{isAnnualReviewDismissed,dismissAnnualReviewDashboard});",context);
 assert.equal(context.isAnnualReviewDismissed(),false);
 context.dismissAnnualReviewDashboard();assert.equal(removed,1);assert.equal(context.isAnnualReviewDismissed(),true);
 store.set("level_up_local_data_owner","second-user");assert.equal(context.isAnnualReviewDismissed(),false);
 context.dismissAnnualReviewDashboard();assert.equal(context.isAnnualReviewDismissed(),true);
 store.set("level_up_local_data_owner","third-user");assert.equal(context.isAnnualReviewDismissed(),false);
 assert.match(ui,/if \(!root \|\| isAnnualReviewDismissed\(\)/);
 assert.match(ui,/pages.length\)\{dismissAnnualReviewDashboard\(\);dialog.close\(\)/);
 assert.match(read("js/progress/monthly-report.js"),/data-annual-review-reopen/);
});
