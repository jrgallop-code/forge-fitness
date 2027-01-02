import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ensureRoutineDayIds,dayIdentity,sessionDayIdentity,sessionMatchesRoutineDay,routineDayIndexForSession,removeRoutineDay,restoreRoutineDay,newRoutineDayId,remapRoutineSchedule} from '../js/workouts/routine-day-identity.js';
import {duplicateRoutineDay} from '../js/workouts/routine-builder-model.js';
import {calendarDay} from '../js/workouts/workout-calendar-model.js';
const plan=()=>({id:'routine',days:['Push','Pull','Legs'].map(name=>({name,exercises:[{id:name,sets:3,supersetGroup:'A',setTargets:[{weight:100,reps:10}]}]}))});
test('remove a middle day from an existing or new draft and undo without losing targets',()=>{
 const before=plan(),draft=structuredClone(before);
 ensureRoutineDayIds(draft);const removed=removeRoutineDay(draft,1);
 assert.equal(removed.day.name,'Pull');assert.deepEqual(draft.days.map(d=>d.name),['Push','Legs']);
 assert.equal(dayIdentity(draft.days[1],1),'legacy-day-2');
 assert.equal(removed.day.exercises[0].setTargets[0].weight,100);
 assert.equal(before.days.length,3);assert.equal(restoreRoutineDay(draft,removed),1);
 assert.deepEqual(draft.days.map(d=>d.name),['Push','Pull','Legs']);
 assert.equal(restoreRoutineDay(draft,removed),-1);
});
test('new, repeated and removed days never reuse historical identities; last day is protected',()=>{
 const p=plan();ensureRoutineDayIds(p);const old=removeRoutineDay(p,1);
 const newIndex=duplicateRoutineDay(p,0);
 assert.notEqual(p.days[newIndex].routineDayId,p.days[0].routineDayId);
 assert.notEqual(p.days[newIndex].routineDayId,old.day.routineDayId);
 p.days.push({name:'New',routineDayId:newRoutineDayId(),exercises:[]});
 assert.equal(new Set(p.days.map(d=>d.routineDayId)).size,4);
 while(p.days.length>1)removeRoutineDay(p,0);
 assert.equal(removeRoutineDay(p,0),null);assert.equal(removeRoutineDay(p,99),null);
});
test('legacy, restored and new sessions match the same retained day, not its old position',()=>{
 const before=plan(),after=structuredClone(before);removeRoutineDay(after,1);
 const oldLegs={planId:'routine',trainingDayIndex:2,planSnapshot:before};
 const oldPull={planId:'routine',trainingDayIndex:1};
 const newLegs={planId:'routine',trainingDayIndex:1,trainingDayId:'legacy-day-2',planSnapshot:after};
 assert.equal(sessionDayIdentity(oldLegs),'legacy-day-2');
 assert.equal(sessionMatchesRoutineDay(oldLegs,after,1),true);
 assert.equal(sessionMatchesRoutineDay(oldPull,after,1),false);
 assert.equal(sessionMatchesRoutineDay(newLegs,before,2),true);
 assert.equal(routineDayIndexForSession(after,oldLegs),1);
 assert.equal(routineDayIndexForSession(after,oldPull),-1);
 assert.equal(sessionMatchesRoutineDay({...oldLegs,planId:'other'},after,1),false);
});
test('calendar remaps weekly and dated assignments, tombstones deleted events, preserves other routines and completed records',()=>{
 const before=plan(),after=structuredClone(before);removeRoutineDay(after,1);
 const schedule={planId:'routine',weekly:{1:0,3:1,5:2},source:'onboarding',effectiveFrom:'2026-12-01',exceptions:{
  '2027-01-04':{planId:'routine',dayIndex:1,status:'assigned',seriesId:'r'},
  '2027-01-06':{dayIndex:2,status:'assigned',time:'10:00'},
  '2027-01-07':{planId:'other',dayIndex:1,status:'assigned'},
  '2027-01-08':{status:'skipped',dayIndex:null}}};
 const next=remapRoutineSchedule(schedule,before,after);
 assert.deepEqual(next.weekly,{1:0,3:null,5:1});assert.equal(next.source,'manual');
 assert.equal(next.exceptions['2027-01-04'].status,'cleared');assert.equal(next.exceptions['2027-01-04'].dayIndex,null);
 assert.equal(next.exceptions['2027-01-06'].dayIndex,1);assert.equal(next.exceptions['2027-01-06'].time,'10:00');
 assert.deepEqual(next.exceptions['2027-01-07'],schedule.exceptions['2027-01-07']);
 assert.equal(schedule.weekly[3],1);assert.equal(schedule.exceptions['2027-01-04'].dayIndex,1);
 const record={planId:'routine',trainingDayIndex:2,date:'2027-01-06',planSnapshot:before};
 assert.equal(calendarDay('2027-01-06',next,[after],[record],'2027-01-06').matched,true);
 assert.equal(calendarDay('2027-01-06',next,[after],[{...record,trainingDayIndex:1}],'2027-01-06').matched,false);
 assert.equal(remapRoutineSchedule(schedule,before,before),schedule);
});
test('editing a routine scheduled via an exception only leaves unrelated weekly schedule untouched',()=>{
 const before=plan(),after=structuredClone(before);removeRoutineDay(after,0);
 const schedule={planId:'other',weekly:{1:0,3:1},exceptions:{'2027-01-05':{planId:'routine',dayIndex:2,status:'assigned'}}};
 const next=remapRoutineSchedule(schedule,before,after);
 assert.deepEqual(next.weekly,schedule.weekly);assert.equal(next.exceptions['2027-01-05'].dayIndex,1);
});
test('both create and edit use shared model, confirmation, undo and save-only schedule remap',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const editor=read('js/workouts/manual-plan-setup.js'),builder=read('js/workouts/workouts.js');
 assert.match(editor,/data-routine-remove-day/);assert.match(editor,/data-confirm-day-remove/);assert.match(editor,/context.restoreDay/);
 assert.match(editor,/next.plan.days.length<=1\?'disabled/);
 assert.match(builder,/function createNewPlan/);assert.match(builder,/function editSavedPlan/);
 assert.match(builder,/removeDay: index => changeRoutineDay\(index\)/);
 const save=builder.slice(builder.indexOf('function savePlanWithDetails'),builder.indexOf('function getSavedPlans'));
 assert.match(save,/remapRoutineSchedule/);assert.match(save,/scheduleChanged/);
 assert.doesNotMatch(builder.slice(builder.indexOf('function changeRoutineDay'),builder.indexOf('function renderWorkoutDays')),/localStorage/);
});
