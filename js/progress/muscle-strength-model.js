
const median = values => {const a=[...values].sort((a,b)=>a-b);const i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2;};
const average = values => values.reduce((a,b)=>a+b,0)/values.length;
export function collectMuscleStrength(sessions, classify) {
 const tracks = new Map();
 for (const session of sessions) {
  const date = String(session.date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
  for (const ex of session.exercises || []) {
   if (!ex.exerciseId || ex.trackingType === "notes" || ex.supersetId || ex.supersetGroupId || ex.supersetGroup || ex.isSuperset) continue;
   const info = classify(ex);
   if (!info?.groups?.length) continue;
   for (const set of ex.sets || []) {
    const type = String(set.type || set.setType || "").toLowerCase();
    const w = Number(set.weight), reps = Number(set.reps);
    if (set.isWarmup || set.warmup || /warm|drop|super/.test(type) || set.supersetId || set.isSuperset || set.dropSets?.length || !Number.isFinite(w) || w <= 0 || !Number.isInteger(reps) || reps < 1 || reps > 15 || (set.rir != null && set.rir !== "" && Number(set.rir)>4)) continue;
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
  if(records.length<2) continue;
  const sample=Math.min(3,Math.floor(records.length/2));
  const baseline=median(records.slice(0,sample).map(r=>r[1]));
  const current=median(records.slice(-sample).map(r=>r[1]));
  const last=records.at(-1)[0];
  const stale=(Date.parse(end)-Date.parse(last))/86400000>42;
  for(const group of t.groups) {
   if(!groups.has(group)) groups.set(group,[]);
   groups.get(group).push({...t,records,baseline,current,sample,stale,change:100*(current/baseline-1)});
  }
 }
 return [...groups].map(([name,tracks])=>{
  const byExercise=new Map();
  for(const t of tracks) {if(!byExercise.has(t.id))byExercise.set(t.id,[]);byExercise.get(t.id).push(t);}
  const count=byExercise.size;
  // Link changes only within matching exercise/machine tracks. New tracks
  // establish their own baseline without changing the existing index level.
  const dates=[...new Set(tracks.flatMap(t=>t.records.map(r=>r[0])))].sort();
  const events=new Map();
  for(const variants of byExercise.values()) for(const t of variants) {
   let previous;
   for(let i=0;i<t.records.length;i++){
    const [date]=t.records[i];
    const value=median(t.records.slice(Math.max(0,i-t.sample+1),i+1).map(r=>r[1]));
    if(previous!==undefined){
     if(!events.has(date))events.set(date,new Map());
     const byId=events.get(date);
     if(!byId.has(t.id))byId.set(t.id,[]);
     byId.get(t.id).push(value/previous);
    }
    previous=value;
   }
  }
  let index=100;
  const established=new Set();
  const firstDates=new Map();
  for(const t of tracks){const d=t.records[0][0];if(!firstDates.has(d))firstDates.set(d,[]);firstDates.get(d).push(t.id);}
  const points=dates.map(date=>{
   const changes=events.get(date);
   if(changes?.size && established.size)index*=Math.exp([...changes.values()].reduce((sum,v)=>sum+average(v.map(Math.log)),0)/established.size);
   for(const id of firstDates.get(date)||[])established.add(id);
   return {date,value:index,exerciseCount:established.size};
  });
  const change=index-100;
  return {name,count,tracks,points,change,confidence:count>=2 && tracks.every(t=>t.sample===3 && !t.stale)?"Higher":count>=2?"Moderate":"Preliminary",stale:tracks.every(t=>t.stale)};
 }).sort((a,b)=>a.name.localeCompare(b.name));
}
