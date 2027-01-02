import { detailedBodyMarkup } from "./detailed-anatomy.js?v=body-test-2";
import { getAnatomySex } from "./anatomy-profile.js";
import { onboardingIsHandled } from "./training-preferences.js?v=onboarding-1";
import { hasVerifiedPro, testingPurchases } from "./referral-membership.js";
import { simulatorAvailable, openMembershipOffer } from "./membership-simulator.js";

const CAMPAIGN = "smart-build-january-2027-v1";
const read = key => { try { return JSON.parse(localStorage.getItem(key)||"null"); } catch { return null; } };
const viewer = () => {
 const token=read("level_up_cloud_session")?.token, owner=read("level_up_cloud_account")?.id;
 if(token&&owner){
  const cached=read("level_up_verified_membership_v1");
  return {owner:String(owner),pro:hasVerifiedPro(),known:hasVerifiedPro()||(cached?.token===token&&cached?.owner===owner)};
 }
 return localStorage.getItem("level_up_guest_mode")==="1" ? {owner:"guest",pro:false,known:true} : null;
};
export const campaignKey = owner => "level_up_promo_seen:"+CAMPAIGN+":"+encodeURIComponent(owner);
export function promoEligible({native,handled,viewer,seen,blocked,testing}){
 return Boolean(native&&handled&&viewer?.known&&!seen&&!blocked&&!testing);
}
const muscleDelays={"Chest":0,"Shoulders":0,"Back":1,"Rear Delts":1,"Biceps":2,"Triceps":2,"Forearms":2,"Core":3,"Quads":4,"Glutes":4,"Hamstrings":4,"Adductors":4,"Calves":5};
const body=(sex,side)=>detailedBodyMarkup(sex,side,"sbp-anatomy",side==="front"?"Front muscle map":"Back muscle map",muscle=>`class="sbp-muscle" style="--delay:${(muscleDelays[muscle]??3)*.18}s" fill="#36d8ff"`);
const icon=(paths)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
export function smartBuildPromoMarkup(sex,pro){
 return `<div class="sbp-layout">
 <header class="sbp-header"><div class="sbp-brand"><img src="assets/home-icons/elevate-gradient.png" alt="" width="40" height="40"><span>LEVEL UP</span></div><button type="button" class="sbp-close" data-sbp-dismiss aria-label="Close Smart Build introduction">×</button></header>
 <div class="sbp-scroll">
 <div class="sbp-copy"><span class="sbp-kicker">PROGRAM BUILDER</span><h1 id="sbp-title">Train with<br><em>purpose.</em></h1><p>Meet Smart Build. Your goals, your equipment, your schedule — one personalized workout plan.</p></div>
 <figure class="sbp-stage" aria-label="Illustrative muscle map showing how Smart Build can target different muscles">
  <div class="sbp-grid" aria-hidden="true"></div><div class="sbp-orbit" aria-hidden="true"></div>
  <div class="sbp-bodies" aria-hidden="true">${body(sex,"front")}${body(sex,"back")}</div>
  <div class="sbp-scan" aria-hidden="true"></div>
  <div class="sbp-tag sbp-tag-one">${icon('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>')}<span>Muscle priorities</span></div>
  <div class="sbp-tag sbp-tag-two">${icon('<path d="M4 8v8m4-11v14m8-14v14m4-11v8M8 12h8"/>')}<span>Your equipment</span></div>
  <div class="sbp-tag sbp-tag-three">${icon('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m5 5 2 2 4-4"/>')}<span>Your schedule</span></div>
 </figure>
 <div class="sbp-plan" aria-label="Example personalized training split"><div><span class="sbp-plan-label">EXAMPLE PLAN</span><strong>Upper / Lower split</strong></div><div class="sbp-days" aria-hidden="true"><i>U</i><i>L</i><i>–</i><i>U</i><i>L</i><i>–</i><i>–</i></div></div>
 </div>
 <footer class="sbp-footer"><p data-sbp-status>${pro?"Included in your Pro membership":"Unlock Smart Build with Level Up Pro"}</p><button type="button" class="sbp-action" data-sbp-action>${pro?"Open Smart Build":"Explore Level Up Pro"} <span aria-hidden="true">→</span></button><button type="button" class="sbp-later" data-sbp-dismiss>Not now</button></footer>
 </div>`;
}
function blocked(){
 const splash=document.getElementById("pwa-splash");
 return document.hidden||!document.querySelector("#content .dashboard-welcome")||
  (splash&&!splash.hidden&&getComputedStyle(splash).visibility!=="hidden"&&getComputedStyle(splash).display!=="none")||
  document.documentElement.classList.contains("level-up-login-required")||
  !!document.querySelector("#level-up-login-gate,.levelup-onboarding,dialog[open],[aria-modal='true'],#workout-session-logger,#active-workout-banner,[data-smart-build-wizard]:not([hidden])");
}
function seen(owner){return localStorage.getItem(campaignKey(owner))==="1";}
function show(view){
 const dialog=document.createElement("dialog");
 dialog.id="smart-build-promo";
 dialog.setAttribute("aria-labelledby","sbp-title");
 dialog.innerHTML=smartBuildPromoMarkup(getAnatomySex(),view.pro);
 const action=dialog.querySelector("[data-sbp-action]");
 const status=dialog.querySelector("[data-sbp-status]");
 const update=()=>{
  const current=viewer();
  if(!current||current.owner!==view.owner){dialog.close();return;}
  action.innerHTML=(current.pro?"Open Smart Build":"Explore Level Up Pro")+' <span aria-hidden="true">→</span>';
  status.textContent=current.pro?"Included in your Pro membership":"Unlock Smart Build with Level Up Pro";
 };
 dialog.addEventListener("close",()=>{document.removeEventListener("levelup:membership-details",update);dialog.remove();},{once:true});
 dialog.querySelectorAll("[data-sbp-dismiss]").forEach(button=>button.addEventListener("click",()=>dialog.close()));
 action.addEventListener("click",()=>{
  const current=viewer();
  dialog.close();
  if(!current||current.owner!==view.owner)return;
  if(current.pro)document.dispatchEvent(new CustomEvent("levelup:navigate",{detail:{page:"program-builder"}}));
  else openMembershipOffer();
 });
 document.body.append(dialog);
 try{dialog.showModal();}catch{dialog.remove();return false;}
 try{localStorage.setItem(campaignKey(view.owner),"1");}catch{}
 document.addEventListener("levelup:membership-details",update);
 return true;
}
// Startup only, not on every dashboard visit. New users finish onboarding first.
let initialized=false;
export function initializeSmartBuildPromotion(){
 if(initialized||!simulatorAvailable())return;
 initialized=true;
 if(!onboardingIsHandled())return;
 const deadline=Date.now()+12000;
 const attempt=()=>{
  try{
   const view=viewer();
   if(view&&seen(view.owner))return;
   if(promoEligible({native:simulatorAvailable(),handled:onboardingIsHandled(),viewer:view,seen:false,blocked:blocked(),testing:testingPurchases()})){
    if(show(view))return;
   }
   if(Date.now()<deadline)setTimeout(attempt,500);
  }catch{ /* A promotional surface must never prevent startup. */ }
 };
 setTimeout(attempt,900);
}
