import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { firefox } from "playwright";

const read = path => readFile(new URL("../"+path,import.meta.url),"utf8");
const js = await read("js/workouts/workout-landing-live.js");
const css = await read("css/workout-landing-live.css");
const themeCss = await read("css/appearance-themes.css");
const styleCss = await read("css/styles.css");
const picks = Array.from({length:5},(_,i)=>({id:"pick-"+(i+1),name:["Chest Priority","Strength Builder","Busy Parent","Hybrid Athlete","Upper Body"][i],daysPerWeek:4,estimatedMinutes:"35"}));
const artwork = "data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="#173e59"/></svg>');
const html = runInNewContext(js.slice(js.indexOf("function renderExploreShelves("),js.indexOf("function renderRecommendedCard("))+"\nrenderExploreShelves(picks)", {
    picks,allCataloguePlans:picks,escapeHtml:String,getPlanArtwork:()=>({src:artwork}),
    programTierBadge:()=>'<span class="program-tier-chip">Pro</span>',
    renderRecommendedCard:()=>"",renderNoMatches:()=>"",seriesForPlan:()=>"",matchesEquipment:()=>false,
    isBodyweightPlan:()=>false,exerciseMap:new Map(),renderHotelSeriesCard:()=>"",renderHotelStandaloneShelf:()=>""
});
const browser=await firefox.launch({headless:true});
try {
    for(const theme of ["elevate-light","elevate-dark"]) for(const width of [320,375,393,430]){
        const page=await browser.newPage({viewport:{width,height:844}});
        await page.setContent('<html data-theme="'+theme+'" data-theme-mode="'+(theme==="elevate-light"?"light":"dark")+'"><body><main style="padding:12px;width:100%;min-width:0" class="workout-live-landing"><section class="workout-live-recommended lu-explore-discovery">'+html+'</section></main></body></html>');
        for(const content of [styleCss,themeCss,css]) await page.addStyleTag({content});
        const metrics=await page.evaluate(()=>{
            const rail=document.querySelector(".lu-explore-ranked-rail");
            const cards=[...rail.children];
            const rect=e=>e.getBoundingClientRect();
            const ranks=cards.map(c=>c.querySelector(".lu-explore-rank"));
            return {count:cards.length, scrolls:rail.scrollWidth>rail.clientWidth,
                firstRankVisible:rect(ranks[0]).left>=rect(rail).left-1,
                ranksOutside:cards.every((c,i)=>rect(ranks[i]).right<=rect(c.querySelector(".lu-explore-art")).left+0.5),
                aligned:cards.every(c=>Math.abs(rect(c.querySelector("strong")).left-rect(c.querySelector(".lu-explore-art")).left)<1),
                correctRank:ranks.map(e=>e.textContent).join("")==="12345"};
        });
        assert.equal(metrics.count,5);
        assert.ok(metrics.scrolls&&metrics.firstRankVisible&&metrics.ranksOutside&&metrics.aligned&&metrics.correctRank,theme+" "+width+"px: "+JSON.stringify(metrics));
        console.log(theme+" "+width+"px: all five ranks outside artwork, titles aligned, rail scrollable.");
        await page.close();
    }
} finally { await browser.close(); }
