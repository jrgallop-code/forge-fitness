import { onboardingIsHandled } from "../core/training-preferences.js?v=onboarding-1";
import { hasVerifiedPro, testingPurchases } from "../core/referral-membership.js";
import { simulatorAvailable, openMembershipOffer } from "../core/membership-simulator.js";

const CAMPAIGN="adaptive-expenditure-intro-v1";
const read=key=>{try{return JSON.parse(localStorage.getItem(key)||"null")}catch{return null}};
export const expenditureIntroKey=owner=>"level_up_promo_seen:"+CAMPAIGN+":"+encodeURIComponent(owner);
function viewer(){
 const token=read("level_up_cloud_session")?.token,owner=read("level_up_cloud_account")?.id;
 if(token&&owner){
  const cached=read("level_up_verified_membership_v1"),pro=hasVerifiedPro();
  return {owner:String(owner),pro,known:pro||(cached?.token===token&&cached?.owner===owner)};
 }
 return localStorage.getItem("level_up_guest_mode")==="1"?{owner:"guest",pro:false,known:true}:null;
}
export function expenditureIntroEligible({native,handled,nutrition,account,seen,blocked,testing}){
 return Boolean(native&&handled&&nutrition&&account&&!seen&&!blocked&&!testing);
}
const icon=paths=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const scaleIcon=icon('<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M7 10a5 5 0 0 1 10 0M12 10l3-3M8 16h8"/>');
const check=icon('<path d="m5 12 4 4L19 6"/>');
const bars=(values)=>values.map((v,i)=>`<i style="--h:${v}%;--i:${i}"></i>`).join("");
const scene1=`<div class="nei-visual nei-inputs" role="img" aria-label="Illustration of calorie logs and repeated weigh-ins contributing to your expenditure estimate">
 <div class="nei-grid"></div>
 <div class="nei-input-card nei-food"><img src="assets/onboarding-choices/nutrition.webp" alt="" width="70" height="70"><div><strong>Food log</strong><small>Calories in</small></div><div class="nei-bars" aria-hidden="true">${bars([52,73,64,87,70,90,81])}</div></div>
 <div class="nei-input-card nei-weight"><div class="nei-scale-icon">${scaleIcon}</div><div><strong>Weigh-ins</strong><small>Body weight trend</small></div><svg class="nei-mini-chart" viewBox="0 0 120 42" aria-hidden="true"><path class="nei-muted-line" d="M4 10 20 18 37 11 53 29 69 20 86 31 116 32"/><path class="nei-draw nei-trend-line" pathLength="100" d="M4 14 C40 15 57 23 75 25 S99 30 116 32"/></svg></div>
 <svg class="nei-flow" viewBox="0 0 320 58" preserveAspectRatio="none" aria-hidden="true"><path pathLength="100" d="M78 0 V16 Q78 26 90 26 H148 Q160 26 160 38 V56 M242 0 V16 Q242 26 230 26 H172 Q160 26 160 38 V56"/></svg>
 <div class="nei-engine"><span class="nei-engine-icon">${icon('<rect x="5" y="5" width="14" height="14" rx="4"/><path d="M9 1v4m6-4v4M9 19v4m6-4v4M1 9h4m-4 6h4m14-6h4m-4 6h4M9 12l2 2 4-4"/>')}</span><div><strong>Level Up algorithm</strong><small>Intake + weight trend</small></div></div>
 <div class="nei-evidence">More complete logs = better evidence</div>
 </div>`;
const scene2=`<div class="nei-visual nei-chart-stage" role="img" aria-label="Illustrative weight-trend chart: daily weigh-ins fluctuate; a smoothed line follows the longer-term trend">
 <div class="nei-grid"></div>
 <div class="nei-chart-card"><div class="nei-chart-heading"><strong>Weight trend</strong><span>Illustration</span></div>
 <svg class="nei-chart" viewBox="0 0 320 185" aria-hidden="true">
 <path class="nei-chart-grid" d="M12 28H308M12 68H308M12 108H308M12 148H308"/>
 <path class="nei-muted-line nei-noise" pathLength="100" d="M18 58 51 37 86 80 118 50 154 100 186 78 219 112 252 91 300 120"/>
 ${[[18,58],[51,37],[86,80],[118,50],[154,100],[186,78],[219,112],[252,91],[300,120]].map(([x,y],i)=>`<circle class="nei-point" cx="${x}" cy="${y}" r="4" style="--i:${i}"/>`).join("")}
 <path class="nei-draw nei-trend-line" pathLength="100" d="M18 53 C60 55 88 63 118 72 S174 88 205 99 S260 106 300 112"/>
 <path class="nei-scanline" d="M18 18V150"/>
 <text x="13" y="174">Earlier</text><text x="307" y="174" text-anchor="end">Recent</text>
 </svg><div class="nei-legend"><span><i class="nei-legend-dot"></i>Scale weight</span><span><i class="nei-legend-solid"></i>Smoothed trend</span></div></div>
 <div class="nei-caption-card"><div class="nei-interval"><b>21</b><span>day evidence<br>window</span></div><span>Uses the longer-term trend rather than reacting to every daily fluctuation.</span></div>
 </div>`;
