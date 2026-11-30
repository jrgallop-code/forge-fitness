import test from "node:test";import assert from "node:assert/strict";import {collectMuscleStrength,muscleStrengthRange} from "../js/progress/muscle-strength-model.js";
const classify=ex=>({name:ex.exerciseId,groups:["Chest"]});
const sessions=Array.from({length:6},(_,i)=>({date:"2026-11-"+String(i+1).padStart(2,"0"),exercises:["a","b"].map((exerciseId,j)=>({exerciseId,sets:[{weight:(j+1)*(i<3?100:110),reps:5},{weight:999,reps:5,isWarmup:true}]}))}));
test("normalized strength, equal exercise weights, excludes warmups",()=>{const g=muscleStrengthRange(collectMuscleStrength(sessions,classify),"2026-11-01","2026-11-06")[0];assert.equal(g.count,2);assert.ok(Math.abs(g.change-10)<1e-8);assert.equal(g.points[0].value,100);});
test("single exercise is not a muscle score",()=>{const g=muscleStrengthRange(collectMuscleStrength(sessions.map(s=>({...s,exercises:s.exercises.slice(0,1)})),classify),"2026-11-01","2026-11-06")[0];assert.equal(g.change,null);});
test("stale performances are excluded",()=>assert.equal(muscleStrengthRange(collectMuscleStrength(sessions,classify),"2026-11-01","2027-01-01").length,0));
