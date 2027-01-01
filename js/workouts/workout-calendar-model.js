// Date-only values are local calendar dates, not UTC instants.
export const ART_KEYS = ["push","pull","legs","upper","arms","core","full","cardio","recovery"];
export const ART_LABELS = {push:"Push",pull:"Pull",legs:"Lower body",upper:"Upper body",arms:"Arms",core:"Core",full:"Full body",cardio:"Cardio",recovery:"Recovery"};
export const WEEKDAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
export const dateKey = (date = new Date()) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
export const parseDate = key => new Date(key+"T12:00:00");
export function shiftDate(key, days) { const d=parseDate(key); d.setDate(d.getDate()+days); return dateKey(d); }
export function weekDates(key) { const start=shiftDate(key,-parseDate(key).getDay()); return Array.from({length:7},(_,i)=>shiftDate(start,i)); }
export function monthDates(key) {
    const d=parseDate(key); d.setDate(1);
    const first=dateKey(d), start=weekDates(first)[0];
    const total=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
    return Array.from({length:Math.ceil((d.getDay()+total)/7)*7},(_,i)=>shiftDate(start,i));
}
export function shiftMonth(key, delta) {
    const d=parseDate(key); const day=d.getDate(); d.setDate(1); d.setMonth(d.getMonth()+delta);
    d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate())); return dateKey(d);
}
function group(value) {
    const s=String(value||"").toLowerCase();
    if (/cardio|aerobic/.test(s)) return "cardio";
    if (/quad|hamstring|glute|calf|calves|adductor|abductor|hip|leg|tibialis/.test(s)) return "legs";
    if (/abdominal|\babs\b|core|oblique/.test(s)) return "core";
    if (/tricep/.test(s)) return "triceps";
    if (/bicep|forearm|brachialis/.test(s)) return "biceps";
    if (/rear delt/.test(s)) return "pull";
    if (/chest|pectoral|shoulder|delt/.test(s)) return "push";
    if (/back|lat\b|lats|trapezius|erector|rhomboid|trap/.test(s)) return "pull";
    return null;
}
function workingSets(exercise, completed) {
    if (Array.isArray(exercise.sets)) {
        return exercise.sets.filter(set=>set && !/warm.?up/i.test(String(set.type||set.setType||"")) && !set.isWarmup && (!completed || (set.completed !== false && set.isCompleted !== false))).length;
    }
    const n=Number(exercise.sets ?? exercise.targetSets ?? exercise.defaultSets);
    return Number.isFinite(n)&&n>0?n:1;
}
// Only direct/primary muscle credit is used, so a press is not mislabeled as arms.
export function workoutArt(exercises, lookup=()=>null, {completed=false}={}) {
    const scores={push:0,pull:0,biceps:0,triceps:0,legs:0,core:0,cardio:0};
    for (const ex of Array.isArray(exercises)?exercises:[]) {
        if (!ex) continue;
        const def=lookup(ex.exerciseId||ex.id)||ex;
        const count=workingSets(ex,completed);
        if (!count) continue;
        const explicit=def.muscleGroup||ex.muscleGroup||def.primaryMuscleGroup||ex.primaryMuscleGroup;
        const cardio=/cardio/i.test(String(def.type||""))||group(explicit)==="cardio";
        const raw=def.primaryMuscles||def.primaryMuscleGroups||explicit;
        const groups=cardio?["cardio"]:[...new Set((Array.isArray(raw)?raw:[raw]).map(group).filter(Boolean))];
        groups.forEach(g=>{scores[g]+=count/groups.length;});
    }
    const {push,pull,biceps,triceps,legs,core,cardio}=scores;
    const arms=biceps+triceps, upper=push+pull+arms, strength=upper+legs+core;
    if (cardio>0&&cardio>=strength) return "cardio";
    if (!strength) return "full";
    if (upper>=strength*.25&&legs>=strength*.25) return "full";
    if (legs>=strength*.5) return "legs";
    if (core>=strength*.5) return "core";
    if (arms>=strength*.5) return "arms";
    if (upper>0) {
        const p=push+triceps, q=pull+biceps;
        if (p>=upper*.7) return "push";
        if (q>=upper*.7) return "pull";
        return "upper";
    }
    return "full";
}
function effectiveDate(schedule) {
    if (schedule?.effectiveFrom) return schedule.effectiveFrom;
    const date=new Date(schedule?.updatedAt||"");
    return Number.isFinite(date.getTime())?dateKey(date):null;
}
export function scheduledDay(date,schedule,plan) {
    const exception=schedule?.exceptions?.[date];
    if (!schedule||!plan||String(schedule.planId)!==String(plan.id)) return {dayIndex:null,kind:"unscheduled"};
    // Dated exceptions take precedence; never infer regular history before the
    // current weekly assignment was created/last edited.
    const start=effectiveDate(schedule);
    if (!exception&&(!start?date<dateKey():date<start)) return {dayIndex:null,kind:"unscheduled"};
    const index=exception?exception.dayIndex:schedule.weekly?.[parseDate(date).getDay()];
    if (exception?.status==="skipped") return {dayIndex:null,kind:"skipped"};
    if (exception?.status==="moved"&&index==null) return {dayIndex:null,kind:"moved"};
    if (index!=null&&Number.isInteger(Number(index))&&plan.days?.[Number(index)]) return {dayIndex:Number(index),kind:"scheduled"};
    return {dayIndex:null,kind:"rest"};
}
export function calendarDay(date,schedule,plan,sessions=[],today=dateKey()) {
    const {dayIndex,kind}=scheduledDay(date,schedule,plan);
    const completed=sessions.filter(s=>s?.date===date&&s.status!=="in_progress");
    const matching=dayIndex!=null&&completed.some(s=>String(s.planId)===String(plan?.id)&&s.trainingDayIndex!=null&&Number(s.trainingDayIndex)===dayIndex);
    const pending=dayIndex!=null&&!matching;
    const state=completed.length?"completed":kind==="scheduled"&&date<today?"unlogged":kind;
    return {date,dayIndex,kind,state,completed,pending,day:dayIndex==null?null:plan.days[dayIndex]};
}
export function withWeeklySchedule(previous,planId,weekly,today=dateKey()) {
    const same=String(previous?.planId)===String(planId);
    const changed=!same||WEEKDAYS.some((_,i)=>(previous?.weekly?.[i]??null)!==(weekly[i]??null));
    return {...(same?previous:{}),planId,weekly,exceptions:same?{...previous.exceptions}:{},source:"manual",
        effectiveFrom:changed?today:effectiveDate(previous)||today,updatedAt:new Date().toISOString()};
}
export function editDate(schedule,date,dayIndex,today=dateKey()) {
    if (!schedule||date<today) return null;
    const next={...schedule,exceptions:{...schedule.exceptions}};
    if (dayIndex==="restore") delete next.exceptions[date];
    else next.exceptions[date]={status:dayIndex==null?"skipped":"assigned",dayIndex};
    return next;
}
export function moveDate(schedule,plan,sessions,from,to,today=dateKey()) {
    if (!schedule||from<today||to<today||from===to) return null;
    const source=calendarDay(from,schedule,plan,sessions,today), target=calendarDay(to,schedule,plan,sessions,today);
    if (!source.pending||source.completed.length||target.pending||target.completed.length) return null;
    return {...schedule,exceptions:{...schedule.exceptions,[from]:{status:"moved",dayIndex:null},[to]:{status:"moved",dayIndex:source.dayIndex}}};
}