const scene3=`<div class="nei-visual nei-adapt-stage" role="img" aria-label="Illustrative expenditure chart that updates as evidence builds and holds steady during missing data. This is not your personal result.">
 <div class="nei-grid"></div><div class="nei-output"><span>EXAMPLE DAILY EXPENDITURE</span><strong>2,480 <small>kcal/day</small></strong><div class="nei-output-pill"><i></i> Estimated, not measured</div></div>
 <div class="nei-chart-card nei-adapt-chart"><div class="nei-chart-heading"><strong>Expenditure over time</strong><span>Illustration</span></div>
 <svg class="nei-chart" viewBox="0 0 320 132" aria-hidden="true">
 <path class="nei-chart-grid" d="M12 24H308M12 58H308M12 92H308"/>
 <path class="nei-profile-line" d="M12 86H308"/>
 <path class="nei-area" d="M14 86 C45 86 59 75 83 65 S120 45 151 46 H198 C224 46 236 31 264 32 S294 21 304 18 V111H14Z"/>
 <path class="nei-draw nei-trend-line" pathLength="100" d="M14 86 C45 86 59 75 83 65 S120 45 151 46 H198 C224 46 236 31 264 32 S294 21 304 18"/>
 <path class="nei-hold" d="M151 46H198"/><circle class="nei-last-point" cx="304" cy="18" r="5"/>
 <text x="13" y="124">Earlier</text><text x="307" y="124" text-anchor="end">Recent</text></svg>
 <div class="nei-legend"><span><i class="nei-legend-dash"></i>Profile estimate</span><span><i class="nei-legend-solid"></i>Adaptive estimate</span></div></div>
 <div class="nei-status-row"><span>${check} Updates with new evidence</span><span>${icon('<path d="M9 5v14m6-14v14"/>')} Holds when data is sparse</span></div>
 </div>`;
