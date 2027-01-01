import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ART_KEYS, workoutArt, dateKey, shiftDate, shiftMonth, monthDates, weekDates, calendarDay, withWeeklySchedule, editDate, moveDate, saveScheduledWorkout, removeScheduledWorkout, clearFutureSchedule, nextPendingWorkout, previewProgramSchedule, saveProgramSchedule, defaultProgramAssignments, toggleProgramWeekday, assignProgramWorkout } from "../js/workouts/workout-calendar-model.js";
const today="2027-01-01";
const plan={id:"p",days:[{name:"Push",exercises:[]},{name:"Legs",exercises:[]}]};
const weekly={0:null,1:0,2:null,3:1,4:null,5:0,6:null};
const schedule=withWeeklySchedule(null,"p",weekly,today);
const ex=(muscleGroup,sets=3)=>({muscleGroup,sets});

test("chooses art based on direct muscles and set counts, not workout title or gender",()=>{
    assert.equal(workoutArt([ex("Chest",5),ex("Shoulders"),ex("Triceps",2)]),"push");
    assert.equal(workoutArt([ex("Back",6),ex("Biceps",2)]),"pull");
    assert.equal(workoutArt([ex("Quads"),ex("Hamstrings"),ex("Calves")]),"legs");
    assert.equal(workoutArt([ex("Chest"),ex("Back")]),"upper");
    assert.equal(workoutArt([ex("Biceps"),ex("Triceps")]),"arms");
    assert.equal(workoutArt([ex("Core")]),"core");
    assert.equal(workoutArt([ex("Chest"),ex("Quads"),ex("Back")]),"full");
    assert.equal(workoutArt([ex("Cardio")]),"cardio");
    assert.equal(workoutArt([{exerciseId:"real",id:"instance",sets:3}],id=>id==="real"?{muscleGroup:"Chest"}:null),"push");
    assert.equal(workoutArt([{muscleGroup:"Chest",sets:[{completed:false},{completed:false}]},{muscleGroup:"Back",sets:[{completed:true}]}],()=>null,{completed:true}),"pull");
});
test("calendar crosses year and handles month ends, Sunday starts and leap day",()=>{
    assert.equal(shiftDate("2026-12-31",1),today);
    assert.equal(shiftMonth(today,-1),"2026-12-01");
    assert.equal(shiftMonth("2028-01-31",1),"2028-02-29");
    assert.equal(weekDates(today)[0],"2026-12-27");
    assert.equal(monthDates(today).length,42);
    assert.equal(dateKey(new Date(2027,0,1,23,30)),today);
});
test("weekly assignment repeats; no fake historical planned or missed sessions",()=>{
    assert.equal(calendarDay(today,schedule,plan,[],today).dayIndex,0);
    assert.equal(calendarDay("2027-01-08",schedule,plan,[],today).dayIndex,0);
    assert.equal(calendarDay("2026-12-25",schedule,plan,[],today).state,"unscheduled");
    assert.equal(calendarDay("2027-01-01",schedule,plan,[],"2027-01-02").state,"unlogged");
});
test("completed sessions take precedence, including multiple and standalone workout history",()=>{
    const history=[{id:"one",date:today,planId:"p",trainingDayIndex:0},{id:"two",date:today,planId:"standalone",trainingDayIndex:0},{id:"active",date:today,status:"in_progress"}];
    const d=calendarDay(today,schedule,plan,history,today);
    assert.equal(d.state,"completed");assert.equal(d.completed.length,2);assert.equal(d.pending,false);
    assert.equal(calendarDay(today,schedule,plan,[history[1]],today).pending,true);
    assert.equal(calendarDay(today,null,null,history,today).state,"completed");
});
test("one-day changes preserve recurrence and cannot move into another workout",()=>{
    assert.equal(moveDate(schedule,plan,[],today,"2027-01-04",today),null);
    assert.equal(moveDate(schedule,plan,[{date:"2027-01-02"}],today,"2027-01-02",today),null);
    const moved=moveDate(schedule,plan,[],today,"2027-01-02",today);
    assert.equal(calendarDay(today,moved,plan,[],today).state,"moved");
    assert.equal(calendarDay("2027-01-02",moved,plan,[],today).dayIndex,0);
    assert.equal(calendarDay("2027-01-08",moved,plan,[],today).dayIndex,0);
    assert.equal(editDate(moved,"2026-12-31",0,today),null);
    const skipped=editDate(schedule,today,null,today);
    assert.equal(calendarDay(today,skipped,plan,[],today).state,"skipped");
    assert.equal(calendarDay(today,editDate(skipped,today,"restore",today),plan,[],today).dayIndex,0);
    assert.deepEqual(withWeeklySchedule(moved,"p",weekly,today).exceptions,moved.exceptions);
    assert.deepEqual(withWeeklySchedule(moved,"new",weekly,today).exceptions,{});
});
test("all calendar images are bundled WebP thumbnails with cache entries",async()=>{
    const sw=await readFile(new URL("../service-worker.js",import.meta.url),"utf8");
    for (const key of ART_KEYS) {
        const path="assets/calendar-art/"+key+".webp";
        const file=await readFile(new URL("../"+path,import.meta.url));
        assert.equal(file.toString("ascii",0,4),"RIFF");
        assert.equal(file.toString("ascii",8,12),"WEBP");
        assert.ok(sw.includes(path)); assert.ok(file.length<60000);
    }
});

