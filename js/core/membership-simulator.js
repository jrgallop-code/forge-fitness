import {testingPurchases,hasVerifiedPro,membershipMode,store,productIds,startSubscription,restoreSubscription,refreshVerifiedMembership} from "./referral-membership.js";
export {membershipMode};
let founderAcknowledged=false;
export const simulatorAvailable=()=>window.Capacitor?.getPlatform?.()==="ios" || (window.Capacitor?.isNativePlatform?.()===true && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent));
export const isSimulatedLocked=()=>simulatorAvailable()&&!hasVerifiedPro();
const lockIcon='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
const features={"Goal projections":"See your projected goal date and compare your actual trend with your target trajectory.","Calculated expenditure":"Unlock Level Up’s personalized expenditure estimate based on logged intake and weight trends.","Weekly check-ins":"Review your progress and receive personalized calorie guidance.","Sets per week":"Explore weekly completed sets by muscle group and compare training volume.","Muscle recovery":"View estimated recovery by muscle group to inform your training schedule.","Program Builder":"Generate a personalized training program based on your goals, schedule, equipment and priority muscles.","Muscle strength details":"Explore individual muscle trends and exercise contributions.","PDF reports":"Export your detailed monthly performance report."};
const glassCSS = `
.sim-founder-card{display:flex;align-items:center;gap:14px;text-align:left;width:100%;padding:18px;border-radius:20px;border:1px solid color-mix(in srgb,#b58c45 55%,var(--text));background:color-mix(in srgb,#b58c45 9%,var(--card-bg,Canvas));color:var(--text,CanvasText);box-sizing:border-box;margin:0 0 14px}
.sim-founder-card>svg,.sim-founder-emblem{color:#b58c45;flex:none}.sim-founder-card>svg{width:42px;height:48px}.sim-founder-card>span:nth-child(2){flex:1;min-width:0}.sim-founder-card strong,.sim-founder-card small{display:block}.sim-founder-card strong{font-size:20px;margin:5px 0}.sim-founder-card small{font-size:12px;opacity:.85}
.sim-founder-badge{display:inline-block;font-weight:750;font-size:10px;letter-spacing:.08em;color:var(--text,CanvasText);border:1px solid #b58c45;border-radius:6px;padding:5px 7px;background:color-mix(in srgb,#b58c45 14%,transparent)}
.sim-founder-welcome{text-align:center;padding-top:8px}.sim-founder-welcome>img{width:64px;height:48px;object-fit:contain}.sim-founder-emblem{margin:12px auto}.sim-founder-welcome h2{font-size:25px;line-height:1.15;letter-spacing:-.03em;margin:16px 0 10px}.sim-founder-welcome p{font-size:14px;line-height:1.5}.sim-founder-entitlement{text-align:left;padding:16px;margin:18px 0;border:1px solid color-mix(in srgb,#b58c45 55%,currentColor);border-radius:16px}.sim-founder-entitlement h3{display:flex;justify-content:space-between;font-size:22px;margin:8px 0}.sim-founder-entitlement ul{padding-left:20px;line-height:1.8;font-size:13px;margin-bottom:0}.sim-founder-welcome .primary-btn{width:100%;min-height:48px}.sim-founder-welcome .sim-test-note{font-size:11px;opacity:.8}

.sim-inline-locked{position:relative!important;isolation:isolate;min-height:440px;overflow:hidden}.sim-inline-locked > :not(.sim-inline-overlay){filter:blur(7px);opacity:.48;pointer-events:none;user-select:none}.sim-inline-overlay{position:absolute;inset:0;display:grid;place-items:center;z-index:5;pointer-events:none}.sim-inline-overlay .sim-glass-card{pointer-events:auto;margin:0;backdrop-filter:blur(9px)}
.sim-glass-wrap{position:relative;isolation:isolate;min-height:300px;display:grid;align-items:center;overflow:hidden;border-radius:20px;margin:10px 0}
.sim-glass-preview{grid-area:1/1;filter:blur(7px);opacity:.48;pointer-events:none;user-select:none;overflow:hidden;min-height:300px;max-height:560px}
.sim-glass-card{grid-area:1/1;z-index:1;justify-self:center;width:min(92%,400px);box-sizing:border-box;text-align:center;padding:22px 16px;border-radius:20px;border:1px solid color-mix(in srgb,currentColor 22%,transparent);background:color-mix(in srgb,var(--card-bg,Canvas) 84%,transparent);box-shadow:0 12px 32px #0002; margin:24px 0;color:var(--text,CanvasText)}
.sim-glass-card h3{margin:12px 0 8px}.sim-glass-card p{margin:8px 0 14px}.sim-glass-card .primary-btn{width:100%}.sim-lock-icon{display:inline-flex;align-items:center;justify-content:center;width:48px;height:48px;border:1px solid var(--accent);border-radius:14px;color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent)}.sim-pro-label{display:block;color:var(--accent);font-size:11px;letter-spacing:.1em;font-weight:700;margin-top:8px}.sim-glass-card small{display:block;margin-top:10px}.sim-glass-card ul{text-align:left;margin:12px auto 18px;padding-left:22px;font-size:13px;line-height:1.7}.sim-locked-dashboard .dashboard-muscle-figure-stage{filter:blur(5px);opacity:.55}.sim-locked-dashboard .dashboard-muscle-status{filter:blur(4px)}.sim-locked-dashboard .dashboard-muscle-link{color:var(--accent)}

#membership-simulator-dialog{position:fixed!important;inset:0!important;margin:auto!important;width:min(calc(100% - 40px),390px)!important;max-width:none!important;max-height:calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 48px)!important;height:fit-content!important;overflow:auto!important;overscroll-behavior:contain;box-sizing:border-box;padding:24px!important;border-radius:26px!important;border:1px solid color-mix(in srgb,currentColor 13%,transparent)!important;background:var(--card-bg,Canvas)!important;color:var(--text,CanvasText)!important;box-shadow:0 24px 80px #0004!important;text-align:left}
#membership-simulator-dialog::backdrop{background:#0006;backdrop-filter:blur(7px)}
#membership-simulator-dialog .sim-dialog-close{position:absolute;right:12px;top:12px;display:grid;place-items:center;width:44px;height:44px;border:0;border-radius:50%;background:color-mix(in srgb,currentColor 7%,transparent);color:inherit;padding:0;box-shadow:none}
#membership-simulator-dialog .sim-dialog-close:focus:not(:focus-visible){outline:none}
.sim-paywall{text-align:center;padding-top:10px}.sim-paywall h2{font-size:25px;line-height:1.15;letter-spacing:-.035em;margin:10px 0 8px}.sim-paywall p{font-size:14px;line-height:1.45;margin:0 0 16px}.sim-paywall-benefits{display:grid;gap:10px;margin:16px 0 20px;text-align:left}.sim-paywall-benefits>div{display:flex;align-items:center;gap:10px;font-size:13px;line-height:1.35}.sim-paywall-benefits svg{flex:none;color:var(--accent)}
.sim-plan-options{display:grid;gap:8px;text-align:left}.sim-plan{display:flex;align-items:center;gap:10px;position:relative;padding:12px;border:1px solid color-mix(in srgb,currentColor 18%,transparent);border-radius:14px;cursor:pointer}.sim-plan:has(input:checked){border-color:var(--accent);background:color-mix(in srgb,var(--accent) 6%,transparent)}.sim-plan input{accent-color:var(--accent);flex:none;margin:0}.sim-plan-copy{flex:1;min-width:0}.sim-plan-copy strong,.sim-plan-copy small{display:block}.sim-plan-copy small{font-size:11px;margin-top:3px;opacity:.75}.sim-plan-price{font-size:14px;font-weight:700;white-space:nowrap}.sim-plan-save{color:var(--accent);font-size:10px;font-weight:700;letter-spacing:.03em}.sim-paywall .primary-btn{width:100%;margin-top:14px;min-height:48px}.sim-paywall .sim-trial-terms{font-size:11px;opacity:.8;margin:9px 0 0}.sim-paywall .sim-continue{border:0;background:none;color:inherit;font-size:13px;padding:12px 8px;min-height:44px}.sim-paywall .sim-test-note{font-size:10px;opacity:.65;margin:0}.sim-dialog-settings{padding-top:12px}.sim-dialog-settings h2{padding-right:32px}

.sim-inline-locked{min-height:0!important}
.sim-inline-overlay{place-items:start center;padding-top:clamp(48px,18vw,90px);box-sizing:border-box}
.sim-glass-wrap{min-height:180px}
.sim-glass-preview{min-height:180px}
.sim-glass-card{width:auto;max-width:94%;padding:0;border:0;background:none;box-shadow:none;margin:0}
.sim-upgrade-pill{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:48px;padding:10px 18px;border:1px solid color-mix(in srgb,currentColor 20%,transparent);border-radius:999px;background:var(--card-bg,Canvas);color:var(--text,CanvasText);font-size:14px;font-weight:750;box-shadow:0 8px 24px #0003;white-space:nowrap}
.sim-upgrade-pill svg{width:19px;height:19px;color:var(--accent)}
.sim-upgrade-pill b{font-size:11px;letter-spacing:.06em;padding:4px 7px;border-radius:5px;background:var(--accent);color:var(--text-on-accent,#fff)}
#membership-simulator-dialog:has(.sim-universal){width:min(100%,460px)!important;max-height:calc(100dvh - env(safe-area-inset-top,0px) - 18px)!important;padding:0!important;overflow:hidden!important;height:fit-content!important}
.sim-universal{display:flex;flex-direction:column;max-height:calc(100dvh - env(safe-area-inset-top,0px) - 20px);padding:0!important}
.sim-paywall-scroll{overflow:auto;overscroll-behavior:contain;padding:24px 20px 12px}
.sim-brand{display:flex;justify-content:center;align-items:center;gap:8px;margin:0 auto 6px}
.sim-brand canvas,.sim-brand img{width:100px;height:80px;object-fit:contain}
.sim-brand b{color:var(--accent);border:1px solid var(--accent);border-radius:6px;padding:4px 8px;font-size:13px;letter-spacing:.08em}
.sim-compare{width:100%;border-collapse:collapse;text-align:left;font-size:13px;table-layout:fixed;margin:18px 0 0}
.sim-compare th,.sim-compare td{padding:10px 4px;border-bottom:1px solid color-mix(in srgb,currentColor 10%,transparent)}
.sim-compare th:not(:first-child),.sim-compare td:not(:first-child){text-align:center;width:48px}
.sim-compare th:last-child,.sim-compare td:last-child{color:var(--accent);background:color-mix(in srgb,var(--accent) 5%,transparent)}
.sim-compare svg{vertical-align:middle}
.sim-purchase-footer{padding:12px 20px max(12px,env(safe-area-inset-bottom,0px));border-top:1px solid color-mix(in srgb,currentColor 12%,transparent);background:var(--card-bg,Canvas);flex:none}
.sim-purchase-footer .sim-continue{min-height:32px;padding:6px 8px}
.sim-footer-links{display:flex;justify-content:center;gap:12px;font-size:10px;flex-wrap:wrap;margin:6px 0}
.sim-footer-links a,.sim-footer-links button{color:inherit;text-decoration:underline;background:none;border:0;font:inherit;padding:0}

`;
function ensureGlassStyle(){if(document.getElementById("sim-glass-style"))return;const style=document.createElement("style");style.id="sim-glass-style";style.textContent=glassCSS;document.head.append(style);}
const comparison=[["Workout logging",true],["Free workout programs",true],["Keep your saved personal routines",true],["Premium & Signature Series programs",false],["Progressive overload logic",true],["Calorie & macro tracking",true],["Weight & progress tracking",true],["Automatic cloud backup",true],["Goal projections",false],["Advanced muscle set analytics",false],["Muscle strength analytics",false],["Muscle recovery & simulator",false],["Calculated expenditure",false],["Adaptive calorie adjustments",false],["Weekly check-ins",false],["Import routines",false],["Unlimited Personalized Program Builder",false],["PDF reports",false]];
function glassCard(){return '<div class="sim-glass-card"><button type="button" class="sim-upgrade-pill" data-sim-preview>'+lockIcon+'<span>Upgrade to</span><b>PRO</b><span aria-hidden="true">›</span></button></div>';}
function demoPreview(feature){return '<div class="sim-glass-preview" inert aria-hidden="true"><div class="section-card"><h3>'+feature+'</h3><p>Illustrative preview</p>'+[72,48,85,64,39].map((n,i)=>'<div style="margin:20px 0"><strong>'+["Overview","Training","Progress","Analysis","History"][i]+'</strong><div style="height:12px;border-radius:8px;background:var(--accent);width:'+n+'%;margin:8px 0"></div></div>').join("")+'</div></div>';}
export function applyGlassLock(root,feature,previewMarkup){
 if(!root||!isSimulatedLocked()||root.querySelector(":scope > .sim-glass-wrap"))return;
 ensureGlassStyle();
 const preview=document.createElement("div");preview.className="sim-glass-preview";preview.inert=true;preview.setAttribute("aria-hidden","true");
 if(previewMarkup!==undefined)preview.innerHTML=previewMarkup;else while(root.firstChild)preview.append(root.firstChild);
 const shell=document.createElement("section");shell.className="sim-glass-wrap";shell.append(preview);shell.insertAdjacentHTML("beforeend",glassCard(feature));root.replaceChildren(shell);shell.querySelector("[data-sim-preview]").onclick=()=>openProPreview(feature);
}
export function mountInlineProOverlay(root,feature){
 if(!root||!isSimulatedLocked())return;
 const existing=root.querySelector(":scope > .sim-inline-overlay");
 if(existing){for(const child of root.children){if(child!==existing){child.inert=true;child.setAttribute("aria-hidden","true");}}return;}
 ensureGlassStyle();
 root.classList.add("sim-inline-locked");
 const overlay=document.createElement("div");overlay.className="sim-inline-overlay";overlay.innerHTML=glassCard(feature);
 for(const child of root.children){child.inert=true;child.setAttribute("aria-hidden","true");}
 root.append(overlay);overlay.querySelector("[data-sim-preview]").onclick=()=>openProPreview(feature);
}
function showDialog(title,markup,bind){
 ensureGlassStyle();
 const old=document.getElementById("membership-simulator-dialog");if(old)old.remove();
 const d=document.createElement("dialog");d.id="membership-simulator-dialog";
 d.setAttribute("aria-label",title);
 d.innerHTML='<button type="button" class="sim-dialog-close" aria-label="Close" data-sim-close><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg></button>'+markup;
 document.body.append(d);d.addEventListener("close",()=>d.remove(),{once:true});d.querySelector("[data-sim-close]").onclick=()=>d.close();bind?.(d);if(typeof d.showModal==="function") { try { d.showModal(); } catch { d.setAttribute("open",""); d.style.zIndex="50001"; } } else { d.setAttribute("open",""); d.style.zIndex="50001"; }
}
const founderEmblem='<svg viewBox="0 0 64 72" width="64" height="72" fill="none" aria-hidden="true"><path d="M32 3 59 13v24c0 15-11 25-27 32C16 62 5 52 5 37V13Z" stroke="currentColor" stroke-width="2"/><path d="m16 25 8 7 8-13 8 13 8-7-4 19H20Z" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M23 51h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
export function founderBadgeMarkup(){
 return simulatorAvailable()&&membershipMode()==="founder"?'<span class="sim-founder-badge">FOUNDING MEMBER</span>':"";
}
export function renderFounderCard(){
 if(!simulatorAvailable()||membershipMode()!=="founder"||founderAcknowledged)return "";
 ensureGlassStyle();
 return '<button type="button" class="sim-founder-card" data-more-page="founder-membership">'+founderEmblem+'<span><span class="sim-founder-badge">FOUNDING MEMBER</span><strong>Lifetime Pro</strong><small>All Pro features · No subscription required</small></span><span aria-hidden="true">›</span></button>';
}
export function openFounderWelcome(){
 if(!simulatorAvailable()||membershipMode()!=="founder")return;
 showDialog("Founding Member",'<section class="sim-founder-welcome"><img src="assets/level-up-mark-transparent.svg?v=1" alt="Level Up"><div class="sim-founder-emblem">'+founderEmblem+'</div><span class="sim-founder-badge">FOUNDING MEMBER</span><h2>You were here from the beginning.</h2><p>Thank you for being part of the Level Up journey and helping shape the app.</p><div class="sim-founder-entitlement"><small>YOUR MEMBERSHIP</small><h3>Lifetime Pro <span aria-hidden="true">∞</span></h3><ul><li>All Pro features unlocked</li><li>No subscription required</li><li>Future Pro updates included</li><li>No expiration date</li></ul></div><button type="button" class="primary-btn" data-founder-done>Let’s Level Up</button><p class="sim-test-note"></p></section>',d=>{d.querySelector("[data-founder-done]").onclick=()=>{founderAcknowledged=true;d.close();document.dispatchEvent(new CustomEvent("levelup:navigate",{detail:{page:"more"}}));};});
}
export function openProPreview(){
 if(!isSimulatedLocked())return;
 openMembershipOffer();
}
// Onboarding and locked features share this comparison, pricing and simulation UI.
export function openMembershipOffer({onboarding=false,complimentaryPlanReady=false,nutritionEnabled=true,onSelect=null}={}){
 if(!simulatorAvailable()||(!onboarding&&!isSimulatedLocked()))return false;
 const tick='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Included"><path d="m5 12 4 4L19 6"/></svg>';
 const rows=comparison.map(([name,free])=>'<tr><td>'+name+'</td><td>'+(free?tick:'<span aria-label="Not included">—</span>')+'</td><td>'+tick+'</td></tr>').join("");
 const benefits=onboarding?'<div class="sim-paywall-benefits"><div>'+lockIcon+'<span><strong>Train with purpose.</strong> Build additional personalized training programs.</span></div><div>'+lockIcon+'<span><strong>Understand your progress.</strong> See muscle strength, volume and recovery.</span></div>'+(nutritionEnabled?'<div>'+lockIcon+'<span><strong>Nutrition that adapts to you.</strong> Unlock personalized expenditure and weekly calorie guidance.</span></div>':'')+'</div>':'';
 const heading=onboarding&&complimentaryPlanReady?'<small class="sim-pro-label">FINAL STEP · CHOOSE YOUR EXPERIENCE</small><h2>Your workout plan is ready.</h2><p>Your first personalized program is yours to keep, even if you continue with Free.</p>':onboarding?'<small class="sim-pro-label">FINAL STEP · CHOOSE YOUR EXPERIENCE</small><h2>Your goals. Your way.</h2><p>Start with the essentials for free, or go deeper with Pro.</p>':'<h2>Go beyond tracking.</h2><p>Train smarter. Recover better. Fuel your goals.</p>';
 const markup='<section class="sim-paywall sim-universal"><div class="sim-paywall-scroll"><div class="sim-brand"><img src="assets/level-up-mark-transparent.svg?v=1" alt="Level Up"><b>PRO</b></div>'+heading+benefits+'<table class="sim-compare"><thead><tr><th scope="col">Compare features</th><th scope="col">Free</th><th scope="col">PRO</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+ `
  <div class="sim-purchase-footer" style="max-height:65dvh;overflow:auto">
   ${testingPurchases()?'<strong style="display:block;text-align:center;font-size:13px;margin-bottom:6px">TestFlight · Sandbox purchase · No charge</strong>':""}
   <div class="sim-plan-options" role="group" aria-label="Choose subscription"></div>
   <button type="button" class="primary-btn" data-sim-trial disabled>Loading plans…</button>
   <p class="sim-trial-terms" data-sim-terms></p>
   <p role="status" style="font-size:13px;margin:4px"></p>
   <button type="button" class="sim-continue" data-sim-continue>Continue with Free</button>
   <div class="sim-footer-links">
    <a href="https://leveluphypertrophy.com/privacy.html" target="_blank" rel="noopener">Privacy Policy</a>
    <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/" target="_blank" rel="noopener">Terms of Use</a>
    <button type="button" data-sim-restore>Restore Purchases</button>
   </div>
  </div></section>`;
 showDialog("Level Up Pro",markup,d=>{
  const el=q=>d.querySelector(q), buy=el("[data-sim-trial]"),restore=el("[data-sim-restore]"),note=el("[role=status]");
  const exit=selection=>{d.close();if(onboarding)onSelect?.(selection);else if(selection==="pro")goMore()};
  el("[data-sim-continue]").onclick=()=>exit(hasVerifiedPro()?"pro":"free");
  let selected,busy=false;
  async function run(action){
   if(busy)return;
   busy=true;buy.disabled=restore.disabled=true;note.textContent="Checking with Apple…";
   try{
    const state=await action();
    if(state==="active")return exit("pro");
    note.textContent=state==="pending"?"Awaiting Apple approval. Pro will activate after approval.":"Purchase cancelled.";
   }catch(e){note.textContent=e.message||"Unable to contact Apple. Try again."}
   finally{busy=false;buy.disabled=!selected;restore.disabled=false}
  }
  restore.onclick=()=>run(async()=>{await restoreSubscription();return "active"});
  buy.onclick=()=>run(()=>startSubscription(selected));
  function select(p){
   selected=p;
   const period=p.id.endsWith(".annual")?"year":"month";
   const trial=p.introTrialEligible===true;
   buy.disabled=busy;
   buy.textContent=trial?"Start 14-day free trial":"Subscribe";
   el("[data-sim-terms]").textContent=(trial?"14 days free, then ":"")+p.displayPrice+" per "+period+". Auto-renews until cancelled in Apple subscriptions.";
  }
  async function load(){
   try{
    const {products}=await store().products();
    for(const id of productIds){
     const p=products.find(x=>x.id===id&&x.displayPrice&&x.purchaseEnabled);
     if(!p)continue;
     const label=document.createElement("label");
     label.className="sim-plan";
     label.innerHTML='<input type="radio" name="sim-plan"><span class="sim-plan-copy"><strong></strong></span><span class="sim-plan-price"></span>';
     const input=label.querySelector("input");
     input.value=id;input.checked=!selected;input.onchange=()=>select(p);
     label.querySelector("strong").textContent=id.endsWith(".annual")?"Pro Annual":"Pro Monthly";
     label.querySelector(".sim-plan-price").textContent=p.displayPrice+(id.endsWith(".annual")?" / year":" / month");
     el(".sim-plan-options").append(label);
     if(!selected)select(p);
    }
    if(!selected)throw Error();
   }catch{buy.textContent="Plans unavailable";note.textContent="Apple could not load plans. Reopen to retry or restore an existing purchase."}
  }
  void load();
 });
 return true;
}
function goMore(){document.dispatchEvent(new CustomEvent("levelup:navigate",{detail:{page:"more"}}))}
export function openSubscriptionSettings(){
 if(!hasVerifiedPro())return openMembershipOffer();
 const label={founder:"Founding Member · Lifetime Pro",lifetime:"Lifetime Pro",referral:"Referral Pro",pro:"Level Up Pro"}[membershipMode()];
 showDialog("Membership",`<section class="sim-dialog-settings"><h2>${label}</h2><p>You have access to all Pro features.</p><button class="primary-btn" data-manage>Manage Apple subscriptions</button><button class="secondary-btn" data-restore>Restore Purchases</button><p role="status"></p></section>`,d=>{
  const note=d.querySelector("[role=status]");
  d.querySelector("[data-manage]").onclick=async()=>{try{await store().manage();await refreshVerifiedMembership();d.close();goMore()}catch{note.textContent="Open Settings → Apple Account → Subscriptions."}};
  d.querySelector("[data-restore]").onclick=async()=>{try{await restoreSubscription();note.textContent="Pro access confirmed."}catch(e){note.textContent=e.message}};
 });
}
export function compactProLock(feature){ensureGlassStyle();const button=document.createElement("button");button.type="button";button.className="sim-upgrade-pill sim-compact-pro";button.innerHTML=lockIcon+"<span>Upgrade to</span><b>PRO</b>";button.style.cssText="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:46px;margin:8px 0";button.onclick=()=>openProPreview(feature);return button;}
export function renderLockedFeature(feature){ensureGlassStyle();return '<section class="sim-glass-wrap">'+demoPreview(feature)+glassCard(feature)+'</section>';}

function lockedRoutineTitle(action) {
  if (!isSimulatedLocked()) return "";
  if (action === "smart") return "Smart Build";
  if (action === "import") return "Import Routine";
  return "";
}

export function routineLockLabel(action) {
  if (!lockedRoutineTitle(action)) return "";
  return ' <b style="font-size:10px;white-space:nowrap">' +
    lockIcon.replace("<svg ", '<svg style="width:12px;height:12px;vertical-align:middle" ') +
    ' PRO</b>';
}

export function showRoutineLock(action) {
  const title = lockedRoutineTitle(action);
  if (!title) return false;
  const copy = action === "smart"
    ? "Build a personalized program around your goals and equipment."
    : "Turn a pasted routine or saved video into an editable workout plan.";
  showDialog(title, '<section class="sim-dialog-settings"><h2>'+title+'</h2><p>'+copy+
    '</p><div class="sim-glass-wrap"><div class="sim-glass-preview" aria-hidden="true" inert>'+
    '<h3>Day 1 · Upper body</h3><p>Bench press · 3 × 8</p><p>Dumbbell row · 3 × 10</p>'+
    '</div>'+glassCard()+'</div></section>', dialog => {
      dialog.querySelector("[data-sim-preview]").onclick = () => {
        dialog.close();
        openProPreview();
      };
    });
  return true;
}
