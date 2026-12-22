import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const src=readFileSync(new URL("../js/workouts/workout-session.js",import.meta.url),"utf8");
const start=src.indexOf("export function openWorkoutLogger(");
const end=src.indexOf("export function openActiveWorkout()",start);
const openCode=src.slice(start,end).replace("export function","function");
function harness(active=null,confirm=true){
 const events=[];
 const ctx={
   allowProgramAction:()=>true,getActiveWorkout:()=>active,
   window:{confirm:()=>confirm},openActiveWorkout:()=>events.push(["resume"]),
   clearActiveWorkout:()=>events.push(["clear"]),isCircuit:plan=>plan.trainingContext==="circuit",
   createActiveSession:(plan,_,index)=>{events.push(["create",plan.id,index]);return {id:"session"};},
   renderWorkoutLogger:args=>events.push(["render",args])
 };
 return {open:runInNewContext(openCode+"\nopenWorkoutLogger",ctx),events};
}
const day={name:"Day 1",exercises:[{id:"push-up",sets:3,reps:"10"}]};
const single={id:"single",name:"Hotel room",days:[day],isOneOff:true};
test("valid single-day workout creates an active session before rendering the logger",()=>{
 const {open,events}=harness();open(single);
 assert.deepEqual(events[0],["create","single",0]);
 assert.equal(events[1][1].session.id,"session");
});
test("a multi-day program retains the day-selection preview",()=>{
 const {open,events}=harness();open({...single,days:[day,day]},1);
 assert.equal(events.length,1);
 assert.equal(events[0][1].session,null);
 assert.equal(events[0][1].preferredDayIndex,1);
});
test("explicit preview and empty one-day routines do not start a session",()=>{
 for(const [plan,options] of [[single,{startImmediately:false}],[{...single,days:[{exercises:[]}]},undefined]]){
  const {open,events}=harness();open(plan,0,options);
  assert.equal(events.length,1);assert.equal(events[0][1].session,null);
 }
});
test("an in-progress workout keeps the replacement confirmation",()=>{
 const {open,events}=harness({id:"previous"},false);open(single);
 assert.deepEqual(events,[["resume"]]);
 const confirmed=harness({id:"previous"},true);confirmed.open(single);
 assert.equal(confirmed.events[0][0],"clear");assert.equal(confirmed.events[1][0],"create");
});
test("a one-day circuit retains its circuit data when starting immediately",()=>{
 const {open,events}=harness();open({...single,days:[{...day,trainingContext:"circuit",rounds:3,circuitRestSeconds:60}]});
 assert.equal(events[1][1].plan.trainingContext,"circuit");
 assert.equal(events[1][1].plan.rounds,3);assert.equal(events[1][1].session.id,"session");
});
