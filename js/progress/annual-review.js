import { buildAnnualReview } from "./monthly-report.js?v=monthly-report-anatomy-3";
import { detailedBodyMarkup } from "../core/detailed-anatomy.js?v=body-test-2";
import { getAnatomyConfig } from "../core/anatomy-profile.js?v=female-recovery-parity-1";
import { formatMass, UNIT_KINDS } from "../core/unit-system.js?v=granular-units-1";
import { shareNativeImageFile } from "../core/native-capabilities.js?v=monthly-pdf-report-2";

const YEAR = 2026;
const number = n => Math.round(n).toLocaleString();
const escape = s => String(s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const volume = n => formatMass(n,0,UNIT_KINDS.LIFTING_WEIGHT);
const art = name => `assets/calendar-art/${name}.webp`;
const image = name => `<img class="annual-art" src="${art(name)}" alt="" decoding="async">`;
const metric = (value,label) => `<strong class="annual-metric">${escape(value)}</strong><span class="annual-label">${escape(label)}</span>`;

export function initializeAnnualReviewCard(root) {
    if (!root || root.querySelector("[data-annual-review-card]")) return;
    const card = document.createElement("button");
    card.type = "button";
    card.className = "annual-review-card";
    card.dataset.annualReviewCard = "";
    card.innerHTML = `<img src="${art("full")}" alt="" class="annual-cover-art"><span class="annual-cover-copy"><span class="annual-brand">LEVEL UP · YEAR IN REVIEW</span><strong>2026</strong><span class="annual-cover-title">Built by you.</span><span class="annual-cover-link">Explore your year <span aria-hidden="true">→</span></span></span>`;
    const first = root.firstElementChild;
    if (first) first.after(card); else root.prepend(card);
    card.addEventListener("click", () => openAnnualReview(card));
}

function slides(r) {
    const result = [{title:"Built by you.",body:image("full")+metric(YEAR,"Your year in review")+"<p>Every rep. Every milestone. Every time you showed up.</p>"}];
    if(r.workouts) {
        result.push({title:"You showed up.",body:image("upper")+metric(number(r.workouts),"Workouts completed")+`<div class="annual-pair">${metric(number(r.activeDays),"Active days")}${metric(number(r.streak),"Longest daily streak")}</div>`});
        const max = Math.max(1,...r.months);
        result.push({title:"Consistency is earned.",body:`<div class="annual-months" aria-label="Monthly workout totals">${r.months.map((n,i)=>`<div><span>${n}</span><i style="--height:${Math.max(2,n/max*100)}%"></i><small>${"JFMAMJJASOND"[i]}</small></div>`).join("")}</div>`+metric(number(r.minutes/60),"Hours trained (rounded)")+metric(number(r.sets),"Recorded sets")});
        if(r.volume>0) result.push({title:"All that work adds up.",body:image("pull")+metric(volume(r.volume),"Total logged lifting volume")+"<p>Calculated from your recorded loads and reps.</p>"});
        result.push({title:"Stronger than before.",body:image("arms")+metric(number(r.prs),"Personal records")+(r.strength?metric("+"+number(r.strength.percent)+"%",r.strength.name+" · estimated 1RM improvement"):"")});
        if(r.muscles.length){
            const top=r.muscles[0].sets;
            const figures=["front","back"].map(side=>detailedBodyMarkup(getAnatomyConfig(side).sex,side,"annual-muscle-body",side+" training volume",muscle=>{
                const row=r.muscles.find(x=>x.name===muscle);
                return row?`fill="#57a1ff" fill-opacity="${Math.min(1,.25+.75*row.sets/top)}"`:null;
            })).join("");
            result.push({title:"Your training signature.",body:`<div class="annual-muscle-figures">${figures}</div>`+metric(r.muscles[0].name,"Most trained muscle group")+ `<p>${r.muscles.slice(0,3).map(x=>escape(x.name)+": "+number(x.sets)+" credited sets").join(" · ")}</p>`});
        }
        if(r.favorite) result.push({title:"Your go-to move.",body:image("push")+metric(r.favorite.name,"Most frequently logged exercise")+metric(number(r.favorite.sessions),"Workouts featuring it")});
    }
    if(r.foodDays || r.weighIns) result.push({title:"Showing up outside the gym.",body:image("recovery")+metric(number(r.foodDays),"Days with food logged")+metric(number(r.weighIns),"Weigh-ins recorded")});
    if(!r.workouts && !r.foodDays && !r.weighIns) result.push({title:"Your next chapter starts here.",body:image("full")+"<p>No 2026 activity is recorded on this device. Your future progress will be here to celebrate.</p>"});
    result.push({title:"That's your 2026.",body:`<div class="annual-summary"><span>LEVEL UP</span><strong>2026</strong><div class="annual-pair">${metric(number(r.workouts),"Workouts")}${metric(number(r.prs),"PRs")}</div>${metric(number(r.sets),"Recorded sets")}</div><button type="button" class="annual-share">Share your recap</button><p class="annual-share-status" role="status"></p>`});
    return result;
}

function openAnnualReview(trigger) {
    if(document.querySelector(".annual-review-dialog")) return;
    const review=buildAnnualReview(YEAR), pages=slides(review);
    const dialog=document.createElement("dialog");
    dialog.className="annual-review-dialog";
    dialog.setAttribute("aria-label","2026 Level Up year in review");
    dialog.innerHTML='<div class="annual-story"><div class="annual-story-head"><img src="assets/home-icons/elevate-gradient.png" alt="Level Up"><div class="annual-progress"></div><button type="button" class="annual-close" aria-label="Close review">×</button></div><div class="annual-story-page" aria-live="polite"></div><div class="annual-navigation"><button type="button" class="annual-prev">Back</button><button type="button" class="annual-next">Next →</button></div></div>';
    document.body.append(dialog);
    let index=0, startX=null;
    const page=dialog.querySelector(".annual-story-page"), prev=dialog.querySelector(".annual-prev"), next=dialog.querySelector(".annual-next");
    const close=()=>dialog.close();
    function render(){
        dialog.querySelector(".annual-progress").innerHTML=pages.map((_,i)=>`<i class="${i<=index?"filled":""}"></i>`).join("");
        page.innerHTML=`<article class="annual-page-animation"><span class="annual-brand">2026 / ${index+1} OF ${pages.length}</span><h2>${escape(pages[index].title)}</h2>${pages[index].body}</article>`;
        page.scrollTop=0;
        prev.disabled=index===0;
        next.textContent=index===pages.length-1?"Done":"Next →";
        page.querySelector(".annual-share")?.addEventListener("click",e=>shareReview(review,e.currentTarget,page.querySelector(".annual-share-status")));
    }
    function move(delta){if(index+delta>=pages.length){close();return;}index=Math.max(0,index+delta);render();}
    prev.onclick=()=>move(-1);next.onclick=()=>move(1);
    dialog.querySelector(".annual-close").onclick=close;
    dialog.addEventListener("close",()=>{dialog.remove();trigger.focus();},{once:true});
    dialog.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){e.preventDefault();move(1);}if(e.key==="ArrowLeft"){e.preventDefault();move(-1);}});
    page.addEventListener("touchstart",e=>{startX=e.changedTouches[0].clientX;},{passive:true});
    page.addEventListener("touchend",e=>{if(startX===null)return;const dx=e.changedTouches[0].clientX-startX;startX=null;if(Math.abs(dx)>65)move(dx<0?1:-1);},{passive:true});
    render();dialog.showModal();
}

