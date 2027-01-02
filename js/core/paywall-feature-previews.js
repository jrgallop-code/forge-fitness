import { detailedBodyMarkup } from "./detailed-anatomy.js?v=body-test-2";
// Illustrative previews of Level Up's actual feature UI. No personal logs or live metrics.
const chart=(kind)=>{const strength=kind==="strength";const points=strength?"5,49 16,42 27,42 38,34 49,36 60,23 71,23 82,14 93,14 105,7":"5,22 16,35 27,48 38,26 49,31 60,32 71,32 82,12 93,40 105,22";return '<svg class="sim-mini-graph" viewBox="0 0 110 56" aria-hidden="true"><path d="M4 10H106M4 28H106M4 48H106" stroke="currentColor" stroke-opacity=".18" fill="none" stroke-dasharray="3 3"/>'+(strength?'<path d="M4 49H106" stroke="#87919e" stroke-dasharray="3 3"/>':'<polygon points="'+points+' 105,54 5,54" fill="#3989ef" opacity=".16"/>')+'<polyline points="'+points+'" stroke="#3888f4" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'+points.split(" ").map(p=>{const [x,y]=p.split(",");return '<circle cx="'+x+'" cy="'+y+'" r="1.8" fill="#3888f4"/>';}).join("")+'</svg>';};
const anatomy=(recovery=false)=>'<div class="sim-mini-anatomy">'+["front","back"].map(side=>detailedBodyMarkup("male",side,"sim-mini-body",side+" example muscle map",muscle=>["Chest","Shoulders","Biceps","Quads","Back","Rear Delts"].includes(muscle)?'fill="'+(recovery?"#5889cf":"#55a2ff")+'"':null)).join("")+'</div>';
const mini=(title,body)=>'<div class="sim-mini-ui"><b class="sim-mini-title">'+title+'</b>'+body+'</div>';
export function paywallFeatureVisual(kind){
 switch(kind){
  case "program":return mini("Your program",'<div class="sim-mini-routine"><span>Push</span><small>5 exercises</small><i>✓</i></div><div class="sim-mini-routine"><span>Pull</span><small>6 exercises</small><i>✓</i></div><div class="sim-mini-routine"><span>Legs</span><small>5 exercises</small><i>✓</i></div>');
  case "muscle":return mini("Muscle strength",'<span class="sim-mini-metric">Strength index</span>'+chart("strength"));
  case "volume":return mini("Sets per muscle",anatomy(false)+'<div class="sim-mini-range"><i></i><i></i><i></i><i></i></div>');
  case "recovery":return mini("Muscle recovery",'<div class="sim-mini-recovery-bar"></div>'+anatomy(true));
  case "nutrition":return mini("Expenditure trend",'<span class="sim-mini-metric">Daily estimate</span>'+chart("expenditure"));
  case "checkins":return mini("Weekly check-in",'<div class="sim-mini-routine"><span>Food logs</span><i>✓</i></div><div class="sim-mini-routine"><span>Weight trend</span><i>✓</i></div><div class="sim-mini-progress"><i></i></div>');
  case "premium":return '<div class="sim-mini-covers"><img src="assets/program-covers/covers/strength-big-three.webp" alt="" decoding="async"><img src="assets/program-covers/covers/strength-iron-foundations.webp" alt="" decoding="async"><span>PRO</span></div>';
  case "support":return '<div class="sim-mini-heart" aria-hidden="true">♥</div>';
  default:return "";
 }
}
