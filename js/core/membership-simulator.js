// Local, opt-in iOS UI simulation only. Never use for real subscription authorization.
const modes = { off:"Off — normal access", free:"Free", trial:"Pro trial — 14 days", pro:"Pro", founder:"Pro — Founding Member", expired:"Expired Pro" };
let mode="off";
export const simulatorAvailable=()=>window.Capacitor?.getPlatform?.()==="ios";
export const membershipMode=()=>mode;
export const isSimulatedLocked=()=>simulatorAvailable()&&["free","expired"].includes(mode);
const lockIcon='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
const features={"Program Builder":"Generate a personalized training program based on your goals, schedule, equipment and priority muscles.","Muscle strength details":"Explore individual muscle trends and exercise contributions.","PDF reports":"Export your detailed monthly performance report."};
function showDialog(title,markup,bind){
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
 showDialog(feature,'<div style="color:var(--accent)">'+lockIcon+' LEVEL UP PRO</div><p>'+features[feature]+'</p><p><strong>14 days free</strong></p><p>$5.99 CAD/month or $44.99 CAD/year</p><button class="primary-btn" type="button" data-sim-trial>Simulate 14-day trial</button><p>Preview only. No purchase or renewal will occur.</p>',d=>d.querySelector("[data-sim-trial]").onclick=()=>{mode="trial";d.close();document.dispatchEvent(new CustomEvent("levelup:navigate",{detail:{page:"more"}}));});
}
export function renderLockedFeature(feature){return '<section class="section-card"><p class="eyebrow">LEVEL UP PRO</p><div style="color:var(--accent)">'+lockIcon+'</div><h2>'+feature+'</h2><p>'+features[feature]+'</p><button type="button" class="primary-btn" data-sim-preview>Try Pro free for 14 days</button><p class="analytics-note">Simulation only · No charges</p></section>';}
