import {PROMPTS_URI,PROMPTS_HTML} from './prompts-ui.js';
export function coachActions(prompts){
 const names=new Set((Array.isArray(prompts)?prompts:[]).map(p=>p.label));
 const training=names.has('Training overview')||names.has('Weekly muscle volume'),nutrition=names.has('Nutrition and weight'),builder=names.has('Training plan');
 const actions=[];
 if(training||nutrition)actions.push({label:'Progress',title:'Analyze my progress',subtitle:'View the latest seven-day app-published metrics',mark:'↗',prompt:training&&nutrition?'Use the combined Level Up analysis_snapshot tool if available, otherwise retrieve my latest training and nutrition summaries. Display the app-published seven-day values and weight trend verbatim, including dates and units. Do not recalculate or fill missing values.':training?'Retrieve my latest Level Up seven-day training summary and show the app-published Sets by Muscle values verbatim.':'Retrieve my latest Level Up nutrition and weight summary; display the app-published values verbatim.'});
 if(builder)actions.push({label:'Workout',title:'Build me a workout',subtitle:'Create a single session and preview it before saving',mark:'+',prompt:'Build a single hypertrophy workout for me. Ask about equipment or muscle focus if needed. Search the Level Up built-in exercise catalogue and use build_workout with a title and description. Show a preview before saving; only save on approval.'});
 if(nutrition)actions.push({label:'Nutrition and weight',title:'Review my nutrition',subtitle:'Calories, macro averages and weight trends',mark:'◉',prompt:'Retrieve my latest Level Up app-published seven-day calorie and macro breakdown and weight trend. Show the returned app values, dates and units exactly; report any missing fields as unavailable.'});
 if(training)actions.push({label:'Weekly muscle volume',title:'Assess my training',subtitle:'Sets by muscle using Level Up’s own credits',mark:'≋',prompt:'Retrieve my Level Up app-published seven-day training summary and show the exact Sets by Muscle rows, dates and primary/secondary credits. Do not independently calculate strength metrics, scores or totals.'});
 if(builder)actions.push({label:'Training plan',title:'Build a training program',subtitle:'Plan multiple training days with built-in exercises',mark:'▦',prompt:'Build a four-day 35-minute hypertrophy program. Search the built-in Level Up exercise database, use build_workout with a specific title and description, and preview before saving. Never invent exercises or save without approval.'});
 return actions;
}
export function makeCoachHomeWorker(active){
 return {...active,async fetch(req,env,ctx){
  if(req.method!=='POST'||new URL(req.url).pathname!=='/mcp')return active.fetch(req,env,ctx);
  let m;try{m=await req.clone().json()}catch{return active.fetch(req,env,ctx)}
  const menu=m?.method==='tools/call'&&m?.params?.name==='analysis_options',list=m?.method==='tools/list',resource=m?.method==='resources/read'&&m?.params?.uri===PROMPTS_URI;
  if(!menu&&!list&&!resource)return active.fetch(req,env,ctx);
  const r=await active.fetch(req,env,ctx);if(!r.ok)return r;
  try{
   const x=await r.clone().json();if(!x?.result||x.result.isError)return r;
   if(menu){
    const entry=x.result.content?.find(c=>c.type==='text');const old=x.result.structuredContent??(entry&&JSON.parse(entry.text));
    if(!Array.isArray(old?.prompts))return r;
    const data={prompts:coachActions(old.prompts)};
    x.result.structuredContent=data;if(entry)entry.text=JSON.stringify(data);
   }else if(list){
    const tool=x.result.tools?.find(t=>t.name==='analysis_options');
    if(!tool)return r;tool.description='Open the branded Level Up AI Coach welcome page with available progress, nutrition and workout actions. Use when a user opens Level Up, asks for the coach home, or wants to see available options.';
   }else if(resource){
    const content=x.result.contents?.find(c=>c.uri===PROMPTS_URI);
    if(!content)return r;content.text=PROMPTS_HTML;
   }
   const h=new Headers(r.headers);h.delete('content-length');h.delete('content-encoding');h.set('Cache-Control','no-store');return Response.json(x,{status:r.status,headers:h});
  }catch{return r;}
 }};
}
