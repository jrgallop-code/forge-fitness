import catalog from './catalog.json' with {type:'json'};
const known=id=>typeof id==='string' && Object.hasOwn(catalog,id);
const int=(n,max)=>Number.isInteger(n)&&n>0&&n<=max;
export function plan(days){
 if(!Array.isArray(days)||!int(days.length,7))throw Error();
 return days.map((d,i)=>{
  if(!Array.isArray(d)||!int(d.length,12))throw Error();
  return ['Day '+(i+1),...d.map(({id,sets,low,high})=>{
   if(!known(id)||!int(sets,10)||!int(low,50)||!int(high,50)||low>high)throw Error();
   return catalog[id]+' - '+sets+'x'+low+'-'+high
  })].join('\n')
 }).join('\n\n')
}
export function history(row,now=Date.now()){
 if(!row)throw Error();
 let list=JSON.parse(row.payload).data.forge_workout_sessions;
 if(typeof list==='string')list=JSON.parse(list);
 if(!Array.isArray(list))throw Error();
 const sessions=[];
 for(const s of list){
  const t=Date.parse(s?.completedAt||s?.date);
  if(!(t<=now&&t>=now-28*86400000)||!Array.isArray(s.exercises))continue;
  let exercises=[];
  for(const e of s.exercises){
   if(!known(e?.exerciseId)||!Array.isArray(e.sets))continue;
   const sets=e.sets.filter(x=>x?.completed===true&&!x.warmup&&!x.isWarmup&&x.type!=='warmup'&&int(Number(x.reps),500)).map(x=>({reps:Number(x.reps),weight:typeof x.weight==='number'&&Number.isFinite(x.weight)?x.weight:null,unit:['kg','lb','lbs'].includes(x.unit)?x.unit:null}));
   if(sets.length)exercises.push({exercise:catalog[e.exerciseId],sets});
  }
  if(exercises.length)sessions.push({day:new Date(t).toISOString().slice(0,10),exercises});
 }
 return {backupUpdated:row.updated_at,sessions,coverage:'28 days, UTC, matched completed resistance sets only. Unknown units are null.'}
}
// Only dated totals and weight records; no food names or profile identity.
export function nutritionHistory(row,now=Date.now()){
 if(!row)throw Error();
 const data=JSON.parse(row.payload).data||{};
 const decode=x=>{try{return typeof x==='string'?JSON.parse(x):x}catch{return null}};
 const within=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Date.parse(d)>=now-56*86400000&&Date.parse(d)<=now;
 const number=x=>x!==null&&x!==undefined&&x!==''&&Number.isFinite(Number(x))&&Number(x)>=0?Number(x):null;
 const food=decode(data.level_up_food_log_v1)||{},complete=decode(data.level_up_food_log_complete_days_v1)||{};
 const days=Object.entries(food).filter(([d,v])=>within(d)&&Array.isArray(v)&&v.length).sort(([a],[b])=>a.localeCompare(b)).map(([date,items])=>{
 const totals={};for(const k of ['calories','protein','carbs','fat']){const vals=items.map(x=>number(x?.nutrition?.[k]));totals[k]=vals.every(v=>v!==null)?Math.round(vals.reduce((a,b)=>a+b,0)*10)/10:null}
 return {date,...totals,complete:complete[date]===true,pendingCount:items.filter(x=>x?.fatSecretPending===true).length}
 });
 const rawWeights=decode(data.forge_weight_entries);const weights=(Array.isArray(rawWeights)?rawWeights:[]).filter(x=>within(x?.date)&&number(x.weight)>0).map(x=>({date:x.date,weightLb:Number(x.weight)})).sort((a,b)=>a.date.localeCompare(b.date));
 return {backupUpdated:row.updated_at,days,weights,coverage:'56 days, cloud backup only; incomplete nutrition totals may be null. Weight entries use Level Up stored pounds.'}
}
export const scopes=['training.read','nutrition.read','drafts.write'];
export function check(a,env){
 if(!env.CALLBACK||a.redirectUri!==env.CALLBACK||new URL(a.redirectUri).origin!=='https://chatgpt.com'||a.responseType!=='code'||!a.state||a.codeChallengeMethod!=='S256'||!/^[A-Za-z0-9_-]{43}$/.test(a.codeChallenge)||a.resource!==env.ISSUER+'/mcp'||!a.scope.length||a.scope.some(x=>!scopes.includes(x)))throw Error()
}
export const definitions=[
 ['training_summary','training.read','Read the last 28 days of completed resistance sets only.',{}],
 ['nutrition_summary','nutrition.read','Read 56 days of daily nutrition totals and bodyweight from your own cloud backup.',{}],
 ['exercise_catalog','drafts.write','List exercise IDs for drafting.',{}],
 ['save_draft','drafts.write','Save an importable 7-day draft after user approval. Never activates it.',{days:{type:'array',minItems:1,maxItems:7,items:{type:'array',minItems:1,maxItems:12,items:{type:'object',required:['id','sets','low','high'],additionalProperties:false,properties:{id:{type:'string'},sets:{type:'integer'},low:{type:'integer'},high:{type:'integer'}}}}}}]
];
export async function call(db,props,name,args){
 const def=definitions.find(x=>x[0]===name);
 if(!props?.uid||!def||!props.scopes.includes(def[1])||Object.keys(args).some(k=>!(Object.hasOwn(def[3],k))))throw Error();
 if(name==='exercise_catalog')return catalog;
 if(name==='training_summary')return history(await db.prepare('SELECT payload, updated_at FROM backups WHERE user_id=?').bind(props.uid).first());
 if(name==='nutrition_summary')return nutritionHistory(await db.prepare('SELECT payload, updated_at FROM backups WHERE user_id=?').bind(props.uid).first());
 const body=plan(args.days);
 await db.prepare("INSERT INTO ai_drafts(user_id,body) VALUES (?,?) ON CONFLICT(user_id,body) DO UPDATE SET created=CURRENT_TIMESTAMP").bind(props.uid,body).run();
 return {status:'Draft saved for review',body}
}
