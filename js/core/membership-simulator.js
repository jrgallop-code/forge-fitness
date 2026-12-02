// Local, opt-in iOS UI simulation only. Never use for real subscription authorization.
const modes = { off:"Off — normal access", free:"Free", trial:"Pro trial — 14 days", pro:"Pro", founder:"Pro — Founding Member", expired:"Expired Pro" };
let mode="off";
export const simulatorAvailable=()=>window.Capacitor?.getPlatform?.()==="ios";
export const membershipMode=()=>mode;
export const isSimulatedLocked=()=>simulatorAvailable()&&["free","expired"].includes(mode);
const lockIcon='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
const features={"Sets per week":"Explore weekly completed sets by muscle group and compare training volume.","Muscle recovery":"View estimated recovery by muscle group to inform your training schedule.","Program Builder":"Generate a personalized training program based on your goals, schedule, equipment and priority muscles.","Muscle strength details":"Explore individual muscle trends and exercise contributions.","PDF reports":"Export your detailed monthly performance report."};
const glassCSS = `
.sim-glass-wrap{position:relative;isolation:isolate;min-height:300px;display:grid;align-items:center;overflow:hidden;border-radius:20px;margin:10px 0}
.sim-glass-preview{grid-area:1/1;filter:blur(7px);opacity:.48;pointer-events:none;user-select:none;overflow:hidden;min-height:300px;max-height:560px}
.sim-glass-card{grid-area:1/1;z-index:1;justify-self:center;width:min(92%,400px);box-sizing:border-box;text-align:center;padding:22px 16px;border-radius:20px;border:1px solid color-mix(in srgb,currentColor 22%,transparent);background:color-mix(in srgb,var(--card-bg,Canvas) 84%,transparent);box-shadow:0 12px 32px #0002; margin:24px 0;color:var(--text,CanvasText)}
.sim-glass-card h3{margin:12px 0 8px}.sim-glass-card p{margin:8px 0 14px}.sim-glass-card .primary-btn{width:100%}.sim-lock-icon{display:inline-flex;align-items:center;justify-content:center;width:48px;height:48px;border:1px solid var(--accent);border-radius:14px;color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent)}.sim-pro-label{display:block;color:var(--accent);font-size:11px;letter-spacing:.1em;font-weight:700;margin-top:8px}.sim-glass-card small{display:block;margin-top:10px}.sim-glass-card ul{text-align:left;margin:12px auto 18px;padding-left:22px;font-size:13px;line-height:1.7}.sim-locked-dashboard .dashboard-muscle-figure-stage{filter:blur(5px);opacity:.55}.sim-locked-dashboard .dashboard-muscle-status{filter:blur(4px)}.sim-locked-dashboard .dashboard-muscle-link{color:var(--accent)}
#membership-simulator-dialog::backdrop{background:#0007;backdrop-filter:blur(5px)}
`;
function ensureGlassStyle(){if(document.getElementById("sim-glass-style"))return;const style=document.createElement("style");style.id="sim-glass-style";style.textContent=glassCSS;document.head.append(style);}
const benefitLines={"Sets per week":["Weekly volume by muscle","Compare training distribution","Plan balanced sessions"],"Muscle recovery":["Estimated recovery by muscle","Review recent training demand","Plan your next session"],"Program Builder":["Personalized training split","Equipment and muscle priorities","Structured weekly programming"],"Muscle strength details":["Muscle-specific strength trends","Historical comparisons","Exercise contributions"],"PDF reports":["Detailed performance report","Training and nutrition summaries","Save or share a PDF"]};
function glassCard(feature,trial=false){return '<div class="sim-glass-card"><span class="sim-lock-icon">'+lockIcon+'</span><span class="sim-pro-label">LEVEL UP PRO</span><h3>Unlock '+feature+'</h3><p>'+features[feature]+'</p><ul>'+benefitLines[feature].map(x=>'<li>'+x+'</li>').join("")+'</ul>'+(trial?'<p>$5.99 CAD/month or $44.99 CAD/year</p>':'')+'<button type="button" class="primary-btn" '+(trial?'data-sim-trial':'data-sim-preview')+'>Try Pro Free for 14 Days</button><small>Simulation only · No charges</small></div>';}
function demoPreview(feature){return '<div class="sim-glass-preview" inert aria-hidden="true"><div class="section-card"><h3>'+feature+'</h3><p>Illustrative preview</p>'+[72,48,85,64,39].map((n,i)=>'<div style="margin:20px 0"><strong>'+["Overview","Training","Progress","Analysis","History"][i]+'</strong><div style="height:12px;border-radius:8px;background:var(--accent);width:'+n+'%;margin:8px 0"></div></div>').join("")+'</div></div>';}
export function applyGlassLock(root,feature,previewMarkup){
 if(!root||!isSimulatedLocked()||root.querySelector(":scope > .sim-glass-wrap"))return;
 ensureGlassStyle();
 const preview=document.createElement("div");preview.className="sim-glass-preview";preview.inert=true;preview.setAttribute("aria-hidden","true");
 if(previewMarkup!==undefined)preview.innerHTML=previewMarkup;else while(root.firstChild)preview.append(root.firstChild);
 const shell=document.createElement("section");shell.className="sim-glass-wrap";shell.append(preview);shell.insertAdjacentHTML("beforeend",glassCard(feature));root.replaceChildren(shell);shell.querySelector("[data-sim-preview]").onclick=()=>openProPreview(feature);
}
function showDialog(title,markup,bind){
 ensureGlassStyle();
 const old=document.getElementById("membership-simulator-dialog");if(old)old.remove();
 const d=document.createElement("dialog");d.id="membership-simulator-dialog";
 Object.assign(d.style,{width:"min(90vw,420px)",maxHeight:"80vh",overflow:"auto",border:"1px solid var(--border, #888)",borderRadius:"18px",padding:"20px",background:"var(--card-bg, Canvas)",color:"var(--text, CanvasText)",boxSizing:"border-box"});
 d.innerHTML='<section><button type="button" class="secondary-btn" data-sim-close>Close</button><p class="eyebrow">MEMBERSHIP SIMULATION · NO CHARGES</p><h2>'+title+'</h2>'+markup+'</section>';
 document.body.append(d);d.addEventListener("close",()=>d.remove(),{once:true});d.querySelector("[data-sim-close]").onclick=()=>d.close();bind?.(d);d.showModal();
}
export function openMembershipSimulator(){
 if(!simulatorAvailable())return;
 showDialog("Membership Simulator",'<p>Choose a test membership. This is local to this app session; no account, billing or fitness data is changed.</p><div style="display:grid;gap:10px">'+Object.entries(modes).map(([k,v])=>'<button class="'+(mode===k?"primary-btn":"secondary-btn")+'" type="button" data-sim-mode="'+k+'">'+v+(mode===k?" ✓":"")+'</button>').join("")+'</div>',d=>d.querySelectorAll("[data-sim-mode]").forEach(b=>b.onclick=()=>{mode=b.dataset.simMode;d.close();document.dispatchEvent(new CustomEvent("levelup:navigate",{detail:{page:"more"}}));}));
}
export function openProPreview(feature){
 if(!isSimulatedLocked())return;
 showDialog(feature,'<div class="sim-glass-wrap">'+demoPreview(feature)+glassCard(feature,true)+'</div>',d=>d.querySelector("[data-sim-trial]").onclick=()=>{mode="trial";d.close();document.dispatchEvent(new CustomEvent("levelup:navigate",{detail:{page:"more"}}));});
}
export function renderLockedFeature(feature){ensureGlassStyle();return '<section class="sim-glass-wrap">'+demoPreview(feature)+glassCard(feature)+'</section>';}
