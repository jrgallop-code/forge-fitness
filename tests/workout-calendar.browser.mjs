import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {createRequire} from "node:module";
const {firefox,webkit}=createRequire(import.meta.url)("playwright");
const root=resolve(new URL("..",import.meta.url).pathname);
const fixture=`<!doctype html><html data-theme="elevate-dark"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>html{--bg:#0d0d10;--text:#fff;--heading:#fff;--muted:#aaa;--line:#383841;--accent:#3485ed;--accent-text:#80b5ff;--accent-soft:#1c2e45;--card:#1c1c22;color-scheme:dark}html[data-theme=elevate-light]{--bg:#fff;--text:#16191e;--heading:#16191e;--muted:#596275;--line:#d8dce3;--accent:#246ac5;--accent-text:#1759a5;--accent-soft:#e4effd;--card:#f4f6fa;color-scheme:light}body{margin:0;font-family:Arial,sans-serif}</style><link rel="stylesheet" href="/css/workout-calendar.css?v=6"></head><body><div id="content" class="workout-live-page"><button id="open">Calendar</button><section id="strip"></section></div><script type="module">
import {openWorkoutCalendar} from "/js/workouts/workout-calendar.js?v=5";
import {dateKey,shiftDate} from "/js/workouts/workout-calendar-model.js?v=5";
import {mountWorkoutDateCarousel} from "/js/workouts/workout-date-carousel.js?v=3";
const plans=[{id:"program-a",name:"Upper Body",days:[{name:"Push Day",exercises:[{id:"barbell-bench-press",sets:3}]}]},{id:"program-b",name:"Leg Day Plan",days:[{name:"Leg Day",exercises:[{id:"barbell-squat",sets:3}]}]},{id:"program-c",name:"Push / Pull / Legs",days:[{name:"Push",exercises:[]},{name:"Pull",exercises:[]},{name:"Legs",exercises:[]}]}];
window.testDate=shiftDate(dateKey(),1);window.calendarState=null;
const api={read:()=>({plans,schedule:window.calendarState,sessions:[]}),save:next=>{window.calendarState=next;strip.refresh();},start:()=>{},history:()=>{}};
document.getElementById("open").addEventListener("click",()=>openWorkoutCalendar(api));
const strip=mountWorkoutDateCarousel(document.getElementById("strip"),{read:api.read,open:date=>openWorkoutCalendar(api,date,false,true)});
window.fixtureReady=true;
</script></body></html>`;
const http=createServer(async(req,res)=>{
    try{
        const pathname=new URL(req.url,"http://localhost").pathname;
        if(pathname==="/fixture"){res.setHeader("content-type","text/html");res.end(fixture);return;}
        const path=resolve(root,"."+pathname);
        if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
        const types={".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".webp":"image/webp"};
        res.setHeader("content-type",types[extname(path)]||"application/octet-stream");res.end(await readFile(path));
    }catch{res.writeHead(404).end();}
});
await new Promise(r=>http.listen(0,"127.0.0.1",r));
const url=`http://127.0.0.1:${http.address().port}/fixture`;
try{
    for(const engine of [firefox,webkit]){
        const browser=await engine.launch({headless:true});
        try{
            for(const theme of ["elevate-dark","elevate-light"]){
                const page=await browser.newPage({viewport:{width:390,height:844}});
                const errors=[];page.on("pageerror",e=>errors.push(e.message));
                await page.goto(url);await page.waitForFunction(()=>window.fixtureReady);
                await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
                const viewport=page.locator("[data-routine-calendar-viewport]");
                await page.waitForFunction(()=>document.querySelector("[data-routine-calendar-viewport]").scrollLeft>0);
                const before=await viewport.evaluate(el=>el.scrollLeft);
                await viewport.evaluate(el=>{el.scrollLeft+=el.clientWidth;});
                await page.waitForFunction(before=>document.querySelector("[data-routine-calendar-viewport]").scrollLeft>before+100,before);
                await page.locator("[data-routine-calendar-today]").click();
                await page.waitForFunction(before=>Math.abs(document.querySelector("[data-routine-calendar-viewport]").scrollLeft-before)<2,before);
                await page.locator("#open").click();
                await page.locator("#lu-workout-calendar .lu-cal-month-section").first().waitFor();
                assert.equal(await page.locator(".lu-cal-month-section").count(),6);
                const date=await page.evaluate(()=>window.testDate);
                await page.locator(`[data-cal-action="select-date"][data-cal-date="${date}"]`).click();
                await page.locator('[data-cal-action="program-menu"]').click();
                await page.locator('[data-cal-action="program"][data-program="program-b"]').click();
                await page.locator('[data-cal-action="pick-workout"][data-program="program-b"]').click();
                assert.equal(await page.locator("#lu-workout-calendar select").count(),0);
                await page.locator('[data-cal-action="time-on"]').click();
                await page.locator('[data-cal-time]').fill("18:30");
                await page.locator('[data-cal-action="repeat-weekly"]').click();
                await page.locator('[data-cal-action="save"]').click();
                await page.waitForFunction(()=>Boolean(window.calendarState));
                const result=await page.evaluate(()=>Object.values(window.calendarState.exceptions));
                assert.equal(result.length,6);
                assert.ok(result.every(item=>item.planId==="program-b"&&item.time==="18:30"&&item.seriesWeeks===6));
                assert.equal(await page.locator(".lu-cal-month-marker.is-scheduled").count(),6);
                const overflow=await page.locator(".lu-cal-content").evaluate(el=>el.scrollWidth-el.clientWidth);
                assert.ok(overflow<=1,`${theme} calendar horizontal overflow ${overflow}`);
                await page.locator('[data-cal-action="week"]').click();
                await page.locator(`[data-cal-action="edit"][data-cal-date="${date}"]`).click();
                await page.locator('[data-cal-action="scope-future"]').click();
                await page.locator('[data-cal-action="remove"]').click();
                await page.locator('[data-cal-action="remove-confirm"]').click();
                assert.equal(await page.evaluate(()=>Object.values(window.calendarState.exceptions).filter(x=>x.status==="assigned").length),0);
                await page.locator('[data-cal-action="close"]').click();
                await page.locator(`[data-routine-calendar-date="${date}"]`).click();
                await page.getByRole("dialog",{name:"Workout date"}).waitFor();
                await page.locator('[data-cal-action="choose"]').click();
                await page.locator('[data-cal-action="pick-workout"][data-program="program-a"]').click();
                await page.locator('[data-cal-action="repeat-weekly"]').click();
                await page.locator('[data-cal-action="save"]').click();
                await page.locator('[data-cal-action="clear-all"]').click();
                await page.locator('[data-cal-action="sheet-close"]').last().click();
                assert.equal(await page.evaluate(()=>Object.values(window.calendarState.exceptions).filter(x=>x.status==="assigned").length),6);
                await page.locator('[data-cal-action="clear-all"]').click();
                await page.locator('[data-cal-action="clear-confirm"]').click();
                assert.equal(await page.evaluate(()=>Object.values(window.calendarState.exceptions).filter(x=>x.status==="assigned").length),0);
                await page.locator('[data-cal-action="close"]').click();
                assert.equal(await page.locator(`[data-routine-calendar-date="${date}"]`).getAttribute("data-planned"),"none");
                assert.equal(await page.locator(".lu-routine-date-number").first().evaluate(el=>getComputedStyle(el).borderRadius),"50%");
                await page.locator("#open").click();
                await page.locator('[data-cal-action="bulk-open"]').click();
                await page.locator('[data-cal-action="bulk-program-menu"]').click();
                await page.locator('[data-cal-action="bulk-program"][data-program="program-c"]').click();
                assert.equal(await page.locator("#lu-workout-calendar select").count(),0);
                await page.locator('[data-cal-action="bulk-weekday"][data-weekday="3"]').click();
                assert.ok(await page.locator('[data-cal-action="bulk-preview"]').isDisabled());
                await page.locator('[data-cal-action="bulk-weekday"][data-weekday="2"]').click();
                await page.locator('[data-cal-action="bulk-workout-menu"][data-weekday="1"]').click();
                const replacement=page.locator('[data-cal-action="bulk-assign-workout"][data-weekday="1"][data-day-index="1"]');
                assert.match(await replacement.textContent(),/Swap with Tuesday/);
                await replacement.click();
                assert.match(await page.locator('[data-cal-action="bulk-workout-menu"][data-weekday="1"]').getAttribute("aria-label"),/Monday: Pull/);
                assert.match(await page.locator('[data-cal-action="bulk-workout-menu"][data-weekday="2"]').getAttribute("aria-label"),/Tuesday: Push/);
                assert.equal(await page.locator("#lu-workout-calendar select").count(),0);
                await page.locator('[data-cal-action="bulk-minus"]').click();
                await page.locator('[data-cal-action="bulk-preview"]').click();
                assert.ok((await page.locator('[data-cal-action="bulk-confirm"]').textContent()).includes("15 workouts"));
                await page.locator('[data-cal-action="bulk-confirm"]').click();
                assert.equal(await page.evaluate(()=>Object.values(window.calendarState.exceptions).filter(x=>x.status==="assigned"&&x.planId==="program-c").length),15);
                const mapping=await page.evaluate(()=>Object.entries(window.calendarState.exceptions).filter(([,v])=>v.status==="assigned"&&v.planId==="program-c").map(([date,v])=>[new Date(date+"T12:00:00").getDay(),v.dayIndex]));
                assert.ok(mapping.every(([weekday,index])=>index==={1:1,2:0,5:2}[weekday]));
                assert.deepEqual(errors,[]);
                await page.close();
            }
        }finally{await browser.close();}
    }
}finally{await new Promise(r=>http.close(r));}
