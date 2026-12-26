// Illustrative previews of Level Up's actual feature UI. No personal logs or live metrics.
const chart=(kind)=>{const strength=kind==="strength";const points=strength?"5,49 16,42 27,42 38,34 49,36 60,23 71,23 82,14 93,14 105,7":"5,22 16,35 27,48 38,26 49,31 60,32 71,32 82,12 93,40 105,22";return '<svg class="sim-mini-graph" viewBox="0 0 110 56" aria-hidden="true"><path d="M4 10H106M4 28H106M4 48H106" stroke="currentColor" stroke-opacity=".18" fill="none" stroke-dasharray="3 3"/>'+(strength?'<path d="M4 49H106" stroke="#87919e" stroke-dasharray="3 3"/>':'<polygon points="'+points+' 105,54 5,54" fill="#3989ef" opacity=".16"/>')+'<polyline points="'+points+'" stroke="#3888f4" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'+points.split(" ").map(p=>{const [x,y]=p.split(",");return '<circle cx="'+x+'" cy="'+y+'" r="1.8" fill="#3888f4"/>';}).join("")+'</svg>';};
const anatomy=(recovery=false)=>{const regionMap={front:["009","010","011","012","015","016","049","050","051","052"],back:["016","017","012","013","020","021","028","029","050","051"]};return '<div class="sim-mini-anatomy">'+["front","back"].map((side,i)=>{const asset="assets/recovery/"+side+"-view.svg";return '<svg viewBox="'+(i?"960 0 960 1920":"0 0 960 1920")+'" aria-hidden="true"><image href="'+asset+'" x="'+(i?960:0)+'" y="0" width="960" height="1920"/>'+regionMap[side].map((id,j)=>'<use href="'+asset+'#muscle_'+side+'_'+id+'" style="fill:'+(recovery?["#5889cf","#80a0c8","#8294af"][j%3]:["#55a2ff","#74cd8e","#f4a14f"][j%3])+';opacity:.9"/>').join("")+'</svg>';}).join("")+'</div>';};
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
