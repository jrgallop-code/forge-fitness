// Local, opt-in iOS UI simulation only. Never use for real subscription authorization.
const modes = { off:"Off — normal access", free:"Free", trial:"Pro trial — 14 days", pro:"Pro", founder:"Pro — Founding Member", expired:"Expired Pro" };
let mode="off";
export const simulatorAvailable=()=>window.Capacitor?.getPlatform?.()==="ios";
export const membershipMode=()=>mode;
export const isSimulatedLocked=()=>simulatorAvailable()&&["free","expired"].includes(mode);
const lockIcon='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
const features={"Goal projections":"See your projected goal date and compare your actual trend with your target trajectory.","Calculated expenditure":"Unlock Level Up’s personalized expenditure estimate based on logged intake and weight trends.","Weekly check-ins":"Review your progress and receive personalized calorie guidance.","Sets per week":"Explore weekly completed sets by muscle group and compare training volume.","Muscle recovery":"View estimated recovery by muscle group to inform your training schedule.","Program Builder":"Generate a personalized training program based on your goals, schedule, equipment and priority muscles.","Muscle strength details":"Explore individual muscle trends and exercise contributions.","PDF reports":"Export your detailed monthly performance report."};
const glassCSS = `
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

`;
function ensureGlassStyle(){if(document.getElementById("sim-glass-style"))return;const style=document.createElement("style");style.id="sim-glass-style";style.textContent=glassCSS;document.head.append(style);}
const benefitLines={"Goal projections":["Projected goal date","Compare target and actual trajectory","Track your progress over time"],"Calculated expenditure":["Personalized energy expenditure","Historical trends and Expenditure Flux","Adaptive nutrition insights"],"Weekly check-ins":["Weekly progress review","Personalized calorie guidance","Review your goal progress"],"Sets per week":["Weekly volume by muscle","Compare training distribution","Plan balanced sessions"],"Muscle recovery":["Estimated recovery by muscle","Review recent training demand","Plan your next session"],"Program Builder":["Personalized training split","Equipment and muscle priorities","Structured weekly programming"],"Muscle strength details":["Muscle-specific strength trends","Historical comparisons","Exercise contributions"],"PDF reports":["Detailed performance report","Training and nutrition summaries","Save or share a PDF"]};
function glassCard(feature,trial=false){return '<div class="sim-glass-card"><span class="sim-lock-icon">'+lockIcon+'</span><span class="sim-pro-label">LEVEL UP PRO</span><h3>Unlock '+feature+'</h3><p>'+features[feature]+'</p><ul>'+benefitLines[feature].map(x=>'<li>'+x+'</li>').join("")+'</ul>'+(trial?'<p>$5.99 CAD/month or $44.99 CAD/year</p>':'')+'<button type="button" class="primary-btn" '+(trial?'data-sim-trial':'data-sim-preview')+'>Try Pro Free for 14 Days</button><small>Simulation only · No charges</small></div>';}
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
 document.body.append(d);d.addEventListener("close",()=>d.remove(),{once:true});d.querySelector("[data-sim-close]").onclick=()=>d.close();bind?.(d);d.showModal();
}
export function openMembershipSimulator(){
 if(!simulatorAvailable())return;
 showDialog("Membership Simulator",'<section class="sim-dialog-settings"><h2>Membership Simulator</h2><p>Choose a test membership. This is local to this app session; no account, billing or fitness data is changed.</p><div style="display:grid;gap:10px">'+Object.entries(modes).map(([k,v])=>'<button class="'+(mode===k?"primary-btn":"secondary-btn")+'" type="button" data-sim-mode="'+k+'">'+v+(mode===k?" ✓":"")+'</button>').join("")+'</div></section>',d=>d.querySelectorAll("[data-sim-mode]").forEach(b=>b.onclick=()=>{mode=b.dataset.simMode;d.close();document.dispatchEvent(new CustomEvent("levelup:navigate",{detail:{page:"more"}}));}));
}
export function openProPreview(feature){
 if(!isSimulatedLocked())return;
 const tick='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>';
 const markup='<section class="sim-paywall"><span class="sim-lock-icon">'+lockIcon+'</span><span class="sim-pro-label">LEVEL UP PRO</span><h2>Unlock '+feature+'</h2><p>'+features[feature]+'</p><div class="sim-paywall-benefits">'+benefitLines[feature].map(x=>'<div>'+tick+'<span>'+x+'</span></div>').join("")+'</div><div class="sim-plan-options" role="group" aria-label="Choose subscription"><label class="sim-plan"><input type="radio" name="sim-plan" value="annual" checked><span class="sim-plan-copy"><strong>Annual <span class="sim-plan-save">SAVE 37%</span></strong><small>$3.75 CAD/month equivalent</small></span><span class="sim-plan-price">$44.99/yr</span></label><label class="sim-plan"><input type="radio" name="sim-plan" value="monthly"><span class="sim-plan-copy"><strong>Monthly</strong><small>Billed monthly in CAD</small></span><span class="sim-plan-price">$5.99/mo</span></label></div><button type="button" class="primary-btn" data-sim-trial>Start 14-day free trial</button><p class="sim-trial-terms" data-sim-terms>14 days free, then $44.99 CAD/year.</p><button type="button" class="sim-continue" data-sim-continue>Continue with Free</button><p class="sim-test-note">Simulation only · No charges or renewal</p></section>';
 showDialog("Level Up Pro",markup,d=>{
 d.querySelectorAll('input[name="sim-plan"]').forEach(input=>input.onchange=()=>{d.querySelector("[data-sim-terms]").textContent=input.value==="annual"?"14 days free, then $44.99 CAD/year.":"14 days free, then $5.99 CAD/month.";});
 d.querySelector("[data-sim-continue]").onclick=()=>d.close();
 d.querySelector("[data-sim-trial]").onclick=()=>{mode="trial";d.close();document.dispatchEvent(new CustomEvent("levelup:navigate",{detail:{page:"more"}}));};
 });
}
export function compactProLock(feature){ensureGlassStyle();const button=document.createElement("button");button.type="button";button.className="secondary-btn sim-compact-pro";button.innerHTML=lockIcon+"<span>"+feature+" · Unlock Pro</span>";button.style.cssText="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:46px;margin:8px 0";button.onclick=()=>openProPreview(feature);return button;}
export function renderLockedFeature(feature){ensureGlassStyle();return '<section class="sim-glass-wrap">'+demoPreview(feature)+glassCard(feature)+'</section>';}
