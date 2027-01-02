import { sessionMatchesRoutineDay } from './routine-day-identity.js';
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
export const MAX_REPEAT_WEEKS = 52;
const findPlan=(plans,id)=>(Array.isArray(plans)?plans:[plans]).find(p=>p&&id!=null&&String(p.id)===String(id));
const validDate=key=>typeof key==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(key)&&Number.isFinite(parseDate(key).getTime())&&dateKey(parseDate(key))===key;
const emptyOccurrence=kind=>({dayIndex:null,kind,plan:null,planId:null,time:null,seriesId:null,source:null});
export function scheduledDay(date,schedule,plans) {
    if (!schedule) return emptyOccurrence("unscheduled");
    const exception=schedule.exceptions?.[date];
    if (exception?.status==="skipped"||exception?.status==="cleared") return emptyOccurrence("skipped");
    if (exception?.status==="moved"&&exception.dayIndex==null) return emptyOccurrence("moved");
    const weekday=parseDate(date).getDay();
    const start=effectiveDate(schedule);
    if (!exception&&(!start?date<dateKey():date<start)) return emptyOccurrence("unscheduled");
    // The old repeating plan stays authoritative unless a dated appointment
    // overrides it. Stop rules are inclusive and leave prior weeks untouched.
    if(!exception&&schedule.weeklyEnds?.[weekday]&&date>=schedule.weeklyEnds[weekday]) return emptyOccurrence("rest");
    const planId=exception?.planId??schedule.planId;
    const plan=findPlan(plans,planId);
    const index=exception?exception.dayIndex:schedule.weekly?.[weekday];
    if(index!=null&&Number.isInteger(Number(index))&&plan?.days?.[Number(index)]) return {
        dayIndex:Number(index),kind:"scheduled",plan,planId:plan.id,
        time:/^([01]\d|2[0-3]):[0-5]\d$/.test(exception?.time||"")?exception.time:null,
        seriesId:exception?.seriesId||null,seriesWeeks:exception?.seriesWeeks||1,
        source:exception?"appointment":"weekly"
    };
    return emptyOccurrence("rest");
}
export function calendarDay(date,schedule,plans,sessions=[],today=dateKey()) {
    const occurrence=scheduledDay(date,schedule,plans);
    const {dayIndex,kind,plan}=occurrence;
    const completed=sessions.filter(s=>s?.date===date&&s.status!=="in_progress");
    const matching=dayIndex!=null&&completed.some(s=>sessionMatchesRoutineDay(s,plan,dayIndex));
    const pending=dayIndex!=null&&!matching;
    const state=completed.length?"completed":kind==="scheduled"&&date<today?"unlogged":kind;
    return {...occurrence,date,state,completed,pending,matched:matching,day:dayIndex==null?null:plan.days[dayIndex]};
}
export function withWeeklySchedule(previous,planId,weekly,today=dateKey()) {
    const same=String(previous?.planId)===String(planId);
    const changed=!same||WEEKDAYS.some((_,i)=>(previous?.weekly?.[i]??null)!==(weekly[i]??null));
    const explicit=Object.fromEntries(Object.entries(previous?.exceptions||{}).filter(([,v])=>v?.planId!=null));
    return {...(same?previous:{}),planId,weekly,exceptions:same?{...previous.exceptions}:explicit,source:"manual",
        effectiveFrom:changed?today:effectiveDate(previous)||today,updatedAt:new Date().toISOString()};
}
export function editDate(schedule,date,dayIndex,today=dateKey()) {
    if (!schedule||date<today) return null;
    const next={...schedule,exceptions:{...schedule.exceptions}};
    if (dayIndex==="restore") delete next.exceptions[date];
    else next.exceptions[date]={status:dayIndex==null?"skipped":"assigned",dayIndex};
    return next;
}
export function moveDate(schedule,plans,sessions,from,to,today=dateKey()) {
    if (!schedule||from<today||to<today||from===to) return null;
    const source=calendarDay(from,schedule,plans,sessions,today), target=calendarDay(to,schedule,plans,sessions,today);
    if (!source.pending||source.completed.length||target.pending||target.completed.length) return null;
    const original=schedule.exceptions?.[from];
    const destination={status:"moved",dayIndex:source.dayIndex,...(original?.planId!=null?{planId:source.planId,time:source.time}:{}),...(source.seriesId?{seriesId:source.seriesId,seriesWeeks:source.seriesWeeks}:{})};
    return {...schedule,exceptions:{...schedule.exceptions,[from]:{status:"moved",dayIndex:null},[to]:destination}};
}
function editableSchedule(schedule,today) {
    return {...(schedule||{planId:null,weekly:{},effectiveFrom:today}),source:"manual",effectiveFrom:effectiveDate(schedule)||today,exceptions:{...schedule?.exceptions},weeklyEnds:{...schedule?.weeklyEnds},updatedAt:new Date().toISOString()};
}
function completedOn(sessions,date) {
    return sessions.some(s=>s?.date===date&&s.status!=="in_progress");
}
// Remove only the selected occurrence, or the uncompleted portion of its
// series. Tombstones suppress the previous weekly template on those dates.
export function removeScheduledWorkout(schedule,plans,sessions,date,scope="one",today=dateKey()) {
    if(!schedule||!validDate(date)||date<today) return null;
    const event=scheduledDay(date,schedule,plans);
    if(event.dayIndex==null||completedOn(sessions,date)) return null;
    const next=editableSchedule(schedule,today);
    if(scope==="future"&&event.source==="weekly") {
        const weekday=parseDate(date).getDay();
        next.weeklyEnds[weekday]=date;
    }
    if(scope==="future"&&event.seriesId) {
        for(const [key,value] of Object.entries(next.exceptions)) {
            if(key>=date&&value?.seriesId===event.seriesId&&!completedOn(sessions,key)) next.exceptions[key]={status:"cleared",dayIndex:null};
        }
    }
    next.exceptions[date]={status:"cleared",dayIndex:null};
    return next;
}
// A repeat is a bounded collection of local dates, not an unbounded background
// task. Save atomically: when a date is occupied, leave all old data intact.
export function saveScheduledWorkout(schedule,plans,sessions,draft,today=dateKey()) {
    const {date,planId,dayIndex,time=null,weeks=1,originalDate=null,scope="one",seriesId}=draft;
    const plan=findPlan(plans,planId), n=Number(dayIndex);
    if(!validDate(date)||date<today||!plan?.days?.[n]||dayIndex==null||!Number.isInteger(n)||!Number.isInteger(weeks)||weeks<1||weeks>MAX_REPEAT_WEEKS
       ||(time!==null&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) return {error:"Choose a valid workout, date, time and repeat duration."};
    let next=editableSchedule(schedule,today);
    const existing=originalDate?scheduledDay(originalDate,schedule,plans):null;
    if(originalDate) {
        if(!existing||existing.dayIndex==null||originalDate<today||completedOn(sessions,originalDate)) return {error:"This workout can no longer be edited."};
        next=removeScheduledWorkout(schedule,plans,sessions,originalDate,scope,today);
        if(!next)return {error:"This workout can no longer be edited."};
    }
    const dates=Array.from({length:weeks},(_,i)=>shiftDate(date,i*7));
    const conflicts=dates.filter(key=>completedOn(sessions,key)||scheduledDay(key,next,plans).dayIndex!=null);
    if(conflicts.length)return {conflicts,error:"Some dates already have workouts."};
    const id=weeks>1?(seriesId||"series-"+date+"-"+String(planId)+"-"+n+"-"+Date.now()):null;
    for(const key of dates) next.exceptions[key]={status:"assigned",planId:plan.id,dayIndex:n,time,seriesId:id,seriesWeeks:weeks};
    return {schedule:next,dates};
}

// Build one local index rather than scanning the entire training history
// separately for every day in the horizontal date strip or bulk-clear action.
export function indexCompletedSessions(sessions=[]) {
    const byDate=new Map();
    for(const session of sessions) {
        if(!session?.date||session.status==="in_progress")continue;
        if(!byDate.has(session.date))byDate.set(session.date,[]);
        byDate.get(session.date).push(session);
    }
    return byDate;
}

// Retire all future recurrence rules without erasing their historical
// assignments. Keep matching completed occurrences as snapshots and never
// write to workout history or the user's routine library.
export function clearFutureSchedule(schedule,plans,sessions=[],today=dateKey()) {
    if(!validDate(today))return null;
    const next=editableSchedule(schedule,today);
    const completed=indexCompletedSessions(sessions);
    const keep={};
    for(const [date,records] of completed) {
        if(date<today||!validDate(date))continue;
        const occurrence=calendarDay(date,schedule,plans,records,today);
        if(occurrence.matched)keep[date]={
            ...schedule?.exceptions?.[date],status:"assigned",planId:occurrence.planId,
            dayIndex:occurrence.dayIndex,time:occurrence.time,
            seriesId:occurrence.seriesId,seriesWeeks:occurrence.seriesWeeks
        };
    }
    for(const date of Object.keys(next.exceptions))if(validDate(date)&&date>=today)delete next.exceptions[date];
    for(let weekday=0;weekday<7;weekday++) {
        const previous=next.weeklyEnds[weekday];
        if(!validDate(previous)||previous>today)next.weeklyEnds[weekday]=today;
    }
    Object.assign(next.exceptions,keep);
    return next;
}

// Resolve the first still-pending appointment, including dates belonging to
// other routines, instead of treating a historical planId as an active plan.
export function nextPendingWorkout(schedule,plans,sessions=[],today=dateKey()) {
    if(!schedule)return null;
    const byDate=indexCompletedSessions(sessions);
    let best=null;
    const consider=date=>{
        if(!validDate(date)||date<today||(best&&date>=best.date))return;
        const result=calendarDay(date,schedule,plans,byDate.get(date)||[],today);
        if(result.pending)best=result;
    };
    for(const date of Object.keys(schedule.exceptions||{}))consider(date);
    const plan=findPlan(plans,schedule.planId);
    if(!plan)return best;
    const effective=effectiveDate(schedule)||today;
    const first=effective>today?effective:today;
    const firstWeekday=parseDate(first).getDay();
    for(let weekday=0;weekday<7;weekday++){
        const n=schedule.weekly?.[weekday];
        if(n==null||!plan.days?.[Number(n)])continue;
        const end=schedule.weeklyEnds?.[weekday];
        let candidate=shiftDate(first,(weekday-firstWeekday+7)%7);
        // Only explicitly overridden or completed dates can obstruct a valid
        // weekly occurrence: the number of such dates is bounded by storage.
        const max=Object.keys(schedule.exceptions||{}).length+byDate.size+1;
        for(let i=0;i<max&&(!end||candidate<end)&&(!best||candidate<best.date);i++){
            consider(candidate);
            if(best?.date===candidate)break;
            candidate=shiftDate(candidate,7);
        }
    }
    return best;
}

// Default suggestions are Monday-to-Sunday. Once a user chooses a workout
// for a weekday, that explicit choice survives changing the date or other days.
export function defaultProgramAssignments(weekdays,dayCount) {
    const sorted=[...new Set(weekdays||[])].filter(d=>Number.isInteger(d)&&d>=0&&d<=6).sort((a,b)=>(a+6)%7-(b+6)%7);
    return Object.fromEntries(sorted.slice(0,dayCount).map((day,index)=>[day,index]));
}
export function toggleProgramWeekday(weekdays,assignments,day,dayCount) {
    const next={...assignments};
    if(weekdays.includes(day)){
        delete next[day];
        return {weekdays:weekdays.filter(d=>d!==day),weekdayAssignments:next};
    }
    const selected=[...weekdays,day];
    const used=new Set(weekdays.map(d=>next[d]));
    const free=Array.from({length:dayCount},(_,i)=>i).find(i=>!used.has(i));
    if(free!==undefined)next[day]=free;
    return {weekdays:selected,weekdayAssignments:next};
}
// Each program workout occupies one weekday. Choosing an occupied workout
// swaps the two assignments (or moves it from an assigned day to a blank day).
export function assignProgramWorkout(weekdays,assignments,day,index,dayCount) {
    if(!weekdays.includes(day)||!Number.isInteger(index)||index<0||index>=dayCount)return {...assignments};
    const next={...assignments};
    const other=weekdays.find(d=>d!==day&&next[d]===index);
    const prior=next[day];
    if(other!==undefined){
        if(Number.isInteger(prior)&&prior>=0&&prior<dayCount)next[other]=prior;
        else delete next[other];
    }
    next[day]=index;
    return next;
}

// The planner preserves explicit weekday-to-workout assignments. A legacy
// caller without assignments retains the previous date-relative default.
export function previewProgramSchedule(schedule,plans,sessions,draft,today=dateKey()) {
    const {date,planId,weekdays,weeks,weekdayAssignments}=draft||{};
    const plan=findPlan(plans,planId);
    const days=Array.isArray(plan?.days)?plan.days.length:0;
    const chosen=Array.isArray(weekdays)?[...new Set(weekdays)]:[];
    if(!validDate(date)||date<today||!days||days>7||!Number.isInteger(weeks)||weeks<1||weeks>MAX_REPEAT_WEEKS||
        chosen.length!==days||chosen.some(d=>!Number.isInteger(d)||d<0||d>6))return {error:"Choose a valid program, start date, duration and one weekday per workout."};
    if(weekdayAssignments!==undefined){
        if(!weekdayAssignments||typeof weekdayAssignments!=="object"||Array.isArray(weekdayAssignments))return {error:"Assign each workout to a weekday."};
        const indices=chosen.map(d=>weekdayAssignments[d]);
        if(indices.some(i=>!Number.isInteger(i)||i<0||i>=days)||new Set(indices).size!==days)return {error:"Assign each workout to a different weekday."};
    }
    const firstDay=parseDate(date).getDay();
    const offsets=chosen.map(d=>(d-firstDay+7)%7).sort((a,b)=>a-b);
    const history=indexCompletedSessions(sessions);
    const assignments=offsets.map((offset,defaultIndex)=>{const weekday=(firstDay+offset)%7;return {weekday,date:shiftDate(date,offset),dayIndex:weekdayAssignments===undefined?defaultIndex:weekdayAssignments[weekday]};});
    const appointments=[];
    for(let week=0;week<weeks;week++)for(const a of assignments){
        const key=shiftDate(a.date,week*7);
        const existing=calendarDay(key,schedule,plans,history.get(key)||[],today);
        appointments.push({date:key,dayIndex:a.dayIndex,weekday:a.weekday,conflict:existing.completed.length?"completed":existing.pending?"scheduled":null});
    }
    const conflicts=appointments.filter(a=>a.conflict);
    return {plan,assignments,appointments,conflicts,available:appointments.length-conflicts.length};
}

// One storage write, never overwrite another appointment or completed workout.
export function saveProgramSchedule(schedule,plans,sessions,draft,today=dateKey()) {
    const preview=previewProgramSchedule(schedule,plans,sessions,draft,today);
    if(preview.error)return preview;
    if(preview.conflicts.length&&!draft.skipConflicts)return {...preview,error:"Some dates already have workouts. Review the conflicts before scheduling."};
    if(!preview.available)return {...preview,error:"No free dates in this schedule."};
    const next=editableSchedule(schedule,today);
    const seriesBase="program-"+draft.date+"-"+String(preview.plan.id)+"-"+Date.now();
    const dates=[];
    for(const a of preview.appointments){
        if(a.conflict)continue;
        next.exceptions[a.date]={status:"assigned",planId:preview.plan.id,dayIndex:a.dayIndex,time:null,
            seriesId:draft.weeks>1?seriesBase+"-"+a.dayIndex:null,seriesWeeks:draft.weeks};
        dates.push(a.date);
    }
    return {...preview,schedule:next,dates};
}
