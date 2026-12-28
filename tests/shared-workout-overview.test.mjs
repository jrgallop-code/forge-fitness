import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const sharing = read("js/workouts/workout-sharing.js");
const details = read("js/workouts/workout-plan-details.js");
const muscleMap = read("js/workouts/workout-plan-target-map.js");
const volume = read("js/workouts/plan-muscle-volume.js");
const importer = read("js/workouts/routine-importer.js");
const custom = {id:"custom-test",name:"Custom Cable Press",muscleGroup:"Chest",isCustom:true};
const cover = "assets/program-covers/custom/custom-03.webp";
const input = {id:"private-plan-id",name:"Example routine",description:"A complete program.",days:[{name:"Push",exercises:[{id:custom.id,sets:3,reps:"8-12",weight:100,supersetGroup:"A"}]}],history:[1],userId:"private"};
function harness({fail=false} = {}) {
    let writes = 0, renderCalls = [];
    const storage = new Map();
    const host = {isConnected:true, innerHTML:"", replaceChildren(){this.innerHTML="";}};
    const render = (target, plan, definitions) => {
        renderCalls.push({target,plan,definitions});
        if(fail) throw new Error("preview failed");
        target.innerHTML = "Full overview";
        return {};
    };
    const context = vm.createContext({
        getAllExercises:()=>[custom],getPlanArtwork:()=>({src:cover}),
        TextEncoder,TextDecoder,Map,console:{warn(){}},
        localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>{writes++;storage.set(key,value);}},
        __load:async()=>({renderSharedProgramPreview:render}),
    });
    const code=sharing.replace(/^import .*;\s*$/gm,"").replace(/export (?=async function|function)/g,"").replace(/await import\("\.\/workout-plan-details\.js[^"]*"\)/,"await __load()");
    vm.runInContext(code+"\nthis.api={createSharedWorkoutPackage,mountSharedWorkoutOverview};",context);
    return {api:context.api,host,renderCalls,get writes(){return writes;}};
}
test("sharing retains cover and description but excludes private history and prior weights",()=>{
    const h=harness(), data=h.api.createSharedWorkoutPackage(input);
    assert.equal(data.plan.programDetails.coverImage,cover);
    assert.equal(data.plan.description,input.description);
    assert.equal(data.plan.id,undefined);
    assert.equal(data.plan.userId,undefined);
    assert.equal(data.plan.history,undefined);
    assert.equal(data.plan.days[0].exercises[0].weight,undefined);
    assert.equal(data.plan.days[0].exercises[0].supersetGroup,"A");
    assert.equal(h.writes,0);
});
test("read-only preview passes the shared plan and custom exercise definitions to the actual overview renderer",async()=>{
    const h=harness(), data=h.api.createSharedWorkoutPackage(input);
    assert.equal(await h.api.mountSharedWorkoutOverview(h.host,data),true);
    assert.equal(h.renderCalls.length,1);
    assert.equal(h.renderCalls[0].plan.description,input.description);
    assert.equal(h.renderCalls[0].definitions.get(custom.id).name,custom.name);
    assert.equal(h.writes,0);
});
test("failed overview loading retains an exercise-level fallback and does not save",async()=>{
    const h=harness({fail:true});
    assert.equal(await h.api.mountSharedWorkoutOverview(h.host,h.api.createSharedWorkoutPackage(input)),false);
    assert.match(h.host.innerHTML,/Custom Cable Press/);
    assert.match(h.host.innerHTML,/8-12/);
    assert.match(h.host.innerHTML,/A complete program/);
    assert.equal(h.writes,0);
});
test("deep links and pasted shares use the same full overview, including the existing muscle map",()=>{
    assert.match(sharing,/mountSharedWorkoutOverview\(overlay\.querySelector/);
    assert.match(importer,/mountSharedWorkoutOverview\(stage\.querySelector/);
    assert.match(details,/export function renderSharedProgramPreview/);
    assert.match(details,/screen\.__sharedPreviewExercises = previewExercises/);
    assert.match(details,/enhancePlanDetails\(screen\)/);
    assert.match(details,/About this (program|workout)/);
    assert.match(details,/plan-detail-exercise-list/);
    assert.match(muscleMap,/getWeeklyPlanVolume\(plan, screen\.__sharedPreviewExercises\)/);
    assert.match(volume,/previewExercises\?\.get\(String\(id\)\)/);
});
