import { buildAnnualReview, hasAnnualReviewActivity } from "./monthly-report.js?v=monthly-report-anatomy-7";
import { detailedBodyMarkup } from "../core/detailed-anatomy.js?v=body-test-2";
import { getAnatomyConfig } from "../core/anatomy-profile.js?v=female-recovery-parity-1";
import { displayMass, formatMass, massUnit, UNIT_KINDS } from "../core/unit-system.js?v=granular-units-1";

const YEAR = 2026;
// Local presentation preference, scoped to the data owner; the recap itself remains available.
const DISMISS_KEY = "level_up_annual_review_dismissed_" + YEAR;
const dismissedInMemory = new Set();
function annualDismissKey(){
    let owner="guest";
    try{owner=localStorage.getItem("level_up_local_data_owner")||owner;}catch{}
    return DISMISS_KEY+":"+owner;
}
export function isAnnualReviewDismissed(){
    const key=annualDismissKey();
    if(dismissedInMemory.has(key))return true;
    try{return localStorage.getItem(key)==="1";}catch{return false;}
}
export function dismissAnnualReviewDashboard(){
    const key=annualDismissKey();
    dismissedInMemory.add(key);
    try{localStorage.setItem(key,"1");}catch{}
    document.querySelectorAll("[data-annual-review-banner]").forEach(banner=>banner.remove());
}

const number = n => Math.round(n).toLocaleString();
const escape = s => String(s ?? "").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const unit = () => massUnit(UNIT_KINDS.LIFTING_WEIGHT);
const mass = n => formatMass(n,0,UNIT_KINDS.LIFTING_WEIGHT);
const duration = n => {const m=Math.round(n);return `${Math.floor(m/60)}h ${m%60}m`;};
const count = (n,suffix="",scale=1) => `<span class="annual-counter" data-count="${Number.isFinite(n)?n:0}" data-scale="${scale}" aria-label="${escape(number(n/scale)+suffix)}">${number(n/scale)}</span>${suffix?'<small>'+escape(suffix)+'</small>':''}`;
const stat = (n,label,suffix="")=>`<strong class="annual-hero-number">${count(n,suffix)}</strong><span class="annual-stat-label">${escape(label)}</span>`;
const sub = (value,label)=>`<div class="annual-sub-stat"><strong>${escape(value)}</strong><span>${escape(label)}</span></div>`;
const brand = '<img src="assets/home-icons/elevate-gradient.png" alt="" width="28" height="28"><span>LEVEL UP</span>';
// A real month-by-month chart, in the user's lifting unit, rather than decorative plates.
function monthlyVolumeChart(r) {
    const values = r.monthlyVolume;
    const peak = Math.max(0,...values);
    const peakIndex = peak > 0 ? values.indexOf(peak) : -1;
    const monthNames = Array.from({length:12},(_,i)=>new Date(Date.UTC(r.year,i,1)).toLocaleString(undefined,{month:"short",timeZone:"UTC"}));
    return `<figure class="annual-volume-chart" aria-label="Logged lifting volume by month">
        <figcaption><span class="annual-chart-heading">Volume by month</span><span class="annual-chart-unit">${escape(unit())}</span></figcaption>
        <div class="annual-volume-plot"><div class="annual-volume-grid" aria-hidden="true"><i></i><i></i><i></i></div>
        ${values.map((value,i)=>`<div class="annual-volume-column ${i===peakIndex?"peak":""}" style="--i:${i}" aria-label="${escape(monthNames[i])}: ${escape(mass(value))}">
            <span class="annual-volume-track"><i class="annual-volume-bar ${value===0?"zero":""}" style="--h:${peak?value/peak*100:0}%"></i></span><span class="annual-volume-month">${escape(monthNames[i])}</span></div>`).join("")}</div>
        <div class="annual-volume-peak">${peakIndex>=0?`<span class="annual-chart-dot"></span><span>Highest volume · ${escape(monthNames[peakIndex])}</span><strong>${escape(mass(peak))}</strong>`:"No weighted lifting volume logged."}</div>
    </figure>`;
}
const caption = (s)=>`<p class="annual-caption">${escape(s)}</p>`;

