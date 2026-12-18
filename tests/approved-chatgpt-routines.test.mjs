import test from "node:test";import assert from "node:assert/strict";
import {convertApprovedDraft,syncApprovedChatGPTDrafts} from "../js/workouts/approved-chatgpt-routines.js";
const builtIns=[{id:"press",name:"Machine Chest Press",muscleGroup:"Chest",trackingType:"reps"},{id:"row",name:"Seated Cable Row",muscleGroup:"Back",trackingType:"reps"}];
const body="Day 1\nMachine Chest Press - 3x6-10\nSeated Cable Row - 2x8-12";
const draft={body,title:"Chest Priority"};
const store=()=>{const m=new Map([["level_up_cloud_account",JSON.stringify({id:"user1"})],["level_up_cloud_session",JSON.stringify({token:"test"})],["level_up_local_data_owner","user1"],["forge_workout_plans",JSON.stringify([{id:"existing",name:"Keep me"}])],["forge_active_workout_plan","existing"]]);return {getItem:key=>m.get(key)??null,setItem:(key,val)=>m.set(key,val)}};
test("strict conversion preserves names, sets and rep ranges and rejects a partial or ambiguous draft",()=>{
 const x=convertApprovedDraft(draft,builtIns);assert.equal(x.name,"Chest Priority");assert.deepEqual(x.days[0].exercises,[{id:"press",sets:3,reps:"6-10"},{id:"row",sets:2,reps:"8-12"}]);
 assert.equal(convertApprovedDraft({body:body.replace("Seated Cable Row","Unknown exercise")},builtIns),null);
 assert.equal(convertApprovedDraft({body:body.replace("3x6-10","3x10-6")},builtIns),null);
 assert.equal(convertApprovedDraft(draft,[...builtIns,{...builtIns[0],id:"other"}]),null);
});
test("sync appends once, respects deletion and never changes the active program",async()=>{
 const storage=store();let t=10000;const fetcher=async()=>Response.json({drafts:[draft]});const run=()=>syncApprovedChatGPTDrafts({builtIns,storage,fetcher,now:()=>t+=6000});
 assert.equal((await run()).added,1);assert.equal((await run()).added,0);
 assert.equal(JSON.parse(storage.getItem("forge_workout_plans")).length,2);assert.equal(storage.getItem("forge_active_workout_plan"),"existing");
 storage.setItem("forge_workout_plans",JSON.stringify([{id:"existing"}]));assert.equal((await run()).added,0);
});
test("account mismatch never fetches or writes",async()=>{
 const storage=store();storage.setItem("level_up_local_data_owner","other");
 const result=await syncApprovedChatGPTDrafts({builtIns,storage,fetcher:()=>{throw Error("must not fetch")},now:()=>100000});assert.equal(result.added,0);assert.equal(JSON.parse(storage.getItem("forge_workout_plans")).length,1);
});
test("session changed while awaiting fetch fails closed",async()=>{
 const storage=store();
 const result=await syncApprovedChatGPTDrafts({builtIns,storage,fetcher:async()=>{storage.setItem("level_up_cloud_session",JSON.stringify({token:"changed"}));return Response.json({drafts:[draft]})},now:()=>200000});
 assert.equal(result.added,0);assert.equal(JSON.parse(storage.getItem("forge_workout_plans")).length,1);
});

import {exercises} from "../js/workouts/exercise-library.js";
test("real app catalogue resolves a four-day chest priority draft without fuzzy matches",()=>{const p=convertApprovedDraft({body:"Day 1\nMachine Chest Press - 3x6-10\nIncline Dumbbell Press - 2x8-12\nChest-Supported Row - 3x8-12\nLateral Raise - 2x12-20\nTriceps Pushdown - 2x10-15\n\nDay 2\nLeg Press - 3x8-12\nRomanian Deadlift - 3x8-12\nSeated Leg Curl - 2x10-15\nStanding Calf Raise - 2x10-15\nCable Crunch - 2x10-15\n\nDay 3\nIncline Dumbbell Press - 3x8-12\nPec Deck - 2x12-15\nLat Pulldown - 3x8-12\nDumbbell Curl - 2x10-15\nReverse Pec Deck - 2x12-20\n\nDay 4\nMachine Chest Press - 2x8-12\nCable Fly - 2x12-15\nLeg Press - 3x10-15\nSeated Cable Row - 2x10-12\nOverhead Cable Extension - 2x10-15"},exercises);assert.equal(p.name,"Chest Priority — 4-Day Hypertrophy");assert.equal(p.days.length,4);assert.equal(p.days.flatMap(d=>d.exercises).reduce((n,e)=>n+e.sets,0),47);assert.equal(p.days[0].exercises[0].id,"machine-chest-press");});


