import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ART_KEYS, workoutArt, dateKey, shiftDate, shiftMonth, monthDates, weekDates, calendarDay, withWeeklySchedule, editDate, moveDate } from "../js/workouts/workout-calendar-model.js";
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