test("date-first schedules can use any saved routine, without an active weekly plan",()=>{
    const other={id:"other",name:"Other routine",days:[{name:"Pull",exercises:[]}]};
    const draft={date:"2027-01-02",planId:"other",dayIndex:0,weeks:6,time:"08:30",seriesId:"six"};
    const result=saveScheduledWorkout(null,[plan,other],[],draft,today);
    assert.equal(result.dates.length,6);
    assert.equal(result.dates.at(-1),"2027-02-06");
    assert.equal(result.schedule.planId,null);
    for(const date of result.dates){
       const day=calendarDay(date,result.schedule,[plan,other],[],today);
       assert.equal(day.planId,"other");assert.equal(day.dayIndex,0);assert.equal(day.time,"08:30");assert.equal(day.seriesId,"six");
    }
    assert.equal(calendarDay("2027-02-13",result.schedule,[plan,other],[],today).pending,false);
    assert.equal(calendarDay("2027-01-03",result.schedule,[plan,other],[],today).pending,false);
});
test("repeat duration, time and cross-program collision protection are atomic",()=>{
    const other={id:"other",days:[{name:"Upper",exercises:[]}]};
    const draft={date:"2027-01-02",planId:"other",dayIndex:0,weeks:6,time:null};
    const existing=saveScheduledWorkout(schedule,[plan,other],[],{...draft,date:"2027-01-16",weeks:1},today).schedule;
    const before=JSON.stringify(existing);
    const result=saveScheduledWorkout(existing,[plan,other],[],draft,today);
    assert.deepEqual(result.conflicts,["2027-01-16"]);assert.equal(result.schedule,undefined);assert.equal(JSON.stringify(existing),before);
    assert.deepEqual(saveScheduledWorkout(schedule,[plan,other],[{date:"2027-01-09",planId:"other",trainingDayIndex:0}],draft,today).conflicts,["2027-01-09"]);
    assert.ok(saveScheduledWorkout(schedule,[plan,other],[],{...draft,time:"25:15"},today).error);
    assert.ok(saveScheduledWorkout(schedule,[plan,other],[],{...draft,weeks:53},today).error);
    assert.ok(saveScheduledWorkout(schedule,[plan,other],[],{...draft,date:"2027-02-30"},today).error);
});
test("edit one repeated workout or remove its remaining occurrences without rewriting history",()=>{
    const other={id:"other",days:[{name:"Pull",exercises:[]}]};
    const p=[plan,other],draft={date:"2027-01-02",planId:"other",dayIndex:0,weeks:6,time:null,seriesId:"s1"};
    const created=saveScheduledWorkout(null,p,[],draft,today).schedule;
    const edited=saveScheduledWorkout(created,p,[],{date:"2027-01-10",originalDate:"2027-01-09",planId:"p",dayIndex:1,weeks:1,time:"18:00",scope:"one"},today).schedule;
    assert.equal(calendarDay("2027-01-09",edited,p,[],today).pending,false);
    assert.equal(calendarDay("2027-01-10",edited,p,[],today).planId,"p");
    assert.equal(calendarDay("2027-01-16",edited,p,[],today).planId,"other");
    const complete=[{date:"2027-01-23",planId:"other",trainingDayIndex:0}];
    const removed=removeScheduledWorkout(edited,p,complete,"2027-01-16","future",today);
    assert.equal(calendarDay("2027-01-02",removed,p,[],today).pending,true);
    assert.equal(calendarDay("2027-01-16",removed,p,[],today).pending,false);
    assert.equal(calendarDay("2027-01-23",removed,p,complete,today).matched,true);
    assert.equal(calendarDay("2027-02-06",removed,p,[],today).pending,false);
});
test("convert a legacy repeating weekday to a finite series while retaining other weekdays",()=>{
    const original=withWeeklySchedule(null,"p",weekly,"2026-12-01");
    const result=saveScheduledWorkout(original,[plan],[],{date:today,originalDate:today,planId:"p",dayIndex:0,weeks:2,scope:"future",time:null},today);
    assert.equal(result.dates.length,2);
    assert.equal(calendarDay("2026-12-25",result.schedule,[plan],[],today).dayIndex,0);
    assert.equal(calendarDay("2027-01-08",result.schedule,[plan],[],today).dayIndex,0);
    assert.equal(calendarDay("2027-01-15",result.schedule,[plan],[],today).pending,false);
    assert.equal(calendarDay("2027-01-11",result.schedule,[plan],[],today).dayIndex,0);
});
test("new calendar has one fixed icon, themed selectors and scrolling month sections",async()=>{
    const read=path=>readFile(new URL("../"+path,import.meta.url),"utf8");
    const [landing,library,scheduleUI,ui,css,sw]=await Promise.all([
        read("js/workouts/workout-landing-live.js"),read("js/workouts/workout-library-separation.js"),read("js/workouts/workout-schedule.js"),read("js/workouts/workout-calendar.js"),read("css/workout-calendar.css"),read("service-worker.js")]);
    assert.doesNotMatch(landing,/<section class="workout-live-schedule-section"/);
    assert.doesNotMatch(library,/data-routine-create-shortcut="schedule"/);
    assert.equal((library.match(/data-workout-calendar-open/g)||[]).length,1);
    assert.match(scheduleUI,/event.target.closest\?\.\("\[data-workout-calendar-open\]"\)/);
    assert.doesNotMatch(ui,/<select\b|Recovery day|Rest day/);
    assert.match(ui,/lu-cal-month-section/);
    assert.match(ui,/lu-cal-month-marker/);
    assert.match(ui,/more-months/);
    assert.match(ui,/scope-future/);
    assert.match(css,/\.lu-cal-month-grid \{gap:0/);
    assert.match(css,/\.lu-cal-month-marker \{[^}]*border-radius:50%/);
    assert.ok(sw.includes("workout-calendar.js?v=5"));
});

test("clear all future schedules across routines and stop legacy repeats without losing history",()=>{
    const other={id:"other",days:[{name:"Pull",exercises:[]}]}, plans=[plan,other];
    let existing=withWeeklySchedule(null,"p",weekly,"2026-12-01");
    const previous={...existing,source:"onboarding",weeklyEnds:{1:"2026-12-29"}};
    existing=saveScheduledWorkout(previous,plans,[],{date:"2027-01-02",planId:"other",dayIndex:0,weeks:25,time:null,seriesId:"repeat"},today).schedule;
    const sessions=[{date:today,planId:"p",trainingDayIndex:0},{date:"2026-12-25",planId:"p",trainingDayIndex:0},{date:"2027-01-09",planId:"other",trainingDayIndex:0},{date:"2027-01-16",status:"in_progress"}];
    const before=JSON.stringify(existing),history=JSON.stringify(sessions);
    assert.equal(nextPendingWorkout(existing,plans,sessions,today).date,"2027-01-02");
    const cleared=clearFutureSchedule(existing,plans,sessions,today);
    assert.equal(cleared.source,"manual");
    assert.equal(cleared.effectiveFrom,"2026-12-01");
    assert.equal(cleared.weeklyEnds[1],"2026-12-29");
    assert.equal(calendarDay("2026-12-25",cleared,plans,sessions,today).matched,true);
    assert.equal(calendarDay(today,cleared,plans,sessions,today).matched,true);
    assert.equal(calendarDay("2027-01-09",cleared,plans,sessions,today).matched,true);
    assert.equal(calendarDay("2027-01-16",cleared,plans,sessions,today).pending,false);
    assert.equal(nextPendingWorkout(cleared,plans,sessions,today),null);
    for(let i=0;i<400;i++)assert.equal(calendarDay(shiftDate(today,i),cleared,plans,sessions,today).pending,false);
    assert.equal(JSON.stringify(existing),before);
    assert.equal(JSON.stringify(sessions),history);
    const renewed=saveScheduledWorkout(cleared,plans,sessions,{date:"2027-01-23",planId:"other",dayIndex:0,weeks:6},today);
    assert.equal(renewed.dates.length,6);
    assert.equal(nextPendingWorkout(renewed.schedule,plans,sessions,today).planId,"other");
});
test("clear preserves historical fallback date and prevents automatic schedule regeneration",()=>{
    const legacy={planId:"p",weekly,updatedAt:"2026-12-01T12:00:00",source:"onboarding",exceptions:{"2026-12-30":{status:"skipped",dayIndex:null}}};
    const cleared=clearFutureSchedule(legacy,[plan],[],today);
    assert.equal(cleared.effectiveFrom,"2026-12-01");
    assert.equal(cleared.exceptions["2026-12-30"].status,"skipped");
    assert.equal(calendarDay("2026-12-25",cleared,[plan],[],today).pending,true);
    assert.equal(nextPendingWorkout(cleared,[plan],[],today),null);
    assert.equal(clearFutureSchedule(null,[plan],[],today).source,"manual");
});
test("routine strip uses the shared schedule and does not trigger library swipes",async()=>{
    const read=path=>readFile(new URL("../"+path,import.meta.url),"utf8");
    const [strip,library,ui,scheduleUI,css,sw]=await Promise.all(["js/workouts/workout-date-carousel.js","js/workouts/workout-library-separation.js","js/workouts/workout-calendar.js","js/workouts/workout-schedule.js","css/workout-calendar.css","service-worker.js"].map(read));
    assert.match(strip,/calendarDay\(date,snapshot.schedule/);
    assert.match(library,/ignoreSwipe = Boolean\([^\n]+\.lu-routine-calendar-strip/);
    assert.match(scheduleUI,/if\(host.nextElementSibling!==tools\)tools.insertAdjacentElement\("beforebegin",host\)/);
    assert.doesNotMatch(scheduleUI,/tools.insertAdjacentElement\("afterend",host\)/);
    assert.match(ui,/if\(action==="clear-confirm"\)/);
    assert.match(css,/scroll-snap-type:x mandatory/);
    assert.match(sw,/workout-date-carousel\.js\?v=3/);
});

test("whole program fills selected weekdays in training order from arbitrary start date",()=>{
    const p={id:"new",days:[{name:"Push"},{name:"Pull"},{name:"Legs"},{name:"Upper"}]};
    const draft={date:"2027-01-04",planId:p.id,weekdays:[5,1,4,2],weeks:12};
    const preview=previewProgramSchedule(null,[p],[],draft,today);
    assert.equal(preview.appointments.length,48);assert.equal(preview.available,48);
    assert.deepEqual(preview.assignments.map(a=>[a.date,a.dayIndex]),[["2027-01-04",0],["2027-01-05",1],["2027-01-07",2],["2027-01-08",3]]);
    const saved=saveProgramSchedule(null,[p],[],draft,today);
    assert.equal(saved.dates.length,48);assert.equal(saved.dates.at(-1),"2027-03-26");
    assert.equal(calendarDay("2027-01-06",saved.schedule,[p],[],today).pending,false);
    assert.equal(calendarDay("2027-01-15",saved.schedule,[p],[],today).dayIndex,3);
    assert.equal(calendarDay("2027-04-02",saved.schedule,[p],[],today).pending,false);
    const startMidWeek=previewProgramSchedule(null,[p],[],{...draft,date:"2027-01-07",weeks:1},today);
    assert.deepEqual(startMidWeek.assignments.map(a=>[a.date,a.dayIndex]),[["2027-01-07",0],["2027-01-08",1],["2027-01-11",2],["2027-01-12",3]]);
});
test("bulk scheduling is atomic and occupied dates can only be skipped with explicit choice",()=>{
    const p={id:"new",days:[{name:"Push"},{name:"Pull"},{name:"Legs"}]};
    const draft={date:"2027-01-04",planId:p.id,weekdays:[1,2,3],weeks:6};
    const existing=saveScheduledWorkout(null,[plan,p],[],{date:"2027-01-04",planId:"p",dayIndex:1,weeks:1},today).schedule;
    const sessions=[{date:"2027-01-12",planId:"p",trainingDayIndex:0}];
    const before=JSON.stringify(existing);
    const blocked=saveProgramSchedule(existing,[plan,p],sessions,draft,today);
    assert.equal(blocked.error!==undefined,true);
    assert.equal(blocked.schedule,undefined);
    assert.deepEqual(blocked.conflicts.map(a=>[a.date,a.conflict]),[["2027-01-04","scheduled"],["2027-01-12","completed"]]);
    assert.equal(JSON.stringify(existing),before);
    const saved=saveProgramSchedule(existing,[plan,p],sessions,{...draft,skipConflicts:true},today);
    assert.equal(saved.dates.length,16);
    assert.equal(saved.schedule.exceptions["2027-01-04"].planId,"p");
    assert.equal(saved.schedule.exceptions["2027-01-12"],undefined);
    assert.equal(calendarDay("2027-01-05",saved.schedule,[plan,p],sessions,today).dayIndex,1);
    assert.equal(calendarDay("2027-01-06",saved.schedule,[plan,p],sessions,today).dayIndex,2);
    const cleared=clearFutureSchedule(saved.schedule,[plan,p],sessions,today);
    assert.equal(nextPendingWorkout(cleared,[plan,p],sessions,today),null);
});
test("bulk planner rejects invalid assignments, dates and duration",()=>{
    const p={id:"new",days:[{name:"Push"},{name:"Pull"},{name:"Legs"}]};
    const draft={date:"2027-01-04",planId:p.id,weekdays:[1,2,3],weeks:6};
    for(const bad of [{weekdays:[1,1,2]},{weekdays:[1,2,3,4]},{weekdays:[1,2,7]},{weeks:53},{date:"2026-12-29"},{planId:"missing"}]){
        assert.ok(previewProgramSchedule(null,[p],[],{...draft,...bad},today).error);
    }
});
test("bulk repeat series are independent for individual day edits",()=>{
    const p={id:"new",days:[{name:"Push"},{name:"Pull"},{name:"Legs"}]};
    const saved=saveProgramSchedule(null,[p],[],{date:"2027-01-04",planId:p.id,weekdays:[1,2,3],weeks:6},today);
    const updated=removeScheduledWorkout(saved.schedule,[p],[],"2027-01-11","future",today);
    assert.equal(calendarDay("2027-01-18",updated,[p],[],today).pending,false);
    assert.equal(calendarDay("2027-01-19",updated,[p],[],today).pending,true);
    assert.equal(calendarDay("2027-01-20",updated,[p],[],today).pending,true);
});

test("explicit weekday assignments override program order and remain stable when start date changes",()=>{
    const p={id:"custom",days:[{name:"Back"},{name:"Chest"},{name:"Legs"}]};
    const weekdays=[1,3,5],weekdayAssignments={1:1,3:0,5:2};
    const draft={date:"2027-01-04",planId:p.id,weeks:6,weekdays,weekdayAssignments};
    const result=saveProgramSchedule(null,[p],[],draft,today);
    assert.equal(result.dates.length,18);
    for(let week=0;week<6;week++){
        assert.equal(calendarDay(shiftDate("2027-01-04",week*7),result.schedule,[p],[],today).day.name,"Chest");
        assert.equal(calendarDay(shiftDate("2027-01-06",week*7),result.schedule,[p],[],today).day.name,"Back");
        assert.equal(calendarDay(shiftDate("2027-01-08",week*7),result.schedule,[p],[],today).day.name,"Legs");
    }
    const shifted=previewProgramSchedule(null,[p],[],{...draft,date:"2027-01-07",weeks:1},today);
    assert.deepEqual(shifted.assignments.map(a=>[a.date,a.dayIndex]),[["2027-01-08",2],["2027-01-11",1],["2027-01-13",0]]);
});
test("weekday editing swaps selected workouts and keeps the other assignments when adding or removing days",()=>{
    const weekdays=[1,3,5],initial=defaultProgramAssignments(weekdays,3);
    assert.deepEqual(initial,{1:0,3:1,5:2});
    const swapped=assignProgramWorkout(weekdays,initial,1,1,3);
    assert.deepEqual(swapped,{1:1,3:0,5:2});
    assert.deepEqual(initial,{1:0,3:1,5:2});
    const removed=toggleProgramWeekday(weekdays,swapped,3,3);
    assert.deepEqual(removed.weekdayAssignments,{1:1,5:2});
    const added=toggleProgramWeekday(removed.weekdays,removed.weekdayAssignments,2,3);
    assert.deepEqual(added.weekdayAssignments,{1:1,2:0,5:2});
    assert.deepEqual(defaultProgramAssignments([0,1,5],3),{0:2,1:0,5:1});
    const extra=toggleProgramWeekday(added.weekdays,added.weekdayAssignments,4,3);
    assert.equal(extra.weekdayAssignments[4],undefined);
    const moved=assignProgramWorkout(extra.weekdays,extra.weekdayAssignments,4,0,3);
    assert.equal(moved[4],0);assert.equal(moved[2],undefined);
});
test("explicit assignments validate every selected weekday with a distinct valid workout before writes",()=>{
    const p={id:"custom",days:[{name:"Back"},{name:"Chest"},{name:"Legs"}]};
    const draft={date:"2027-01-04",planId:p.id,weeks:6,weekdays:[1,3,5]};
    for(const mapping of [{1:1,3:0},{1:1,3:1,5:2},{1:1,3:0,5:9},{1:"1",3:0,5:2},null,[]]){
        const result=saveProgramSchedule(null,[p],[],{...draft,weekdayAssignments:mapping},today);
        assert.ok(result.error);assert.equal(result.schedule,undefined);
    }
});
test("custom assignments retain conflict safety and independent repeat series",()=>{
    const p={id:"custom",days:[{name:"Back"},{name:"Chest"},{name:"Legs"}]},plans=[p,plan];
    const draft={date:"2027-01-04",planId:p.id,weeks:6,weekdays:[1,3,5],weekdayAssignments:{1:1,3:0,5:2}};
    const existing=saveScheduledWorkout(null,plans,[],{date:"2027-01-04",planId:"p",dayIndex:0},today).schedule;
    assert.equal(saveProgramSchedule(existing,plans,[],draft,today).schedule,undefined);
    const saved=saveProgramSchedule(existing,plans,[],{...draft,skipConflicts:true},today);
    assert.equal(saved.dates.length,17);assert.equal(saved.schedule.exceptions["2027-01-04"].planId,"p");
    const updated=removeScheduledWorkout(saved.schedule,plans,[],"2027-01-11","future",today);
    assert.equal(calendarDay("2027-01-18",updated,plans,[],today).pending,false);
    assert.equal(calendarDay("2027-01-20",updated,plans,[],today).day.name,"Back");
});
