
const median = values => [...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
const average = values => values.reduce((a,b)=>a+b,0)/values.length;
export function collectMuscleStrength(sessions, classify) {
 const tracks = new Map();
 for (const session of sessions) {
  const date = String(session.date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
  for (const ex of session.exercises || []) {
   if (!ex.exerciseId || ex.trackingType === "notes" || ex.supersetId || ex.supersetGroupId || ex.isSuperset) continue;
   const info = classify(ex);
   if (!info?.groups?.length) continue;
   for (const set of ex.sets || []) {
    const type = String(set.type || set.setType || "").toLowerCase();
    const w = Number(set.weight), reps = Number(set.reps);
    if (set.completed === false || set.isWarmup || set.warmup || /warm|drop|super/.test(type) || set.supersetId || set.isSuperset || set.dropSets?.length || !Number.isFinite(w) || w <= 0 || !Number.isInteger(reps) || reps < 1 || reps > 10 || (set.rir != null && set.rir !== "" && Number(set.rir)>3)) continue;
    const machine = set.equipmentProfileId || ex.equipmentProfileId || "default";
    const key = JSON.stringify([ex.exerciseId,machine]);
    if (!tracks.has(key)) tracks.set(key,{id:ex.exerciseId,name:info.name, machine:machine === "default" ? "" : (set.equipmentProfileName || ex.equipmentProfileName || machine),groups:info.groups, days:new Map()});
    const t = tracks.get(key), v = reps===1 ? w : w*(1+reps/30);
    t.days.set(date,Math.max(t.days.get(date)||0,v));
   }
  }
 }
 return [...tracks.values()].map(t=>({...t,records:[...t.days].sort((a,b)=>a[0].localeCompare(b[0]))}));
}
export function muscleStrengthRange(tracks,start,end) {
 const groups = new Map();
 for (const t of tracks) {
  const records=t.records.filter(([d])=>d>=start && d<=end);
  if(records.length<6) continue;
  const baseline=median(records.slice(0,3).map(r=>r[1]));
  const current=median(records.slice(-3).map(r=>r[1]));
  const last=records.at(-1)[0];
  if ((Date.parse(end)-Date.parse(last))/86400000>42) continue;
  for(const group of t.groups) {
   if(!groups.has(group)) groups.set(group,[]);
   groups.get(group).push({...t,records,baseline,current,change:100*(current/baseline-1)});
  }
 }
 return [...groups].map(([name,tracks])=>{
  const byExercise=new Map();
  for(const t of tracks) {if(!byExercise.has(t.id))byExercise.set(t.id,[]);byExercise.get(t.id).push(t);}
  const count=byExercise.size;
  const dates=[...new Set(tracks.flatMap(t=>t.records.slice(2).map(r=>r[0])))].sort();
  const points=dates.flatMap(date=>{
   const values=[];
   for(const variants of byExercise.values()){
    const v=variants.map(t=>{const r=t.records.filter(x=>x[0]<=date);return r.length>=3?100*median(r.slice(-3).map(x=>x[1]))/t.baseline:null;});
    if(v.some(x=>x===null))return [];
    values.push(average(v));
   }
   return [{date,value:average(values),exerciseCount:count}];
  });
  const change=average([...byExercise.values()].map(v=>average(v.map(t=>t.change))));
  return {name,count,tracks,points,change:count>=2?change:null};
 }).sort((a,b)=>a.name.localeCompare(b.name));
}
