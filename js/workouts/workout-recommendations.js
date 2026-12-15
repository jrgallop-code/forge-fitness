// Local recommendation ranking; never alters the searchable catalogue.
const lower=x=>String(x??"").toLowerCase().trim();
const words=x=>lower(x).replace(/[-_]/g," ");
const audienceMap={"busy-dad":"male","parenthood-dad-strength":"male","parenthood-strong-mama":"female","the-booty-maker":"female","glute-foundations":"female","pro-femme-fortis":"female","pro-glute-goddess":"female"};
export function audience(plan){
 const declared=lower(plan.targetAudience||plan.audience);
 if(["male","men","dad","dads"].includes(declared))return "male";
 if(["female","women","mom","moms"].includes(declared))return "female";
 if(audienceMap[plan.id])return audienceMap[plan.id];
 const title=words(plan.id)+" "+words(plan.name);
 const description=lower(plan.description);
 if(/\b(dads?|fathers?|men|male)\b/.test(title)||/\b(?:for|designed for|created for|aimed at) (?:men|males|dads|fathers)\b/.test(description))return "male";
 if(/\b(moms?|mums?|mamas?|mothers?|women|female)\b/.test(title)||/\b(?:for|designed for|created for|aimed at) (?:women|females|moms|mothers)\b/.test(description))return "female";
 return "all";
}
const isParent=p=>/\b(parenthood|parents?|dads?|fathers?|moms?|mums?|mamas?|mothers?)\b/.test(words(p.id)+" "+words(p.name)+" "+words(p.collection));
const normalizeEquipment=x=>{const v=lower(x);if(/bodyweight|body weight|no equipment/.test(v))return "bodyweight";if(/dumbbell/.test(v))return "dumbbells";if(/barbell/.test(v))return "barbell";if(/machine/.test(v))return "machine";if(/cable/.test(v))return "cable";return v;};
const muscle=x=>lower(x).replace(/^quadriceps$/,"quads").replace(/^abdominals$/,"abs").replace(/^gluteus.*$/,"glutes");
const available=p=>{if(p.trainingSetup==="full_gym"||p.equipment?.some(x=>lower(x)==="full gym"))return null;const list=p.equipment?.length?p.equipment:p.trainingSetup==="bodyweight"?["bodyweight"]:p.trainingSetup==="minimal"?["dumbbells","bodyweight"]:p.trainingSetup==="home_gym"?["dumbbells","barbell","bodyweight"]:null;return list?new Set([...list.map(normalizeEquipment),"bodyweight"]):null;};
const ids=p=>(p.days||[]).flatMap(d=>(d.exercises||[]).map(e=>e.id||e.exerciseId));
const minutes=p=>{const n=String(p.estimatedMinutes||p.durationMinutes||p.programDetails?.estimatedMinutes||"").match(/\d+/g)?.map(Number)||[];return n.length?Math.max(...n):0;};
const goalMatch=(p,goal)=>{const t=lower(p.trainingType||p.programDetails?.focus);if(!goal||goal==="any goal"||goal==="track_training")return 1;if(goal==="build_strength"||goal==="strength")return /strength|powerlift/.test(t)?1:/hypertrophy/.test(t)?.5:0;if(goal==="build_muscle"||goal==="hypertrophy"||goal==="maintain_muscle"||goal==="lose_fat_maintain_muscle")return /hypertrophy/.test(t)?1:/strength|hybrid/.test(t)?.5:0;return t.includes(goal)?1:0;};
export function createRecommendationEngine({exerciseFor=()=>null,seriesFor=p=>p.collection||"",tierFor=p=>p.accessTier||"free"}={}){
 const cache=new WeakMap();
 function metadata(p){if(cache.has(p))return cache.get(p);const exercises=ids(p);const groups=new Map();let total=0;
 for(const d of p.days||[])for(const e of d.exercises||[]){const m=muscle(exerciseFor(e.id||e.exerciseId)?.muscleGroup);const sets=Number(e.sets)||0;if(m&&sets>0){groups.set(m,(groups.get(m)||0)+sets);total+=sets;}}
 const data={audience:audience(p),parent:isParent(p),exercises,gear:exercises.map(id=>normalizeEquipment(exerciseFor(id)?.equipment)),groups,total,minutes:minutes(p),days:Number(p.daysPerWeek)||p.days?.length||0,series:seriesFor(p)||p.collection||"",tier:tierFor(p)};
 cache.set(p,data);return data;}
 function eligible(p,profile={}){const m=metadata(p),sex=lower(profile.sex);
 if(m.audience!=="all"&&m.audience!==sex)return false;
 if(m.parent&&profile.parentInterest!==true)return false;
 if(m.exercises.some(id=>(profile.excludedIds||[]).includes(id)))return false;
 const gear=available(profile);if(gear&&m.gear.some(g=>!g||!gear.has(g)))return false;
 return true;}
 function score(p,profile={}){const m=metadata(p),priorities=(profile.priorities||[]).map(muscle),goal=lower(profile.goal||profile.primaryGoal);
 const focus=priorities.length?priorities.reduce((s,g)=>s+Math.min(1,(m.groups.get(g)||0)/10),0)/priorities.length:1;
 const days=Number(profile.days)||0,duration=Number(profile.duration)||0;
 const level=lower(profile.level||({new:"beginner",intermediate:"intermediate",experienced:"intermediate",advanced:"advanced"})[profile.experience]);
 const pl=lower(p.level||p.difficulty||p.programDetails?.level);
 const levelScore=!level||level==="any level"||pl.includes(level)||/all levels/.test(pl)?1:level==="beginner"&&/advanced/.test(pl)?0:.4;
 const history=profile.savedIds||[];
 return 25*goalMatch(p,goal)+20*focus+15*(days?Math.max(0,1-Math.abs(m.days-days)/3):1)+15*levelScore+10*(duration?(m.minutes?Math.max(0,1-Math.max(0,m.minutes-duration)/duration):.5):1)+10+5*(history.includes(p.id)?1:.5);
 }
 function rank(plans,profile={},count=5){const seen=new Set();const rows=plans.filter(p=>p?.id&&!seen.has(p.id)&&seen.add(p.id)&&eligible(p,profile)).map(p=>({p,m:metadata(p),score:score(p,profile)})).filter(x=>x.score>=55).sort((a,b)=>b.score-a.score||String(a.p.id).localeCompare(String(b.p.id)));
 const selected=[],series=new Map();while(rows.length&&selected.length<count){let best=0,quality=-Infinity;for(let i=0;i<rows.length;i++){const x=rows[i],n=x.m.series?series.get(x.m.series)||0:0;const freeNeeded=profile.freeUser&&!selected.some(y=>y.m.tier==="free")&&rows.some(y=>y.m.tier==="free");const q=x.score-12*n+(freeNeeded&&x.m.tier==="free"?20:0);if(q>quality){quality=q;best=i;}}const x=rows.splice(best,1)[0];selected.push(x);if(x.m.series)series.set(x.m.series,(series.get(x.m.series)||0)+1);}
 return selected.map(x=>x.p);}
 return {rank,score,eligible};
}
