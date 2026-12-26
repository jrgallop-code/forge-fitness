// Read-only feature demonstration. No storage, analytics, or live workout calls.
import { paywallFeatureVisual } from "../core/paywall-feature-previews.js";
const labels={strength:"Strength",recovery:"Recovery",logger:"Workout log",nutrition:"Nutrition"};
const graph=(long)=>{const points=long?"4,82 28,72 52,75 76,52 100,57 124,35 148,26 172,10":"4,76 45,58 88,61 130,30 172,10";return '<svg viewBox="0 0 180 92" class="ob-demo-chart" role="img" aria-label="Example strength progression"><path d="M4 18H176M4 45H176M4 72H176" stroke="currentColor" stroke-opacity=".18" stroke-dasharray="3 4"/><polyline points="'+points+'" fill="none" stroke="#3888f4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'+points.split(" ").map(p=>{const [x,y]=p.split(",");return '<circle cx="'+x+'" cy="'+y+'" r="3" fill="#3888f4"/>'}).join("")+'</svg>'};
function panel(tab,state={}){
 if(tab==="strength"){const long=state.range!=="4";return '<div class="ob-demo-head"><div><small>Example strength trend</small><strong>+'+(long?"18":"6")+'%</strong></div><div class="ob-demo-controls"><button type="button" data-ob-demo-range="4" aria-pressed="'+!long+'">4W</button><button type="button" data-ob-demo-range="12" aria-pressed="'+long+'">12W</button></div></div>'+graph(long)+'<small>Explore how strength changes over time.</small>';}
 if(tab==="recovery"){const back=state.side==="back";return '<div class="ob-demo-head"><strong>Estimated recovery</strong><div class="ob-demo-controls"><button type="button" data-ob-demo-side="front" aria-pressed="'+!back+'">Front</button><button type="button" data-ob-demo-side="back" aria-pressed="'+back+'">Back</button></div></div><div class="ob-demo-anatomy '+(back?"ob-demo-back":"ob-demo-front")+'">'+paywallFeatureVisual("recovery")+'</div><small>See which muscle groups have recovered.</small>';}
 if(tab==="nutrition")return paywallFeatureVisual("nutrition")+'<small>See how estimated energy expenditure can change with logged data.</small>';
 const done=Boolean(state.done);return '<div class="ob-demo-head"><strong>Bench press</strong><small>Sample set</small></div><div class="ob-demo-logger"><span>Set 1</span><b>60 lb × 10</b><button type="button" data-ob-demo-set aria-pressed="'+done+'">'+(done?"✓ Done":"Mark complete")+'</button></div><small role="status">'+(done?"Sample set completed. Nothing was saved.":"Try logging a set without changing your workout.")+'</small>';
}
export function renderOnboardingFeatureDemo({training,nutrition}){
 const tabs=[...(training?["strength","recovery","logger"]:[]),...(nutrition?["nutrition"]:[])];if(!tabs.length)return "";
 return '<section class="ob-feature-demo" data-ob-demo data-demo-tab="'+tabs[0]+'"><h3>Try Level Up</h3><p>Interactive example · sample data, not saved.</p><div class="ob-demo-controls" aria-label="Example features">'+tabs.map((tab,i)=>'<button type="button" data-ob-demo-tab="'+tab+'" aria-pressed="'+(i===0)+'">'+labels[tab]+'</button>').join("")+'</div><div class="ob-demo-panel" data-ob-demo-panel>'+panel(tabs[0])+'</div><small>Some features require Pro.</small></section>';
}
export function handleOnboardingDemoAction(button){
 const root=button.closest("[data-ob-demo]");if(!root)return false;
 const tab=button.dataset.obDemoTab;if(tab&&Object.hasOwn(labels,tab)){root.dataset.demoTab=tab;root.querySelectorAll("[data-ob-demo-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.obDemoTab===tab)));root.querySelector("[data-ob-demo-panel]").innerHTML=panel(tab);return true;}
 const current=root.dataset.demoTab,range=button.dataset.obDemoRange,side=button.dataset.obDemoSide,done=button.hasAttribute("data-ob-demo-set");
 if(range||side||done){const next=panel(current,{range,side,done:done&&button.getAttribute("aria-pressed")!=="true"});root.querySelector("[data-ob-demo-panel]").innerHTML=next;const selector=range?'[data-ob-demo-range="'+range+'"]':side?'[data-ob-demo-side="'+side+'"]':'[data-ob-demo-set]';root.querySelector(selector)?.focus();return true;}
 return true;
}
