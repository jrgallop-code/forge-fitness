import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../js/workouts/workout-finish-authority.js',import.meta.url),'utf8');
const A='level_up_active_workout',H='forge_workout_sessions';
const active={id:'active-123',status:'in_progress',date:'2026-12-27',pausedAt:'2026-12-27T17:07:00Z',accumulatedMs:3180000,planId:'custom',trainingDayIndex:0,trainingDayName:'Day 3 — Chest / Arms / Core',planSnapshot:{id:'custom',days:[{name:'Day 3',exercises:[{id:'curl',supersetGroup:'A'},{id:'pushdown',supersetGroup:'A'},{id:'back'}]}]},exercises:[{exerciseId:'curl',name:'Cable curl',notes:'Keep',equipmentProfileId:'machine-1',sets:[{weight:50,reps:12,completed:true,rir:2,dropSets:[{weight:30,reps:8}]}]},{exerciseId:'pushdown',sets:[{weight:60,reps:12,completed:true}]},{exerciseId:'back',sets:[{completed:false,weight:null,reps:null}]}]};
function setup(value=active,old=[{id:'old',exercises:[]}]){
 const map=new Map([[A,JSON.stringify(value)],[H,JSON.stringify(old)]]),listeners=[];
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const alerts=[],errors=[]; const window={alert:message=>alerts.push(message),dispatchEvent:()=>{},addEventListener:(name,handler,capture)=>listeners.push({name,handler,capture})};
 const document={querySelector:()=>null}; const context={window,document,localStorage:storage,console:{...console,error:(...args)=>errors.push(args)},CustomEvent:class{}};vm.createContext(context);vm.runInContext(source,context);
 return {api:window.__levelUpWorkoutFinishAuthority,storage,map,listeners,alerts,errors,window};
}
test('custom superset with incomplete exercises saves every recorded set and keeps old history',()=>{
 const {api,storage}=setup();const result=api.commit(storage,active,null,Date.parse('2026-12-27T17:10:00Z'));
 assert.equal(storage.getItem(A),null);const records=JSON.parse(storage.getItem(H));assert.equal(records.length,2);assert.equal(records[0].id,'old');assert.equal(records[1].id,'session-123');assert.equal(records[1].durationMinutes,53);assert.equal(records[1].exercises[0].equipmentProfileId,'machine-1');assert.equal(records[1].exercises[0].sets[0].dropSets[0].reps,8);assert.equal(records[1].exercises[0].supersetGroup,'A');assert.equal(records[1].exercises[2].sets[0].completed,false);assert.equal(result.completed.trainingDayName,active.trainingDayName);
});
test('failure to write history never deletes active or alters existing history',()=>{ const {api,storage}=setup();storage.setItem=()=>{throw Error('QuotaExceededError');};assert.throws(()=>api.commit(storage,active,null),/QuotaExceeded/);assert.ok(storage.getItem(A));assert.equal(JSON.parse(storage.getItem(H)).length,1);});
test('wrapper throwing after history write is verified and still completes',()=>{ const {api,storage,map}=setup();storage.setItem=(k,v)=>{map.set(k,v);throw Error('late backup failure');};api.commit(storage,active,null);assert.equal(storage.getItem(A),null);assert.equal(JSON.parse(storage.getItem(H)).length,2);});
test('resumed existing workout updates original id rather than inserting duplicate',()=>{ const resume={...active,id:'session-old',resumedFromSessionId:'session-old',resumedCompletedSnapshot:{id:'session-old',originalNote:'retain'}};const {api,storage}=setup(resume,[{id:'session-old'}]);api.commit(storage,resume,null);const rows=JSON.parse(storage.getItem(H));assert.equal(rows.length,1);assert.equal(rows[0].originalNote,'retain');});
test('corrupt history is never replaced',()=>{ const {api,storage,map}=setup();map.set(H,'broken');assert.throws(()=>api.commit(storage,active,null));assert.equal(storage.getItem(H),'broken');assert.ok(storage.getItem(A));});
test('first click interception is installed before later modules',()=>{const {listeners}=setup();assert.equal(listeners[0].name,'click');assert.equal(listeners[0].capture,true);});
test('mismatched exercise data and stale active id cannot be committed',()=>{const {api,storage}=setup();assert.throws(()=>api.commit(storage,{...active,id:'different'},null),/changed/);assert.ok(storage.getItem(A));});

function clickFinish({listeners,window}) {
 const logger={dataset:{},isConnected:false,__levelUpSession:{id:active.id},querySelectorAll:()=>[],querySelector:()=>null};
 const target={disabled:false,hasAttribute:()=>false,closest:()=>logger};
 listeners[0].handler({target:{closest:()=>target},preventDefault(){},stopImmediatePropagation(){}});
}
test('successful Finish commits silently and retains the normal recap hook',()=>{
 const ctx=setup();let recap=null;ctx.window.__levelUpAfterRecoveredWorkout=completed=>{recap=completed.id;};clickFinish(ctx);
 assert.equal(ctx.storage.getItem(A),null);assert.equal(recap,'session-123');assert.deepEqual(ctx.alerts,[]);
});
test('actual save failure preserves the active workout, logs diagnostics and shows only a plain warning',()=>{
 const ctx=setup();ctx.storage.setItem=()=>{throw Error('QuotaExceededError: raw diagnostic');};clickFinish(ctx);
 assert.ok(ctx.storage.getItem(A));assert.equal(JSON.parse(ctx.storage.getItem(H)).length,1);assert.equal(ctx.alerts.length,1);assert.doesNotMatch(ctx.alerts[0],/QuotaExceededError|raw diagnostic/);assert.match(ctx.alerts[0],/do not discard/);assert.equal(ctx.errors.length,1);
});