export function initializeAnnualReviewCard(root) {
    if (!root) return;
    const existing = root.querySelector("[data-annual-review-banner]");
    if (isAnnualReviewDismissed() || !hasAnnualReviewActivity(YEAR)) {
        existing?.remove();
        return;
    }
    if (existing) return;
    const banner=document.createElement("div");
    banner.className="annual-review-banner";banner.dataset.annualReviewBanner="";
    const card=document.createElement("button");
    card.type="button";card.className="annual-review-card";card.dataset.annualReviewCard="";
    card.innerHTML=`<span class="annual-cover-grid" aria-hidden="true"></span><span class="annual-cover-orbit" aria-hidden="true"><i></i><i></i><i></i></span><span class="annual-cover-copy"><span class="annual-brand">YOUR YEAR IN REVIEW</span><strong>2026<span>.</span></strong><span class="annual-cover-title">The work adds up.</span><span class="annual-cover-link">Relive your year <span aria-hidden="true">↗</span></span></span>`;
    const dismiss=document.createElement("button");
    dismiss.type="button";dismiss.className="annual-review-dismiss";dismiss.dataset.annualReviewDismiss="";
    dismiss.setAttribute("aria-label","Dismiss 2026 recap from dashboard");
    dismiss.textContent="Dismiss ×";
    dismiss.addEventListener("click",dismissAnnualReviewDashboard);
    banner.append(card,dismiss);
    const first=root.firstElementChild;
    if(first)first.after(banner);else root.prepend(banner);
    card.addEventListener("click",()=>openAnnualReview(card));
}