import {approvedDraftStatusText} from "../js/workouts/approved-chatgpt-routines.js";
test("native iOS transport uses the exact connector endpoint and never retries denied auth",async()=>{
 const storage=store();let called=0;
 const nativeHttp={get:async options=>{called++;assert.equal(options.url,"https://level-up-connect-staging.jrgallop.workers.dev/ios-drafts");assert.equal(options.headers.Origin,"capacitor://localhost");assert.equal(options.headers.Authorization,"Bearer test");assert.equal(options.disableRedirects,true);return {status:403,data:{error:"denied"},url:options.url};}};
 const result=await syncApprovedChatGPTDrafts({builtIns,storage,nativeHttp,fetcher:()=>assert.fail("no fallback on auth failure"),force:true});
 assert.equal(called,1);assert.equal(result.httpStatus,403);assert.match(approvedDraftStatusText(result),/HTTP 403/);
});
test("native transport can save when web crypto is unavailable",async()=>{
 const storage=store(), descriptor=Object.getOwnPropertyDescriptor(globalThis,"crypto");
 try{
  Object.defineProperty(globalThis,"crypto",{configurable:true,value:undefined});
  const nativeHttp={get:async options=>({status:200,data:{drafts:[draft]},url:options.url})};
  const result=await syncApprovedChatGPTDrafts({builtIns,storage,nativeHttp,fetcher:()=>assert.fail("native should work"),force:true});
  assert.equal(result.status,"ok");assert.equal(result.added,1);assert.equal(result.received,1);
  const next=await syncApprovedChatGPTDrafts({builtIns,storage,nativeHttp,force:true});assert.equal(next.added,0);assert.equal(next.duplicates,1);
 }finally{if(descriptor)Object.defineProperty(globalThis,"crypto",descriptor);else delete globalThis.crypto;}
});
test("visible diagnostics distinguish broken connection, no drafts and incompatible exercise",async()=>{
 const storage=store();
 let result=await syncApprovedChatGPTDrafts({builtIns,storage,nativeHttp:null,fetcher:async()=>{throw Error("network");},force:true});
 assert.equal(result.status,"network");assert.match(approvedDraftStatusText(result),/Could not connect/);
 result=await syncApprovedChatGPTDrafts({builtIns,storage,nativeHttp:null,fetcher:async()=>Response.json({drafts:[]}),force:true});
 assert.equal(result.status,"ok");assert.match(approvedDraftStatusText(result),/No recent/);
 result=await syncApprovedChatGPTDrafts({builtIns,storage,nativeHttp:null,fetcher:async()=>Response.json({drafts:[{body:"Day 1\\nUnknown - 3x8-12".replace("\\n","\n")}]}),force:true});
 assert.equal(result.invalid,1);assert.equal(result.added,0);assert.match(approvedDraftStatusText(result),/could not match/);
});
test("exact Back Day draft resolves all five exercises and 12 working sets",()=>{
 const body="Day 1\nLat Pulldown - 3x8-12\nChest-Supported Row - 3x8-12\nSeated Cable Row - 2x10-12\nStraight-Arm Pulldown - 2x12-15\nReverse Pec Deck - 2x12-20";
 const plan=convertApprovedDraft({body},exercises);
 assert.equal(plan.name,"Back Day — Hypertrophy");assert.equal(plan.days.length,1);assert.equal(plan.days[0].exercises.reduce((sum,e)=>sum+e.sets,0),12);
});