export const expenditureScenes=[
 {title:"Know what your body uses.",accent:"Not just a calculator.",copy:"Level Up starts with a profile-based estimate, then learns from the calories you log and your body-weight trend.",visual:scene1},
 {title:"See the signal.",accent:"Not the noise.",copy:"Our algorithm smooths daily weight fluctuations and combines the trend with your logged intake to estimate energy expenditure.",visual:scene2},
 {title:"Your body changes.",accent:"Your estimate adapts.",copy:"As new, reliable data comes in, your estimated daily expenditure updates. When evidence is sparse, it holds rather than chasing gaps.",visual:scene3}
];
export function expenditureIntroAction(view){
 return view?.pro?"View my expenditure":view?.known?"Explore Level Up Pro":"Got it";
}
export function expenditureIntroMarkup(){
 return `<div class="nei-layout"><header class="nei-header"><div class="nei-brand"><img src="assets/home-icons/elevate-gradient.png" width="36" height="36" alt=""><span>LEVEL UP</span></div><button class="nei-close" type="button" data-nei-close aria-label="Close expenditure introduction">×</button></header><div class="nei-progress" aria-label="Introduction progress">${expenditureScenes.map((_,i)=>`<button type="button" data-nei-page="${i}" aria-label="Go to section ${i+1} of 3" aria-current="${i===0?"step":"false"}"><i></i></button>`).join("")}</div><div class="nei-content" data-nei-content aria-live="polite"></div><footer class="nei-footer"><p class="nei-membership" data-nei-membership hidden></p><div class="nei-footer-actions"><button class="nei-back" type="button" data-nei-back aria-label="Previous section" hidden>←</button><button class="nei-action" type="button" data-nei-next>Next <span aria-hidden="true">→</span></button></div><button type="button" class="nei-later" data-nei-close>Continue to Nutrition</button></footer></div>`;
}
export function expenditureSceneMarkup(index){
 const s=expenditureScenes[index];
 return `<section class="nei-scene"><div class="nei-copy"><p class="nei-kicker">ADAPTIVE EXPENDITURE</p><h1 id="nei-title">${s.title}<br><em>${s.accent}</em></h1><p>${s.copy}</p></div>${s.visual}</section>`;
}
function onNutrition(){return !!document.querySelector("#content [data-calories-hub]")}
function blocked(){
 if(document.hidden||document.documentElement.classList.contains("level-up-login-required")||document.querySelector("#level-up-login-gate,.levelup-onboarding,#workout-session-logger"))return true;
 const splash=document.getElementById("pwa-splash");
 if(splash&&!splash.hidden&&getComputedStyle(splash).visibility!=="hidden"&&getComputedStyle(splash).display!=="none")return true;
 return [...document.querySelectorAll("dialog[open],[aria-modal='true']")].some(el=>!el.closest("[hidden]")&&el.getClientRects().length&&getComputedStyle(el).visibility!=="hidden");
}
let activeDialog=null;
function show(view){
 const dialog=document.createElement("dialog");
 dialog.id="nutrition-expenditure-intro";
 dialog.setAttribute("aria-labelledby","nei-title");
 dialog.innerHTML=expenditureIntroMarkup();
 const content=dialog.querySelector("[data-nei-content]"),next=dialog.querySelector("[data-nei-next]"),back=dialog.querySelector("[data-nei-back]"),membership=dialog.querySelector("[data-nei-membership]"),later=dialog.querySelector(".nei-later");
 let index=0;
 const updateAction=()=>{
  const current=viewer();
  if(!current||current.owner!==view.owner){dialog.close();return;}
  const last=index===expenditureScenes.length-1;
  const label=last?expenditureIntroAction(current):"Next";
  membership.hidden=!last||!current.known;
  membership.textContent=current.pro?"Included in your Pro membership":"Unlock adaptive expenditure with Level Up Pro";
  later.hidden=last&&!current.known;
  next.innerHTML=label+' <span aria-hidden="true">→</span>';
 };
 const render=()=>{
  content.innerHTML=expenditureSceneMarkup(index);content.scrollTop=0;back.hidden=index===0;
  dialog.querySelectorAll("[data-nei-page]").forEach(btn=>{const i=Number(btn.dataset.neiPage);btn.classList.toggle("is-complete",i<index);btn.setAttribute("aria-current",i===index?"step":"false")});
  updateAction();
 };
 dialog.querySelectorAll("[data-nei-page]").forEach(btn=>btn.onclick=()=>{index=Number(btn.dataset.neiPage);render()});
 back.onclick=()=>{if(index>0){index--;render()}};
 next.onclick=()=>{
  if(index<expenditureScenes.length-1){index++;render();return;}
  const current=viewer();dialog.close();
  if(!current||current.owner!==view.owner)return;
  if(current.pro)document.dispatchEvent(new CustomEvent("levelup:navigate",{detail:{page:"progress",tab:"nutrition"}}));
  else if(current.known)openMembershipOffer();
 };
 dialog.querySelectorAll("[data-nei-close]").forEach(btn=>btn.onclick=()=>dialog.close());
 dialog.addEventListener("close",()=>{document.removeEventListener("levelup:membership-details",updateAction);if(activeDialog===dialog)activeDialog=null;dialog.remove()},{once:true});
 render();
 document.body.append(dialog);
 try{dialog.showModal()}catch{dialog.remove();return false}
 activeDialog=dialog;
 try{localStorage.setItem(expenditureIntroKey(view.owner),"1")}catch{}
 document.addEventListener("levelup:membership-details",updateAction);
 return true;
}
let initialized=false,timer=0,deadline=0;
function schedule(){
 clearTimeout(timer);
 if(!onNutrition()){if(activeDialog?.open)activeDialog.close();return;}
 if(activeDialog?.open)return;
 deadline=Date.now()+5000;
 timer=setTimeout(attempt,240);
}
function attempt(){
 try{
  if(!onNutrition()||activeDialog?.open)return;
  const account=viewer(),seen=account&&localStorage.getItem(expenditureIntroKey(account.owner))==="1";
  if(seen)return;
  if(expenditureIntroEligible({native:simulatorAvailable(),handled:onboardingIsHandled(),nutrition:true,account,seen,blocked:blocked(),testing:testingPurchases()})){
   if(show(account))return;
  }
  if(Date.now()<deadline)timer=setTimeout(attempt,350);
 }catch{ /* Never block Nutrition if storage or the promotional surface fails. */ }
}
export function initializeExpenditureIntroduction(){
 if(initialized||!simulatorAvailable())return;
 const content=document.getElementById("content");if(!content)return;
 initialized=true;
 new MutationObserver(schedule).observe(content,{childList:true});
 window.addEventListener("levelup:onboarding-finished",schedule);
 window.addEventListener("levelup:cloud-session-started",schedule);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)schedule()});
 schedule();
}