function calendar(r,compact=false) {
    const active=new Set(r.activeDates),records=new Set(r.prDates);
    const months=Array.from({length:12},(_,m)=>{
        const days=new Date(Date.UTC(r.year,m+1,0)).getUTCDate();
        const offset=(new Date(Date.UTC(r.year,m,1)).getUTCDay()+6)%7;
        const cells=Array.from({length:offset},()=>'<i class="annual-day blank"></i>');
        for(let d=1;d<=days;d++){
            const date=`${r.year}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
            cells.push(`<i class="annual-day ${records.has(date)?"pr":active.has(date)?"active":""}" style="--d:${Math.min(1.5,m*.09+d*.013)}s" title="${date}"></i>`);
        }
        return `<div class="annual-month"><b>${new Date(Date.UTC(r.year,m,1)).toLocaleString(undefined,{month:"short",timeZone:"UTC"})}</b><div>${cells.join("")}</div></div>`;
    }).join("");
    return `<div class="annual-calendar${compact?" compact":""}" aria-label="${r.activeDays} active days in ${r.year}">${months}</div><div class="annual-legend"><span><i></i> Workout day</span><span><i class="pr"></i> PR day</span></div>`;
}
function streakGrid(r) {
    const weekSet=new Set(r.trainingWeeks), start=new Date(Date.UTC(r.year,0,1));
    start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7);
    const cells=[];
    for(let date=new Date(start),i=0;date.getUTCFullYear()<=r.year;i++,date.setUTCDate(date.getUTCDate()+7)){
        const key=date.toISOString().slice(0,10),hot=r.streakStart&&key>=r.streakStart&&key<=r.streakEnd;
        cells.push(`<i class="${hot?"streak":weekSet.has(key)?"active":""}" style="--i:${i}" title="Week of ${key}"></i>`);
    }
    return `<div class="annual-weeks" aria-label="${r.trainingWeeks.length} training weeks; best streak ${r.weeklyStreak} weeks">${cells.join("")}</div>`;
}
function loadBars(r) {
    const max=Math.max(1,...r.topLifts.map(x=>x.weight));
    return '<div class="annual-load-bars">'+r.topLifts.map((item,i)=>`<div class="annual-load-row" style="--i:${i}"><div><b>${escape(item.name)}</b><strong>${escape(mass(item.weight))} × ${number(item.reps)}</strong></div><span><i style="--w:${item.weight/max*100}%"></i></span></div>`).join("")+'</div>';
}
function programMix(r) {
    const rows=r.programs.slice(0,4),counted=rows.reduce((sum,x)=>sum+x.sessions,0),rest=r.workouts-counted;
    if(rest>0)rows.push({name:"Other workouts",sessions:rest});
    return '<div class="annual-mix">'+rows.map((x,i)=>`<div class="annual-mix-row" style="--i:${i}"><div><b>${escape(x.name)}</b><strong>${number(x.sessions)}</strong></div><span><i style="--w:${x.sessions/r.workouts*100}%"></i></span></div>`).join("")+'</div>';
}
function muscleVisual(r) {
    const max=r.muscles[0].sets;
    const figs=["front","back"].map(side=>detailedBodyMarkup(getAnatomyConfig(side).sex,side,"annual-muscle-body",side+" training volume",muscle=>{
        const row=r.muscles.find(x=>x.name===muscle);
        return row?`fill="#5ce3c4" fill-opacity="${Math.min(1,.25+.75*row.sets/max)}"`:null;
    })).join("");
    return `<div class="annual-muscle-figures">${figs}</div><div class="annual-muscle-list">${r.muscles.slice(0,3).map((row,i)=>`<div style="--i:${i}"><b>${escape(row.name)}</b><span><i style="--w:${row.sets/max*100}%"></i></span><strong>${number(row.sets)}</strong></div>`).join("")}</div>`;
}
function shortDate(date){if(!date)return "";return new Date(date+"T12:00:00Z").toLocaleDateString(undefined,{month:"short",day:"numeric",timeZone:"UTC"});}
export function annualReviewSlides(r) {
    const result=[{theme:"opening",title:"Your 2026",body:`<div class="annual-opening-visual" aria-hidden="true"><div class="annual-opening-orbits"><i></i><i></i><i></i></div><div class="annual-opening-year"><span>20</span><span>26</span></div></div><div class="annual-opening-text"><span class="annual-kicker">YEAR IN REVIEW</span><h2>The work<br>adds up.</h2><p>Look back at the year you put in.</p></div>`}];
    if(r.workouts){
        const lifted=displayMass(r.volume,0,UNIT_KINDS.LIFTING_WEIGHT)||0;
        result.push({theme:"volume",title:"Every rep added up",body:`<div class="annual-visual annual-volume-scene">${monthlyVolumeChart(r)}</div><div class="annual-data"><span class="annual-kicker">TOTAL TRAINING VOLUME</span>${stat(lifted,"Logged lifting volume"," "+unit())}<div class="annual-sub-grid">${sub(duration(r.minutes),"Training time")}${sub(number(r.sets),"Recorded sets")}</div></div>`});
        if(r.topLifts.length||r.prs||r.strength)result.push({theme:"strength",title:"Strength in numbers",body:`<div class="annual-data"><span class="annual-kicker">PERSONAL RECORDS</span>${stat(r.prs,"PRs recorded")}</div>${r.topLifts.length?'<h3>Heaviest logged sets</h3>'+loadBars(r):''}${r.strength?caption("Biggest estimated 1RM improvement: "+r.strength.name+" · +"+number(r.strength.percent)+"%"):''}`});
        if(r.programs.length)result.push({theme:"program",title:"The routines that moved you",body:`<div class="annual-data"><span class="annual-kicker">PROGRAMS TRAINED</span>${stat(r.programs.length,"Different programs")}</div>${programMix(r)}${r.favorite?caption("Most frequently logged exercise: "+r.favorite.name+" · "+number(r.favorite.sessions)+" workouts"):''}`});
        if(r.muscles.length)result.push({theme:"muscle",title:"Your training signature",body:`<span class="annual-kicker">MOST TRAINED</span><strong class="annual-muscle-name">${escape(r.muscles[0].name)}.</strong>${muscleVisual(r)}${caption("Credited sets by muscle group")}`});
        result.push({theme:"calendar",title:"Look what you built",body:`<div class="annual-data"><span class="annual-kicker">WORKOUTS LOGGED</span>${stat(r.workouts,"Completed workouts")}</div>${calendar(r)}${caption(number(r.activeDays)+" days with a workout in 2026.")}`});
        result.push({theme:"streak",title:"Momentum matters",body:`<div class="annual-data"><span class="annual-kicker">LONGEST TRAINING STREAK</span>${stat(r.weeklyStreak,"Consecutive calendar weeks")}</div>${streakGrid(r)}${caption(r.streakStart?shortDate(r.streakStart)+" – "+shortDate(r.streakEnd)+" · Monday–Sunday weeks with a workout.":"Every week is a new chance to show up.")}<div class="annual-sub-grid">${sub(number(r.trainingWeeks.length),"Active weeks")}${sub(number(r.streak),"Best daily streak")}</div>`});
    }
    if(r.foodDays||r.weighIns)result.push({theme:"nutrition",title:"Beyond the gym",body:`<div class="annual-nutrition-art" aria-hidden="true"><i></i><i></i><i></i></div><div class="annual-data"><span class="annual-kicker">BUILDING HABITS</span>${stat(r.foodDays,"Days with food logged")}${sub(number(r.weighIns),"Weigh-ins recorded")}</div>`});
    if(!r.workouts&&!r.foodDays&&!r.weighIns)result.push({theme:"strength",title:"Your next chapter",body:'<div class="annual-empty-mark">↑</div><h2>A fresh start.</h2>'+caption("No 2026 activity is recorded on this device. Your next workout starts a new chapter.")});
    result.push({theme:"final",title:"On to 2027",body:`<div class="annual-final-mark"><span>2026</span><strong>→ 27</strong></div><div class="annual-final-summary"><span class="annual-kicker">YOUR YEAR, IN NUMBERS</span>${stat(r.workouts,"Workouts completed")}<div class="annual-sub-grid">${sub(mass(r.volume),"Volume")}${sub(duration(r.minutes),"Training time")}${sub(number(r.prs),"PRs")}${sub(number(r.weeklyStreak),"Best streak · weeks")}</div></div><h2>See you in 2027.</h2>`});
    return result;
}

export function openAnnualReview(trigger,review=buildAnnualReview(YEAR)) {
    if(document.querySelector(".annual-review-dialog") || !(review.workouts || review.foodDays || review.weighIns))return;
    const pages=annualReviewSlides(review);
    const dialog=document.createElement("dialog");dialog.className="annual-review-dialog";
    dialog.setAttribute("aria-label","2026 Level Up year in review");
    dialog.innerHTML=`<div class="annual-story"><div class="annual-story-head"><div class="annual-story-brand">${brand}</div><span class="annual-page-index"></span><button type="button" class="annual-close" aria-label="Close review">×</button></div><div class="annual-progress" aria-hidden="true"></div><div class="annual-story-page" aria-live="polite"></div><div class="annual-navigation"><button type="button" class="annual-prev" aria-label="Previous card">←</button><button type="button" class="annual-pause" aria-label="Pause automatic advance">Ⅱ</button><button type="button" class="annual-next">Begin review →</button></div></div>`;
    document.body.append(dialog);
    const page=dialog.querySelector(".annual-story-page"),prev=dialog.querySelector(".annual-prev"),next=dialog.querySelector(".annual-next"),pause=dialog.querySelector(".annual-pause"),progress=dialog.querySelector(".annual-progress");
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    let index=0,paused=reduced,startX=null,frame=0,elapsed=0,started=0,generation=0;
    const HOLD=6500;
    const stop=()=>{cancelAnimationFrame(frame);frame=0;};
    function updatePause(){pause.textContent=paused?"▶":"Ⅱ";pause.setAttribute("aria-label",paused?"Resume automatic advance":"Pause automatic advance");pause.hidden=index===0||index===pages.length-1;}
    function tick(time){
        if(!dialog.open)return;
        if(!started)started=time;
        const dt=Math.max(0,time-started);started=time;
        if(!paused&&!document.hidden){elapsed+=dt;const active=progress.querySelector(".current b");if(active)active.style.width=Math.min(100,elapsed/HOLD*100)+"%";}
        if(elapsed>=HOLD){move(1);return;}
        frame=requestAnimationFrame(tick);
    }
    function animateCounters(){
        if(reduced)return;
        const own=++generation, nodes=[...page.querySelectorAll("[data-count]")];
        const t0=performance.now();
        function paint(now){
            if(own!==generation||!dialog.open)return;
            const t=Math.min(1,(now-t0)/1350),ease=1-Math.pow(1-t,3);
            nodes.forEach(n=>{n.textContent=number(Number(n.dataset.count)*ease/Number(n.dataset.scale||1));});
            if(t<1)requestAnimationFrame(paint);
        }
        requestAnimationFrame(paint);
    }
    function render(){
        stop();generation++;elapsed=0;started=0;
        const slide=pages[index];dialog.dataset.scene=slide.theme;
        dialog.querySelector(".annual-page-index").textContent=index===0?"2026":`${String(index).padStart(2,"0")} / ${String(pages.length-1).padStart(2,"0")}`;
        progress.innerHTML=pages.map((_,i)=>`<i class="${i<index?"done":i===index?"current":""}"><b></b></i>`).join("");
        page.innerHTML=`<article class="annual-page-animation" aria-label="${escape(slide.title)}">${slide.body}</article>`;
        page.scrollTop=0;
        prev.disabled=index===0;next.textContent=index===0?"Begin review →":index===pages.length-1?"Done":"Next →";
        updatePause();animateCounters();
        if(index>0&&index<pages.length-1)frame=requestAnimationFrame(tick);
    }
    function move(delta){if(index+delta>=pages.length){dismissAnnualReviewDashboard();dialog.close();return;}if(index+delta<0)return;index+=delta;render();}
    prev.onclick=()=>move(-1);next.onclick=()=>move(1);
    pause.onclick=()=>{paused=!paused;started=0;updatePause();};
    dialog.querySelector(".annual-close").onclick=()=>dialog.close();
    const resetClock=()=>{started=0;};
    document.addEventListener("visibilitychange",resetClock);
    dialog.addEventListener("close",()=>{stop();generation++;document.removeEventListener("visibilitychange",resetClock);dialog.remove();if(trigger?.isConnected)trigger.focus();},{once:true});
    dialog.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){e.preventDefault();move(1);}else if(e.key==="ArrowLeft"){e.preventDefault();move(-1);}});
    page.addEventListener("touchstart",e=>{startX=e.changedTouches[0].clientX;},{passive:true});
    page.addEventListener("touchend",e=>{if(startX===null)return;const dx=e.changedTouches[0].clientX-startX;startX=null;if(Math.abs(dx)>65)move(dx<0?1:-1);},{passive:true});
    dialog.showModal();render();
}
