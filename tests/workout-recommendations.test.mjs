import test from 'node:test';import assert from 'node:assert/strict';
import {createRecommendationEngine,audience} from '../js/workouts/workout-recommendations.js';
const e=createRecommendationEngine({exerciseFor:id=>({equipment:id==="machine"?"Machine":"Dumbbells",muscleGroup:id==="glute"?"Glutes":"Chest"})});
const plan=(id,extra={})=>({id,name:id,level:"Intermediate",trainingType:"Hypertrophy",daysPerWeek:4,estimatedMinutes:"45",days:[{exercises:[{id:"glute",sets:10}]}],...extra});
const base={sex:"female",days:4,duration:45,primaryGoal:"build_muscle",experience:"intermediate",priorities:["Glutes"],equipment:["Dumbbells"]};
test("female and unknown profiles never get dad programs even when alternatives are exhausted",()=>{const dad=plan("parenthood-dad-strength"),mom=plan("parenthood-strong-mama"),neutral=plan("neutral");assert.deepEqual(e.rank([dad,mom,neutral],{...base,parentInterest:true}).map(p=>p.id).sort(),["neutral","parenthood-strong-mama"]);assert.deepEqual(e.rank([dad,mom],{...base,sex:"",parentInterest:true}),[]);assert.equal(audience(plan("busy-dad")),"male");});
test("parent programs require explicit interest; male profile excludes women-specific titles",()=>{assert.deepEqual(e.rank([plan("busy-dad"),plan("neutral")],{...base,sex:"male"}).map(p=>p.id),["neutral"]);assert.deepEqual(e.rank([plan("women-strength"),plan("busy-dad")],{...base,sex:"male",parentInterest:true}).map(p=>p.id),["busy-dad"]);});
test("equipment and excluded exercises are strict; priority and time change order",()=>{const bad=plan("bad",{days:[{exercises:[{id:"machine",sets:10}]}]}),chest=plan("chest",{days:[{exercises:[{id:"chest",sets:10}]}]}),glute=plan("glute");assert.equal(e.rank([bad,chest,glute],base)[0].id,"glute");assert.ok(!e.rank([bad,chest,glute],base).includes(bad));assert.deepEqual(e.rank([glute],{...base,excludedIds:["glute"]}),[]);assert.ok(e.score(glute,base)<=100);});
test("free access and series variety are respected",()=>{const plans=[plan("a",{accessTier:"pro",collection:"same"}),plan("b",{accessTier:"pro",collection:"same"}),plan("c",{accessTier:"free",collection:"different"})];assert.equal(e.rank(plans,{...base,freeUser:true})[0].id,"c");assert.equal(e.rank(plans,base,2)[1].id,"c");});


test("ranked discovery cards put the rank beside artwork, never within it", async () => {
    const {readFile}=await import("node:fs/promises");
    const {runInNewContext}=await import("node:vm");
    const js=await readFile(new URL("../js/workouts/workout-landing-live.js",import.meta.url),"utf8");
    const css=await readFile(new URL("../css/workout-landing-live.css",import.meta.url),"utf8");
    const body=js.slice(js.indexOf("function renderExploreShelves("),js.indexOf("function renderRecommendedCard("));
    const picks=Array.from({length:5},(_,i)=>plan("pick-"+(i+1)));
    const html=runInNewContext(body+"\nrenderExploreShelves(picks)",{
        picks,allCataloguePlans:picks,escapeHtml:String,getPlanArtwork:()=>({src:"cover.webp"}),
        programTierBadge:()=>'<span class="program-tier-chip">Pro</span>',
        renderRecommendedCard:()=>"",renderNoMatches:()=>"",seriesForPlan:()=>"",matchesEquipment:()=>false,
        isBodyweightPlan:()=>false,exerciseMap:new Map(),renderHotelSeriesCard:()=>"",renderHotelStandaloneShelf:()=>""
    });
    assert.equal([...html.matchAll(/class="lu-explore-rank" aria-hidden="true">(\d)<\/span><div class="lu-explore-art">/g)].map(m=>m[1]).join(""),"12345");
    assert.equal((html.match(/class="lu-explore-card lu-explore-ranked-card"/g)||[]).length,5);
    assert.match(html,/aria-label="Rank 1: pick-1"/);
    assert.match(html,/class="lu-explore-rail lu-explore-ranked-rail"/);
    assert.match(html,/class="lu-explore-art"><img[^>]+><span class="program-tier-chip">Pro<\/span>/);
    assert.match(css,/\.lu-explore-ranked-card\{display:grid;grid-template-columns:/);
    assert.match(css,/\.lu-explore-ranked-card \.lu-explore-rank\{grid-column:1;grid-row:1/);
    assert.match(css,/\.lu-explore-ranked-card \.lu-explore-art\{grid-column:2;grid-row:1/);
});
