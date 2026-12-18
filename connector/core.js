import catalog from './catalog.json' with {type:'json'};
import meta from './exercise-meta.json' with {type:'json'};
const known=id=>typeof id==='string' && Object.hasOwn(catalog,id);
const int=(n,max)=>Number.isInteger(n)&&n>0&&n<=max;
export function plan(days){
 if(!Array.isArray(days)||!int(days.length,7))throw Error();
 return days.map((d,i)=>{
  if(!Array.isArray(d)||!int(d.length,12))throw Error();
  return ['Day '+(i+1),...d.map(({id,sets,low,high})=>{
   if(!known(id)||meta[id]?.trackingType==='duration'||meta[id]?.trackingType==='notes'||!int(sets,10)||!int(low,50)||!int(high,50)||low>high)throw Error();
   return catalog[id]+' - '+sets+'x'+low+'-'+high
  })].join('\n')
 }).join('\n\n')
}
const decode=x=>{try{return typeof x==='string'?JSON.parse(x):x}catch{return null}};
const number=x=>x!==null&&x!==undefined&&x!==''&&Number.isFinite(Number(x))&&Number(x)>=0?Number(x):null;
const validDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(Date.parse(x)).toISOString().slice(0,10)===x;
const selectedDays=x=>{if(x===undefined)return 60;if(![7,14,30,60].includes(x))throw Error('Choose 7, 14, 30 or 60 days');return x};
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
export function history(row,now=Date.now(),days=60){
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
export function nutritionHistory(row,now=Date.now(),days=60){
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
 {label:'Training overview',prompt:'Analyze my last 30 days of training and show my direct weekly sets by muscle group.'},
 {label:'Strength progress',prompt:'Compare my comparable lifts over the last 60 days. Keep machine and equipment variants separate.'},
 {label:'Weekly muscle volume',prompt:'Show my completed working sets for each muscle group in the last 7 days.'},
 {label:'Nutrition and weight',prompt:'Summarize my last 30 days of nutrition and weigh-ins. Clearly flag incomplete or unavailable nutrition.'},
 {label:'Training plan',prompt:'Build a four-day 35-minute program using Level Up exercises and show me a preview before saving.'}
];
export function previewPlan({title,days}){
 const body=plan(days);
 return {title:String(title||'Level Up workout plan').trim().slice(0,120),routines:days.map((d,i)=>({name:'Day '+(i+1),exercises:d.map(x=>({id:x.id,name:catalog[x.id],...x,muscleGroup:meta[x.id]?.muscleGroup||null,equipment:meta[x.id]?.equipment||null,imageUrl:meta[x.id]?.imageUrl||null})),workingSets:d.reduce((n,x)=>n+x.sets,0)})),body,status:'Preview only; not saved.'};
}
export const scopes=['training.read','nutrition.read','drafts.write'];
export function check(a,env){
 if(!env.CALLBACK||a.redirectUri!==env.CALLBACK||new URL(a.redirectUri).origin!=='https://chatgpt.com'||a.responseType!=='code'||!a.state||a.codeChallengeMethod!=='S256'||!/^[A-Za-z0-9_-]{43}$/.test(a.codeChallenge)||a.resource!==env.ISSUER+'/mcp'||!a.scope.length||a.scope.some(x=>!scopes.includes(x)))throw Error()
}
export const definitions=[
 ['training_summary','training.read','Read saved resistance workouts; default 60 days. Use 7, 14, 30 or 60 days; compare only comparable exercises.',{days:{type:'integer',enum:[7,14,30,60],default:60}}],
 ['nutrition_summary','nutrition.read','Read nutrition and bodyweight for 7, 14, 30 or 60 days (default 60). Do not infer missing nutrient values.',{days:{type:'integer',enum:[7,14,30,60],default:60}}],
 ['exercise_catalog','drafts.write','List exercise IDs for drafting.',{}],
 ['preview_plan','drafts.write','Preview an original Level Up exercise plan with thumbnails and working sets; does not save.',{title:{type:'string',maxLength:120},days:{type:'array',minItems:1,maxItems:7,items:{type:'array',minItems:1,maxItems:12,items:{type:'object',required:['id','sets','low','high'],additionalProperties:false,properties:{id:{type:'string'},sets:{type:'integer'},low:{type:'integer'},high:{type:'integer'}}}}}}],
 ['save_draft','drafts.write','Save an importable 7-day draft after user approval. Never activates it.',{days:{type:'array',minItems:1,maxItems:7,items:{type:'array',minItems:1,maxItems:12,items:{type:'object',required:['id','sets','low','high'],additionalProperties:false,properties:{id:{type:'string'},sets:{type:'integer'},low:{type:'integer'},high:{type:'integer'}}}}}}]
];
export async function call(db,props,name,args){
 const def=definitions.find(x=>x[0]===name);
 if(!props?.uid||!def||!props.scopes.includes(def[1])||Object.keys(args).some(k=>!(Object.hasOwn(def[3],k))))throw Error();
 if(name==='exercise_catalog')return catalog;
 if(name==='preview_plan')return previewPlan(args);
 if(name==='training_summary')return history(await db.prepare('SELECT payload, updated_at FROM backups WHERE user_id=?').bind(props.uid).first(),Date.now(),selectedDays(args.days));
 if(name==='nutrition_summary')return nutritionHistory(await db.prepare('SELECT payload, updated_at FROM backups WHERE user_id=?').bind(props.uid).first(),Date.now(),selectedDays(args.days));
 const body=plan(args.days);
 await db.prepare("INSERT INTO ai_drafts(user_id,body) VALUES (?,?) ON CONFLICT(user_id,body) DO UPDATE SET created=CURRENT_TIMESTAMP").bind(props.uid,body).run();
 return {status:'Draft saved for review',body}
}

