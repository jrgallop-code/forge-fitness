import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createServer} from "node:http";
import {fileURLToPath} from "node:url";
import {resolve, extname} from "node:path";
import {firefox, chromium} from "playwright";
import {hotelTravelDescription,hotelTravelWorkouts} from "../js/workouts/hotel-travel-workouts.js";
import {presetPlans} from "../js/workouts/workout-plans.js";
import {getPlanArtwork} from "../js/workouts/workout-art-manifest.js";
import {getExerciseById} from "../js/workouts/exercise-library.js";
import {getExerciseImpacts,getWeeklyPlanVolume} from "../js/workouts/plan-muscle-volume.js";
import {DETAILED_BODY_TEST} from "../js/core/detailed-anatomy.js";
const recommendations=presetPlans.filter(p=>p.days?.length&&p.trainingContext!=="circuit").slice(0,8);
const referencePlans=[...hotelTravelWorkouts,...recommendations];
const definitions=Object.fromEntries([...new Set(referencePlans.flatMap(p=>p.days.flatMap(d=>d.exercises.map(e=>e.id))))].map(id=>[id,getExerciseById(id)]));
const impacts=Object.fromEntries(Object.keys(definitions).map(id=>[id,[...getExerciseImpacts({id})]]));
const artwork=Object.fromEntries(referencePlans.map(p=>[p.id,getPlanArtwork(p)]));
const root=fileURLToPath(new URL("../",import.meta.url));
const css=await Promise.all(["styles.css","appearance-themes.css","elevate-light-ui.css","elevate-dark-ui.css","workout-plan-details.css","workout-landing-live.css","workout-landing-live-polish.css","detailed-anatomy.css"].map(p=>readFile(resolve(root,"css",p),"utf8")));
const module=(await readFile(resolve(root,"js/workouts/hotel-travel-series.js"),"utf8")).replace(/^import .*;\s*$/gm,"").replace(/export function /g,"function ");
const seriesModule=(await readFile(resolve(root,"js/workouts/workout-series-browser.js"),"utf8")).replace(/^import .*;\s*$/gm,"").replace(/export function /g,"function ");
const strip=source=>source.replace(/^import .*;\s*$/gm,"").replace(/export function /g,"function ");
const sharedDetails=strip(await readFile(resolve(root,"js/workouts/workout-plan-details.js"),"utf8"));
const sharedMap=strip(await readFile(resolve(root,"js/workouts/workout-plan-target-map.js"),"utf8"));
const anatomy=strip(await readFile(resolve(root,"js/core/anatomy-profile.js"),"utf8"));
const fixtureData={recommendations,definitions,impacts,artwork};
const server=createServer(async(req,res)=>{
    if(req.url==="/"){res.setHeader("Content-Type","text/html");return res.end('<!doctype html><html><body><main class="workout-page workout-live-page" style="max-width:100%;padding:12px"><div class="workout-live-landing"><section id="explore"><div class="lu-explore-series-grid"><button class="lu-explore-series-card" id="reference"><img src="assets/program-covers/hotel-travel/series.webp" alt=""><span><strong>Strength Series</strong><small>9 programs</small></span></button></div></section></div></main></body></html>');}
    try{
        const path=resolve(root,"."+decodeURIComponent(req.url.split("?")[0]));
        if(!path.startsWith(root))throw Error();
        res.setHeader("Content-Type",extname(path)===".webp"?"image/webp":extname(path)===".svg"?"image/svg+xml":extname(path)===".js"?"text/javascript":"application/octet-stream");res.end(await readFile(path));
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
        // The shared plan module is evaluated in an isolated fixture below.
        // Supply its real anatomy and palette imports rather than dropping them.
        await page.evaluate(async theme=>{
            const {DETAILED_BODY_TEST,detailedBodyMarkup}=await import("/js/core/detailed-anatomy.js");
            localStorage.setItem("level_up_appearance_settings",JSON.stringify({theme}));
            const {getSetBandColor}=await import("/js/core/muscle-map-colors.js?v=set-spectrum-1");
            Object.assign(window,{DETAILED_BODY_TEST,detailedBodyMarkup,getSetBandColor:sets=>getSetBandColor(sets,theme)});
        },theme);
        await page.addScriptTag({content:`const hotelTravelWorkouts=${JSON.stringify(hotelTravelWorkouts)},hotelTravelDescription=${JSON.stringify(hotelTravelDescription)};const fixture=${JSON.stringify(fixtureData)};
const presetPlans=fixture.recommendations, getPresetPlan=id=>presetPlans.find(p=>p.id===id), getExerciseById=id=>fixture.definitions[id], getPlanArtwork=p=>fixture.artwork[p.id];
const getExerciseImpacts=e=>new Map(fixture.impacts[e.id||e.exerciseId]||[]),getSetCount=e=>Array.isArray(e.sets)?e.sets.length:Number(e.sets)||0;
const getWeeklyPlanVolume=${getWeeklyPlanVolume.toString()};
const formatSetCredits=v=>v+" sets", getNutritionProfile=()=>({sex:"male"});
const programTierBadge=()=>'<span class="program-tier-chip is-free">FREE</span>',programTier=()=>"free",programLocked=()=>false,allowProgramAction=()=>true,programAccessMessage=()=>"Available with Level Up Free";
const inferredProgramDetails=()=>({equipment:"Not specified",difficulty:"Not specified"}),programCoverMarkup=()=>"",ratedArtwork=(p,html)=>html,ratingSlot=()=>"",mountProgramReviews=()=>{},hydrateRatings=()=>{},renderRoutineSourcePreview=()=>"",createGeneratedExerciseGuide=()=>null,exerciseThumbnail=()=>"",isStaticHold=()=>false,holdTarget=v=>v,setBandStyle=()=>"",renderSetRangeLegend=()=>'<strong>Sets</strong>';
const openWorkoutLogger=(plan,index,options)=>{window.startedPlan=plan;window.startedOptions=options;document.querySelector(".workout-live-landing").hidden=false;};
`+anatomy+"\nconst enhancePlanDetails=(()=>{"+sharedMap+"\nreturn enhancePlanDetails;})();\nconst openStandaloneWorkoutDetails=(()=>{"+sharedDetails+"\nreturn openStandaloneWorkoutDetails;})();\n"+module+"\n"+seriesModule+'\nconst explore=document.querySelector("#explore"), landing=explore.closest(".workout-live-landing");explore.querySelector(".lu-explore-series-grid").insertAdjacentHTML("beforeend",renderHotelSeriesCard());explore.insertAdjacentHTML("beforeend",renderHotelStandaloneShelf());const openSeries=initialSeries=>openSeriesBrowser({landing,plans:[],getArtwork:()=>({src:""}),renderRow:()=>"",openPlan:()=>{},hydrate:()=>{},escape:String,programTier:()=>"free",initialSeries});explore.querySelectorAll("[data-explore-series]").forEach(b=>b.onclick=()=>openSeries(b.dataset.exploreSeries));explore.querySelectorAll("[data-hotel-workout-shortcut]").forEach(b=>b.onclick=()=>openHotelTravelCollection(landing,{initialWorkoutId:b.dataset.hotelWorkoutShortcut,returnFocus:b}));'});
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
        const detail=page.locator("#workout-plan-detail-screen");
        // Test the actual shared program renderer and target-map enhancer for every workout.
        for(let i=0;i<hotelTravelWorkouts.length;i++){
            const w=hotelTravelWorkouts[i];
            await page.locator(".workout-live-row-action").nth(i).click();
            assert.equal(await detail.locator(".plan-detail-header h2").textContent(),w.name);
            assert.equal(await detail.locator(".plan-info-grid>div").count(),8);
            assert.match(await detail.locator(".plan-info-grid").textContent(),/Standalone/);
            assert.ok((await detail.locator(".plan-info-grid").textContent()).includes(w.equipmentLabel));
            assert.equal(await detail.locator(".plan-illustrated-header img").getAttribute("src"),artwork[w.id].src);
            assert.match(await detail.locator(".plan-about summary").textContent(),/About this workout/);
            assert.equal(await detail.locator(".plan-about").getAttribute("open"),null);
            assert.equal(await detail.locator(".plan-vertical-figures svg").count(),2);
            if(DETAILED_BODY_TEST){
                assert.equal(await detail.locator(".plan-vertical-figures .levelup-detailed-anatomy").count(),2);
                const visible=await detail.locator(".plan-vertical-figures svg image").evaluateAll(async nodes=>{
                    const active=nodes.filter(n=>getComputedStyle(n).display!=="none");
                    await Promise.all(active.map(async n=>{const img=new Image();img.src=n.getAttribute("href");await img.decode();assertImage(img);function assertImage(i){if(i.naturalWidth!==1365||i.naturalHeight!==2048)throw Error("Incorrect anatomy image dimensions");}}));
                    return active.map(n=>n.getAttribute("href"));
                });
                assert.equal(visible.length,2);
                assert.ok(visible.every(path=>path.endsWith(theme==="elevate-light"?"-light.webp":"-dark.webp")));
            }
            assert.ok(await detail.locator("[data-plan-target-muscle][data-planned-sets]:not([data-planned-sets='0'])").count()>0);
            assert.match(await detail.locator(".plan-muscle-breakdown-heading").textContent(),/Sets per Muscle Group/);
            assert.equal(await detail.locator(".plan-detail-exercise-row").count(),w.days[0].exercises.length);
            assert.equal(await detail.locator("#modify-workout-plan").count(),0);
            assert.equal(await detail.locator("#save-workout-plan-to-routines").count(),0);
            await detail.locator("[data-similar-programs]").scrollIntoViewIfNeeded();
            await detail.locator("[data-similar-plan]").first().waitFor();
            if(i===0){
                await detail.locator("[data-similar-plan]").first().click();
                assert.notEqual(await detail.locator(".plan-detail-header h2").textContent(),w.name);
                await detail.locator(".plan-detail-back").click();
                assert.equal(await detail.locator(".plan-detail-header h2").textContent(),w.name);
            }
            await detail.locator(".plan-detail-back").click();
            assert.equal(await page.locator(".workout-live-plan-row").count(),9);
        }
        // Collection returns to the regular series directory, where it can be reopened.
        await page.locator("[data-hotel-back]").click();
        const seriesCard=page.locator("[data-series-id=hotel-travel]");
        assert.match(await seriesCard.textContent(),/9 workouts/);
        await seriesCard.click();
        await page.locator(".workout-live-row-action").last().click();
        await detail.locator("#start-workout-plan").click();
        assert.equal(await page.evaluate(()=>window.startedPlan?.isOneOff),true);
        assert.equal(await page.evaluate(()=>window.startedPlan.days.length),1);
        assert.equal(await page.evaluate(()=>window.startedOptions.startImmediately),true);
        assert.equal(await page.locator("[data-hotel-travel-collection]").count(),0);
        await page.locator("[data-hotel-workout-shortcut]").first().click();
        assert.equal(await detail.locator(".plan-detail-header h2").textContent(),"Hotel Upper Body");
        await detail.locator("#start-workout-plan").click();
        assert.equal(await page.evaluate(()=>window.startedOptions.startImmediately),true);
        console.log(theme+" "+width+"px: matching series dimensions, themed workout rows, nine shared detail screens, recommendations, back and one-off start pass.");
        await page.close();
    }
} finally {await browser.close();await new Promise(r=>server.close(r));}

