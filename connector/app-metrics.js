import {calculateVisibleWeightTrend} from './app-weight-trend.js';
import credits from './app-muscle-credits.json' with {type:'json'};
const isSummary=n=>n==='training_summary'||n==='nutrition_summary';
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const shift=(s,n)=>new Date(Date.parse(s)+n*86400000).toISOString().slice(0,10);
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const metricVersion='level-up-ios-smoothed-weight-and-muscle-guide-v1';
export function appMetrics(name,data,asOfDate){
 const end=validDate(asOfDate)?asOfDate:new Date().toISOString().slice(0,10),start=shift(end,-6);
 const inWindow=d=>validDate(d)&&d>=start&&d<=end;
 const common={metricVersion,window:{start,end,days:7,dateBasis:asOfDate?'requested local calendar date':'UTC calendar date; pass asOfDate for local app date'},backupUpdated:data.backupUpdated??null,source:'Existing authorized cloud backup; may not include all device data.'};
 if(name==='training_summary'&&Array.isArray(data.sessions)){
  const sessions=data.sessions.filter(s=>inWindow(s.day));const muscleCredits={},directSets={},unmatched=[];let workingSets=0;
  for(const s of sessions)for(const e of s.exercises||[]){
   const n=Array.isArray(e.sets)?e.sets.length:0;workingSets+=n;
   const map=Object.hasOwn(credits,e.exercise)?credits[e.exercise]:null;
   if(!map){unmatched.push({exercise:e.exercise,sets:n});continue;}
   for(const [m,c] of Object.entries(map)){muscleCredits[m]=(muscleCredits[m]||0)+n*c;if(c===1)directSets[m]=(directSets[m]||0)+n;}
  }
  return {...common,sessions:sessions.length,workingSets,muscleCredits,directSets,unmatched,coverage:'Matched resistance records only; primary 1.0, secondary 0.5; no claim of complete device volume. Do not treat missing sessions, sets, exercise identities, or unit/variant metadata as zero or equivalent. No cross-equipment or unknown-unit strength comparisons.'};
 }
 if(name==='nutrition_summary'&&Array.isArray(data.weights)&&Array.isArray(data.days)){
  const weights=data.weights.filter(w=>validDate(w.date)&&w.date<=end&&finite(w.weightLb)&&w.weightLb>0).map(w=>({date:w.date,weight:w.weightLb})).sort((a,b)=>a.date.localeCompare(b.date)),recent=weights.filter(w=>inWindow(w.date)),latest=weights.at(-1);
  const trend=calculateVisibleWeightTrend(weights,{endDate:latest?.date,allowFuture:true});
  const days=data.days.filter(d=>inWindow(d.date));const nutrition={loggedDays:days.length,averages:{},availableDays:{},missingDays:{}};
  for(const k of ['calories','protein','carbs','fat']){const known=days.filter(d=>finite(d[k]));nutrition.availableDays[k]=known.length;nutrition.missingDays[k]=7-known.length;nutrition.averages[k]=known.length===7?mean(known.map(d=>d[k])):null;}
  return {...common,weight:{latest:latest??null,sevenDayAverage:mean(recent.map(w=>w.weight)),weighIns:recent.length,trendWeight:trend.trendWeight,weeklyChangeLb:trend.weeklyChange,trendStatus:trend.status,trendLabel:trend.label,rateDays:trend.rateDays,windowStart:trend.windowStart??null,windowEnd:trend.windowEnd??null},nutrition,calculatedExpenditure:null,coverage:'App smoothed weight trend from available backup history; extra on-device history may affect precision. Nutrition averages require seven valid daily totals; missing values are never zero. App expenditure, targets, and goal status are not currently available.'};
 }
 return null;
}
export function makeMetricsWorker(active){
 return {...active,async fetch(req,env,ctx){
  if(req.method!=='POST'||new URL(req.url).pathname!=='/mcp')return active.fetch(req,env,ctx);
  let m;try{const input=await req.clone().text();if(input.length>32000)return active.fetch(req,env,ctx);m=JSON.parse(input)}catch{return active.fetch(req,env,ctx)}
  const name=m?.params?.name,list=m?.method==='tools/list',summary=m?.method==='tools/call'&&isSummary(name);
  if(!list&&!summary)return active.fetch(req,env,ctx);
  let asOfDate;
  if(summary&&Object.hasOwn(m.params.arguments||{},'asOfDate')){
   const args={...m.params.arguments};asOfDate=args.asOfDate;delete args.asOfDate;
   if(!validDate(asOfDate)||asOfDate>shift(new Date().toISOString().slice(0,10),1))return Response.json({jsonrpc:'2.0',id:m.id,error:{code:-32602,message:'Invalid local calendar date'}});
   // Only remove the validated presentation date; the original worker still checks account, scopes and all other parameters.
   const headers=new Headers(req.headers);headers.delete('content-length');req=new Request(req.url,{method:req.method,headers,body:JSON.stringify({...m,params:{...m.params,arguments:args}})});
  }
  const r=await active.fetch(req,env,ctx);if(!r.ok)return r;
  try{
   const x=await r.clone().json();if(!x?.result||x.result.isError)return r;
   if(list&&Array.isArray(x.result.tools)){
    for(const t of x.result.tools)if(isSummary(t.name)){
     t.description+=' Prefer returned appMetrics over independent estimates. When reporting the last seven days, pass the user’s local calendar date as asOfDate; explicitly disclose missing or incomplete coverage. Do not invent calculated expenditure or nutrition totals.';
     t.inputSchema={...t.inputSchema,properties:{...t.inputSchema?.properties,asOfDate:{type:'string',description:'User local calendar date YYYY-MM-DD; optional.'}}};
    }
   }else if(summary){
    const entry=x.result.content?.find(c=>c.type==='text');if(!entry)return r;
    const data=JSON.parse(entry.text);const metrics=appMetrics(name,data,asOfDate);if(!metrics)return r;
    const result={...data,appMetrics:metrics};entry.text=JSON.stringify(result);if(x.result.structuredContent)x.result.structuredContent=result;
   }else return r;
   const headers=new Headers(r.headers);headers.delete('content-length');headers.delete('content-encoding');headers.set('Cache-Control','no-store');
   return Response.json(x,{status:r.status,headers});
  }catch{return r;}
 }};
}