async function shareReview(r,button,status){
    button.disabled=true; status.textContent="";
    try {
        const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1350;
        const ctx=canvas.getContext("2d"),g=ctx.createLinearGradient(0,0,1080,1350);
        g.addColorStop(0,"#08162f");g.addColorStop(1,"#164ac7");ctx.fillStyle=g;ctx.fillRect(0,0,1080,1350);
        ctx.fillStyle="#fff";ctx.font="bold 52px system-ui";ctx.fillText("LEVEL UP",80,120);
        ctx.font="bold 240px system-ui";ctx.fillText("2026",65,410);ctx.font="bold 72px system-ui";ctx.fillText("BUILT BY YOU.",80,520);
        [[number(r.workouts),"WORKOUTS"],[number(r.prs),"PERSONAL RECORDS"],[number(r.sets),"RECORDED SETS"]].forEach(([value,label],i)=>{ctx.font="bold 90px system-ui";ctx.fillText(value,80,700+i*190);ctx.font="32px system-ui";ctx.fillText(label,85,752+i*190);});
        const data=canvas.toDataURL("image/png");
        const native=await shareNativeImageFile({imageData:data,filename:"level-up-2026.png"});
        if(native){status.textContent=native.cancelled?"Share cancelled.":"Recap ready.";return;}
        const link=document.createElement("a");link.href=data;link.download="level-up-2026.png";link.click();status.textContent="Recap ready to save.";
    } catch {status.textContent="Could not share. Please try again.";}
    finally{button.disabled=false;}
}
