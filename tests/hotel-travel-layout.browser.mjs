import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createServer} from "node:http";
import {fileURLToPath} from "node:url";
import {resolve, extname} from "node:path";
import {firefox, chromium} from "playwright";
import {hotelTravelDescription,hotelTravelWorkouts} from "../js/workouts/hotel-travel-workouts.js";
const root=fileURLToPath(new URL("../",import.meta.url));
const css=await Promise.all(["styles.css","appearance-themes.css","elevate-light-ui.css","elevate-dark-ui.css","workout-plan-details.css","workout-landing-live.css","workout-landing-live-polish.css"].map(p=>readFile(resolve(root,"css",p),"utf8")));
const module=(await readFile(resolve(root,"js/workouts/hotel-travel-series.js"),"utf8")).replace(/^import .*;\s*$/gm,"").replace(/export function /g,"function ");
const seriesModule=(await readFile(resolve(root,"js/workouts/workout-series-browser.js"),"utf8")).replace(/^import .*;\s*$/gm,"").replace(/export function /g,"function ");
const server=createServer(async(req,res)=>{
    if(req.url==="/"){res.setHeader("Content-Type","text/html");return res.end('<!doctype html><html><body><main class="workout-live-page" style="max-width:100%;padding:12px"><div class="workout-live-landing"><section id="explore"><div class="lu-explore-series-grid"><button class="lu-explore-series-card" id="reference"><img src="assets/program-covers/hotel-travel/series.webp" alt=""><span><strong>Strength Series</strong><small>9 programs</small></span></button></div></section></div></main></body></html>');}
    try{
        const path=resolve(root,"."+decodeURIComponent(req.url.split("?")[0]));
        if(!path.startsWith(root))throw Error();
        res.setHeader("Content-Type",extname(path)===".webp"?"image/webp":"application/octet-stream");res.end(await readFile(path));
    }catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const browser=process.env.CHROMIUM_PATH?await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}):await firefox.launch({headless:true});
try{
    for(const theme of ["elevate-light","elevate-dark"])for(const width of [320,375,393,430]){
        const page=await browser.newPage({viewport:{width,height:844}});
        await page.goto("http://127.0.0.1:"+server.address().port);
        await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.dataset.themeMode=theme==="elevate-light"?"light":"dark"},theme);
        for(const content of css)await page.addStyleTag({content});
        await page.addScriptTag({content:`const hotelTravelWorkouts=${JSON.stringify(hotelTravelWorkouts)},hotelTravelDescription=${JSON.stringify(hotelTravelDescription)};const programTierBadge=()=>'<span class="program-tier-chip is-free">FREE</span>';const getExerciseById=id=>({name:id});const exerciseThumbnail=()=>'';const openWorkoutLogger=(plan,index,options)=>{window.startedPlan=plan;window.startedOptions=options};\n`+module+"\n"+seriesModule+'\nconst explore=document.querySelector("#explore"), landing=explore.closest(".workout-live-landing");explore.querySelector(".lu-explore-series-grid").insertAdjacentHTML("beforeend",renderHotelSeriesCard());explore.insertAdjacentHTML("beforeend",renderHotelStandaloneShelf());const openSeries=initialSeries=>openSeriesBrowser({landing,plans:[],getArtwork:()=>({src:""}),renderRow:()=>"",openPlan:()=>{},hydrate:()=>{},escape:String,programTier:()=>"free",initialSeries});explore.querySelectorAll("[data-explore-series]").forEach(b=>b.onclick=()=>openSeries(b.dataset.exploreSeries));explore.querySelectorAll("[data-hotel-workout-shortcut]").forEach(b=>b.onclick=()=>openHotelTravelCollection(landing,{initialWorkoutId:b.dataset.hotelWorkoutShortcut,returnFocus:b}));'});
        await page.locator("button.lu-explore-series-card[data-explore-series=\"Hotel Travel Series\"] img").evaluate(img=>img.decode());
        const tile=await page.evaluate(()=>{
            const box=s=>document.querySelector(s).getBoundingClientRect();
            const a=box("#reference img"),b=box("button.lu-explore-series-card[data-explore-series=\"Hotel Travel Series\"] img");
            return {same:Math.abs(a.width-b.width)<1&&Math.abs(a.height-b.height)<1,ratio:b.width/b.height,fit:getComputedStyle(document.querySelector("button.lu-explore-series-card[data-explore-series=\"Hotel Travel Series\"] img")).objectFit};
        });
        assert.ok(tile.same&&Math.abs(tile.ratio-16/9)<.03&&tile.fit==="cover",theme+" "+width+" "+JSON.stringify(tile));
        assert.equal(await page.locator("[data-hotel-travel-shelf] [data-hotel-workout-shortcut]").count(),9);
        await page.locator("button.lu-explore-series-card[data-explore-series=\"Hotel Travel Series\"]").click();
        assert.equal(await page.locator("[data-hotel-travel-collection] .workout-live-plan-row").count(),9);
        await page.locator("[data-hotel-travel-collection] .workout-live-row-main img").first().evaluate(img=>img.decode());
        const rows=await page.evaluate(()=>{
            const rows=[...document.querySelectorAll("[data-hotel-travel-collection] .workout-live-plan-row")];
            return rows.every(row=>{
                const img=row.querySelector("img"),r=row.getBoundingClientRect(),i=img.getBoundingClientRect();
                return r.right<=innerWidth&&r.left>=0&&i.width>0&&i.height>0&&getComputedStyle(img).objectFit==="cover";
            });
        });
        assert.ok(rows,theme+" "+width+" workout row overflow");
        await page.locator(".workout-live-row-action").first().click();
        assert.equal(await page.locator("[data-hotel-travel-collection] h1").textContent(),"Hotel Upper Body");
        await page.locator("[data-hotel-back]").click();
        assert.equal(await page.locator(".workout-live-plan-row").count(),9);
        // Collection returns to the regular series directory, where it can be reopened.
        await page.locator("[data-hotel-back]").click();
        const seriesCard=page.locator("[data-series-id=hotel-travel]");
        assert.match(await seriesCard.textContent(),/9 workouts/);
        await seriesCard.click();
        await page.locator(".workout-live-row-action").last().click();
        await page.locator("[data-hotel-start]").click();
        assert.equal(await page.evaluate(()=>window.startedPlan?.isOneOff),true);
        assert.equal(await page.evaluate(()=>window.startedPlan.days.length),1);
        assert.equal(await page.evaluate(()=>window.startedOptions.startImmediately),true);
        assert.equal(await page.locator("[data-hotel-travel-collection]").count(),0);
        await page.locator("[data-hotel-workout-shortcut]").first().click();
        assert.equal(await page.locator("[data-hotel-travel-collection] h1").textContent(),"Hotel Upper Body");
        await page.locator("[data-hotel-start]").click();
        assert.equal(await page.evaluate(()=>window.startedOptions.startImmediately),true);
        console.log(theme+" "+width+"px: matching series dimensions, themed workout rows, back and one-off start pass.");
        await page.close();
    }
} finally {await browser.close();await new Promise(r=>server.close(r));}
