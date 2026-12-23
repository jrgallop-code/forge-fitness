import {publishedMetricResponse} from './published-metric-response.js';
import {draftMetadata,encodeDraftMetadata} from './draft-metadata.js';
import catalog from './catalog.json' with {type:'json'};
import meta from './exercise-meta.json' with {type:'json'};
const known=id=>typeof id==='string' && Object.hasOwn(catalog,id);
const int=(n,max)=>Number.isInteger(n)&&n>0&&n<=max;
export const canBuild=id=>known(id)&&Object.hasOwn(meta,id)&&!id.startsWith('custom-')&&meta[id].trackingType==='reps';
const builderCatalog=Object.fromEntries(Object.entries(catalog).filter(([id])=>canBuild(id)));
export function searchExercises({query='',muscleGroup='',equipment='',limit=30}={}){
 if(typeof query!=='string'||typeof muscleGroup!=='string'||typeof equipment!=='string'||query.length>120||muscleGroup.length>80||equipment.length>80||!int(limit,100))throw Error('Invalid search criteria');
 const norm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const words=norm(query).split(' ').filter(Boolean);
 const items=Object.entries(builderCatalog).filter(([id,name])=>{
  const m=meta[id],hay=norm([id,name,m.muscleGroup,m.equipment].join(' '));
  return words.every(x=>hay.includes(x))&&(!muscleGroup||norm(m.muscleGroup)===norm(muscleGroup))&&(!equipment||norm(m.equipment)===norm(equipment));
 }).map(([id,name])=>({id,name,muscleGroup:meta[id].muscleGroup,equipment:meta[id].equipment,imageUrl:meta[id].imageUrl||null}));
 return {total:items.length,exercises:items.slice(0,limit),coverage:'Built-in rep-based Level Up exercises only. Custom exercises are not supported.'};
}
export function plan(days){
 if(!Array.isArray(days)||!int(days.length,7))throw Error();
 return days.map((d,i)=>{
  if(!Array.isArray(d)||!int(d.length,12))throw Error();
  return ['Day '+(i+1),...d.map(item=>{
   if(!item||typeof item!=='object'||Array.isArray(item)||Object.keys(item).some(k=>!['id','sets','low','high'].includes(k)))throw Error('Invalid exercise entry');
   const {id,sets,low,high}=item;
   if(!canBuild(id)||!int(sets,10)||!int(low,50)||!int(high,50)||low>high)throw Error('Select a built-in rep-based Level Up exercise and valid set/rep targets.');
   return catalog[id]+' - '+sets+'x'+low+'-'+high
  })].join('\n')
 }).join('\n\n')
}
const decode=x=>{try{return typeof x==='string'?JSON.parse(x):x}catch{return null}};
const number=x=>x!==null&&x!==undefined&&x!==''&&Number.isFinite(Number(x))&&Number(x)>=0?Number(x):null;
const validDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(Date.parse(x)).toISOString().slice(0,10)===x;
const selectedDays=x=>{if(x===undefined)return 7;if(![7,14,30,60].includes(x))throw Error('Choose 7, 14, 30 or 60 days');return x};
function windowFor(days,now){const end=new Date(now).toISOString().slice(0,10);const start=new Date(Date.parse(end)-(days-1)*86400000).toISOString().slice(0,10);return {start,end,days,contains:d=>validDate(d)&&d>=start&&d<=end}}
const workoutDay=s=>validDate(s?.date)?s.date:typeof s?.date==='string'&&validDate(s.date.slice(0,10))?s.date.slice(0,10):typeof s?.completedAt==='string'&&validDate(s.completedAt.slice(0,10))?s.completedAt.slice(0,10):null;
function cleanSet(s){
 if(!s||s.completed===false||s.warmup||s.isWarmup||s.type==='warmup')return null;
 const reps=number(s.reps),seconds=number(s.durationSeconds);
 if(!(reps>0||seconds>0))return null;
 // Level Up's workout logger persists canonical pounds even if the display uses kg.
 const weight=number(s.weight);
 const drops=(Array.isArray(s.dropSets)?s.dropSets:[]).filter(d=>number(d?.reps)>0&&d.completed!==false).map(d=>({reps:Number(d.reps),weight:number(d.weight),unit:'lb'}));
 return {reps:reps>0?reps:null,weight,unit:weight===null?null:'lb',...(seconds>0?{durationSeconds:seconds}:{}),...(drops.length?{dropSets:drops}:{}),...(number(s.rir)!==null?{rir:number(s.rir)}:{})};
}
export function history(row,now=Date.now(),days=7){
 if(!row)throw Error('No backup');
 const list=decode(JSON.parse(row.payload).data?.forge_workout_sessions);
 if(!Array.isArray(list))throw Error('Workout records unavailable');
 const w=windowFor(selectedDays(days),now),sessions=[];let unmatched=0,unnamed=0,excludedSets=0;
 for(const s of list){
  const day=workoutDay(s);if(!w.contains(day)||!Array.isArray(s.exercises))continue;
  const exercises=[];
  for(const e of s.exercises){
   if(!Array.isArray(e?.sets))continue;
   const id=String(e.exerciseId||e.id||'');const m=meta[id];const name=known(id)?catalog[id]:String(e.name||e.exerciseName||'').trim().slice(0,160);
   if(!known(id))unmatched++;
   // Keep unmatched records, including custom exercises; do not invent a catalogue match.
   if(!name)unnamed++;
   const sets=e.sets.map(cleanSet).filter(Boolean);excludedSets+=e.sets.length-sets.length;
   if(sets.length)exercises.push({exerciseId:id||null,exercise:name||'Unidentified exercise',equipment:e.equipment||m?.equipment||null,muscleGroup:e.muscleGroup||m?.muscleGroup||null,equipmentProfile:e.equipmentProfileName||null,catalogueMatched:known(id),sets});
  }
  // Keep empty workouts as coverage evidence instead of silently removing them.
  sessions.push({day,sessionId:s.id||null,name:typeof s.trainingDayName==='string'?s.trainingDayName.slice(0,120):null,exercises});
 }
 sessions.sort((a,b)=>a.day.localeCompare(b.day));
 return {backupUpdated:row.updated_at,range:{start:w.start,end:w.end,days:w.days},sessions,quality:{sessions:sessions.length,workingSets:sessions.reduce((n,s)=>n+s.exercises.reduce((n,e)=>n+e.sets.length,0),0),unmatchedExercises:unmatched,unnamedExercises:unnamed,excludedSets},coverage:'Saved workout sessions; logged local date preferred. Canonical lifting weights in lb. Warmups and explicitly incomplete sets excluded; drops shown separately. Cardio/circuit logs not included.'};
}
export function nutritionHistory(row,now=Date.now(),days=7){
 if(!row)throw Error('No backup');
 const data=JSON.parse(row.payload).data||{},w=windowFor(selectedDays(days),now);
 const food=decode(data.level_up_food_log_v1)||{},complete=decode(data.level_up_food_log_complete_days_v1)||{};
 const rows=Object.entries(food).filter(([d,v])=>w.contains(d)&&Array.isArray(v)&&v.length).sort(([a],[b])=>a.localeCompare(b)).map(([date,items])=>{
  const totals={},partial={},missing={};for(const k of ['calories','protein','carbs','fat']){
   const vals=items.map(x=>number(x?.nutrition?.[k]));const known=vals.filter(v=>v!==null);missing[k]=vals.length-known.length;partial[k]=known.length?Math.round(known.reduce((a,b)=>a+b,0)*10)/10:null;totals[k]=missing[k]===0?partial[k]:null;
  }
  const providerMissing=items.filter(x=>(x?.source==='fatsecret'||x?.fatSecretFoodId)&&(!x.nutrition||x.fatSecretPending)).length;
  return {date,...totals,loggedComplete:complete[date]===true,complete:complete[date]===true&&!Object.values(missing).some(Boolean),missing,knownSubtotal:partial,providerMissing,entries:items.length};
 });
 const rawWeights=decode(data.forge_weight_entries);const weights=(Array.isArray(rawWeights)?rawWeights:[]).filter(x=>w.contains(x?.date)&&number(x.weight)>0).map(x=>({date:x.date,weightLb:Number(x.weight)})).sort((a,b)=>a.date.localeCompare(b.date));
 return {backupUpdated:row.updated_at,range:{start:w.start,end:w.end,days:w.days},days:rows,weights,quality:{nutritionDays:rows.length,completeCaloriesDays:rows.filter(x=>x.calories!==null).length,providerMissingEntries:rows.reduce((n,x)=>n+x.providerMissing,0)},coverage:'Cloud backup only. Missing nutrition is not zero. FatSecret reference-only records require a permitted aggregate source; no external food lookups performed.'}
}
export const analysisPrompts=[
 {label:'Training overview',prompt:'Retrieve my latest app-published seven-day training summary. Display Sets by Muscle exactly as returned, including dates and units.'},
 {label:'Strength progress',prompt:'Compare my comparable lifts over the last 60 days. Keep machine and equipment variants separate.'},
 {label:'Weekly muscle volume',prompt:'Show my completed working sets for each muscle group in the last 7 days.'},
 {label:'Nutrition and weight',prompt:'Retrieve my latest app-published seven-day nutrition and weight summary. Show the exact returned values; flag missing data.'},
 {label:'Training plan',prompt:'Build a four-day 35-minute program. Search the built-in Level Up exercise database first, then build and preview the workout. Do not invent exercises or save without my approval.'}
];
export function previewPlan({title,description,days}){
 const body=plan(days);
 const metadata=draftMetadata({title,description,days});
 return {...metadata,draft:{days,...metadata},routines:days.map((d,i)=>({name:'Day '+(i+1),exercises:d.map(x=>({id:x.id,name:catalog[x.id],...x,muscleGroup:meta[x.id]?.muscleGroup||null,equipment:meta[x.id]?.equipment||null,imageUrl:meta[x.id]?.imageUrl||null})),workingSets:d.reduce((n,x)=>n+x.sets,0)})),body,status:'Preview only; not saved.'};
}
export const scopes=['training.read','nutrition.read','drafts.write'];
export function check(a,env){
 if(!env.CALLBACK||a.redirectUri!==env.CALLBACK||new URL(a.redirectUri).origin!=='https://chatgpt.com'||a.responseType!=='code'||!a.state||a.codeChallengeMethod!=='S256'||!/^[A-Za-z0-9_-]{43}$/.test(a.codeChallenge)||a.resource!==env.ISSUER+'/mcp'||!a.scope.length||a.scope.some(x=>!scopes.includes(x)))throw Error()
}
export const definitions=[
 ['analysis_snapshot','training.read','Retrieve one latest app-published progress snapshot containing training, nutrition and bodyweight. Requires both read permissions. Use once for a combined progress review; reuse the returned values for follow-up questions unless the user requests refreshed data. Never reconstruct missing values.',{}],
 ['training_summary','training.read','Default: exact app-published seven-day training metrics. Use 14, 30 or 60 days only when explicitly requested for raw historical workout records; do not substitute raw totals for published metrics.',{days:{type:'integer',enum:[7,14,30,60],default:7}}],
 ['nutrition_summary','nutrition.read','Default: exact app-published seven-day nutrition and weight metrics. Use 14, 30 or 60 days only for explicitly requested historical records. Do not infer missing nutrient values.',{days:{type:'integer',enum:[7,14,30,60],default:7}}],
 ['exercise_catalog','drafts.write','List only supported built-in rep-based Level Up exercise IDs and names for workout construction. Never invent IDs or create custom exercises.',{}],
 ['search_exercises','drafts.write','Search the validated built-in Level Up workout exercise database by name, muscle group or equipment. Use only these exercise IDs when building a workout. Optional filters; equipment and muscle group must match the catalog values.',{query:{type:'string',maxLength:120},muscleGroup:{type:'string',maxLength:80},equipment:{type:'string',maxLength:80},limit:{type:'integer',minimum:1,maximum:100,default:30}}],
 ['build_workout','drafts.write','Build and preview a Level Up workout plan from exact built-in exercise IDs returned by search_exercises or exercise_catalog. Use user goals, days, equipment, time and experience to choose sets and rep ranges. This does not save or activate. Never use a custom or guessed exercise ID. Always write a concise, specific 1–2 sentence description of the goal, muscle focus and training structure. Include duration only when requested.',{title:{type:'string',maxLength:120},description:{type:'string',maxLength:1000},days:{type:'array',minItems:1,maxItems:7,items:{type:'array',minItems:1,maxItems:12,items:{type:'object',required:['id','sets','low','high'],additionalProperties:false,properties:{id:{type:'string'},sets:{type:'integer'},low:{type:'integer'},high:{type:'integer'}}}}}}],
 ['save_draft','drafts.write','Save an importable 7-day draft after user approval. Pass the approved title and description from the preview draft. Never activates it.',{title:{type:'string',maxLength:120},description:{type:'string',maxLength:1000},days:{type:'array',minItems:1,maxItems:7,items:{type:'array',minItems:1,maxItems:12,items:{type:'object',required:['id','sets','low','high'],additionalProperties:false,properties:{id:{type:'string'},sets:{type:'integer'},low:{type:'integer'},high:{type:'integer'}}}}}}]
];
definitions.push(['preview_plan','drafts.write','Compatibility alias for build_workout; preview only, no save.',definitions.find(d=>d[0]==='build_workout')[3]]);
export async function call(db,props,name,args){
 const def=definitions.find(x=>x[0]===name);
 if(!props?.uid||!def||!props.scopes.includes(def[1])||Object.keys(args).some(k=>!(Object.hasOwn(def[3],k))))throw Error();
 if(name==='analysis_snapshot'){
  if(!props.scopes.includes('nutrition.read'))throw Error('Both read permissions required');
  const row=await db.prepare('SELECT payload, updated_at FROM backups WHERE user_id=?').bind(props.uid).first();
  if(!row)throw Error('No backup');
  return publishedMetricResponse(row,name);
 }
 if(name==='exercise_catalog')return builderCatalog;
 if(name==='search_exercises')return searchExercises(args);
 if(name==='preview_plan'||name==='build_workout')return previewPlan(args);
 if(name==='training_summary'||name==='nutrition_summary'){
  const days=selectedDays(args.days);
  const row=await db.prepare('SELECT payload, updated_at FROM backups WHERE user_id=?').bind(props.uid).first();
  if(!row)throw Error('No backup');
  if(days===7)return publishedMetricResponse(row,name);
  return name==='training_summary'?history(row,Date.now(),days):nutritionHistory(row,Date.now(),days);
 }
 const body=plan(args.days);
 await db.prepare("INSERT INTO ai_drafts(user_id,body) VALUES (?,?) ON CONFLICT(user_id,body) DO UPDATE SET created=CURRENT_TIMESTAMP").bind(props.uid,encodeDraftMetadata(body,draftMetadata(args,false))).run();
 return {status:'Draft saved for review',body,...draftMetadata(args,false)}
}

