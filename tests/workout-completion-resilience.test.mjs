import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {captureSetSong,finishSongCaptures} from '../js/music/spotify.js';
const source=readFileSync(new URL('../js/workouts/workout-session.js',import.meta.url),'utf8');
const binding=source.slice(source.indexOf('function reconcileSupersetCompletion('),source.indexOf('function bindEquipmentProfileEvents('));
const plan={id:'p',days:[{name:'A',exercises:[]}]};
function harness({active={id:'active-1',planSnapshot:plan,exercises:[],trainingDayIndex:0},capture=async()=>{},save}={}){
  let current=active;const calls=[],message={textContent:''},button=new EventTarget(),logger=new EventTarget();
  logger.isConnected=true; logger.querySelector=id=>id==='#save-session-btn'?button:id==='#session-message'?message:null;
  const ctx={window:{},document:{getElementById:()=>logger},CustomEvent, getActiveWorkout:()=>current,isCircuit:p=>p?.trainingContext==='circuit',finishSongCaptures:capture,saveCompletedSession:opts=>{calls.push(opts);if(save)save(opts);current=null;},console:{warn(){},error(){}}};
  vm.createContext(ctx);vm.runInContext(binding,ctx);
  const bind=(session=active,editingSessionId=null)=>ctx.bindWorkoutCompletion({plan,logger,session,editingSessionId});
  return {logger,message,calls,bind,active,setActive:a=>{current=a;},current:()=>current};
}
test('resumed session saves latest persisted sets even when optional metadata rejects',async()=>{
  const h=harness({capture:async()=>{throw Error('metadata');}});
  h.bind();const latest={...h.active,exercises:[{sets:[{completed:true,weight:50,reps:12}]}]};
  h.setActive(latest);await h.logger.__levelUpCompletionHandler();
  assert.equal(h.calls.length,1);assert.equal(h.calls[0].session,latest);assert.equal(h.current(),null);
});
test('save failure keeps active workout and permits retry',async()=>{
  let attempts=0;const h=harness({save:()=>{if(++attempts===1)throw Error('storage unavailable');}});
  h.bind();await h.logger.__levelUpCompletionHandler();assert.equal(h.current(),h.active);assert.match(h.message.textContent,/Tap Finish to retry/);
  await h.logger.__levelUpCompletionHandler();assert.equal(attempts,2);assert.equal(h.current(),null);
});
test('re-render replaces completion handler and rapid taps do not duplicate save',async()=>{
  let release;const h=harness({capture:()=>new Promise(resolve=>{release=resolve;})});h.bind();h.bind();
  h.logger.dispatchEvent(new Event('levelup:complete-workout-requested'));
  const duplicate=h.logger.__levelUpCompletionHandler();await duplicate;assert.equal(h.calls.length,1);
  release();await new Promise(resolve=>setImmediate(resolve));assert.equal(h.calls.length,1);
});
test('another active workout cannot be cleared by stale completion handler',async()=>{
  const h=harness();h.bind();const other={...h.active,id:'active-2'};h.setActive(other);await h.logger.__levelUpCompletionHandler();assert.equal(h.calls.length,0);assert.equal(h.current(),other);assert.match(h.message.textContent,/no longer the active session/);
});
test('Spotify persist failure is settled without blocking workout save',async()=>{
  globalThis.window={Capacitor:{Plugins:{LevelUpSpotify:{snapshot:async()=>({connected:true,paused:false,observedAt:Date.now(),track:{uri:'spotify:track:abc',title:'Demo'}})}}}};
  try{const pending=captureSetSong({completed:true},()=>{throw Error('persist failed');});await assert.rejects(pending,/persist failed/);await finishSongCaptures();}finally{delete globalThis.window;}
});

test('superset Finish is never swallowed by a second document capture handler',()=>{
 const runtime=readFileSync(new URL('../js/workouts/superset-runtime.js',import.meta.url),'utf8');
 const capture=runtime.slice(runtime.indexOf('function handleClick('),runtime.indexOf('function handleInput('));
 const ctx={getActive:()=>{throw Error('Finish must not invoke legacy saver');}};
 vm.createContext(ctx);vm.runInContext(capture,ctx);
 let stopped=false;
 ctx.handleClick({target:{closest:sel=>sel==='#save-session-btn'?{}:null},preventDefault:()=>{stopped=true;},stopImmediatePropagation:()=>{stopped=true;}});
 assert.equal(stopped,false);assert.doesNotMatch(runtime,/function completeSupersetSession\(/);
});

test('custom superset completes through real canonical persistence and recap',async()=>{
 const customPlan={id:'custom-push',name:'My custom workout',days:[{name:'Arms',exercises:[{id:'custom-cable',name:'My cable curl',supersetGroup:'A'},{id:'triceps',supersetGroup:'A'}]}]};
 const active={id:'active-123',status:'in_progress',date:'2026-12-27',planId:customPlan.id,planName:customPlan.name,planSnapshot:customPlan,trainingDayIndex:0,startedAt:'2026-12-27T10:00:00Z',exercises:[{exerciseId:'custom-cable',name:'My cable curl',equipmentProfileId:'machine-1',notes:'Keep these notes',sets:[{weight:50,reps:15,completed:false,rir:2,dropSets:[{weight:35,reps:8}]}]},{exerciseId:'triceps',sets:[{weight:60,reps:12,completed:true}]}]};
 const previous={id:'session-old',exercises:[],notes:'Existing history'};
 const storage=new Map([['forge_workout_sessions',JSON.stringify([previous])],['level_up_active_workout',JSON.stringify(active)]]);
 const savedSets=[],recaps=[],events=[],message={textContent:''};const logger=new EventTarget();logger.isConnected=true;
 const card={dataset:{exerciseIndex:'0',exerciseId:'custom-cable'},querySelectorAll:()=>[{dataset:{setIndex:'0'},querySelector:()=>({}),classList:{contains:()=>true}}]};
 logger.querySelectorAll=()=>[card];
 logger.querySelector=id=>id==='#session-message'?message:null;
 const storageApi={getItem:k=>storage.get(k)||null,setItem:(k,v)=>{storage.set(k,v);if(k==='forge_workout_sessions')savedSets.push(JSON.parse(v));},removeItem:k=>{assert.ok(savedSets.length,'history is written before active removal');storage.delete(k);}};
 const ctx={document:{getElementById:()=>logger},localStorage:storageApi,getActiveWorkout:()=>JSON.parse(storage.get('level_up_active_workout')||'null'),isCircuit:()=>false,finishSongCaptures:async()=>{},stopHoldTimer:()=>{},getWorkoutElapsedMs:()=>3600000,clone:x=>JSON.parse(JSON.stringify(x)),classifyWorkoutSource:()=> 'manual_builder',getLocalDateValue:()=>active.date,tagCircuitSession:()=>{},sessionStorageKey:()=> 'forge_workout_sessions',resolveSessionExerciseIdentity:e=>({exerciseId:e.exerciseId,name:e.name}),clearActiveWorkout:()=>storageApi.removeItem('level_up_active_workout'),renderActiveWorkoutBanner:()=>{},showCompletedWorkoutRecap:(...args)=>recaps.push(args),resumeCompletedWorkout:()=>{},window:{dispatchEvent:e=>events.push(e)},CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts.detail;}},console};
 vm.createContext(ctx);
 const enrich=source.slice(source.indexOf('function enrichCompletedExercise('),source.indexOf('function renderSessionExercises('));
 const save=source.slice(source.indexOf('function saveCompletedSession('),source.indexOf('function saveActiveWorkout('));
 vm.runInContext(binding+'\n'+enrich+'\n'+save,ctx);
 ctx.bindWorkoutCompletion({plan:customPlan,logger,session:active,editingSessionId:null});
 const click = new Event('click',{cancelable:true});
 // Simulate the actual visible header target, not the hidden Complete button.
 Object.defineProperty(click,'target',{value:{closest:sel=>sel.includes('.logger-list-finish')?{disabled:false}:null}});
 ctx.CustomEvent=CustomEvent;
 logger.dispatchEvent(click);
 const rows=JSON.parse(storage.get('forge_workout_sessions'));
 assert.equal(rows.length,2);assert.deepEqual(rows[0],previous);
 assert.equal(rows[1].id,'session-123');assert.equal(rows[1].exercises[0].sets[0].completed,true);
 assert.equal(rows[1].exercises[0].sets[0].reps,15);assert.equal(rows[1].exercises[0].sets[0].dropSets[0].reps,8);
 assert.equal(rows[1].exercises[0].equipmentProfileId,'machine-1');assert.equal(rows[1].exercises[0].notes,'Keep these notes');assert.equal(rows[1].exercises[0].supersetGroup,'A');
 assert.equal(storage.has('level_up_active_workout'),false);assert.equal(recaps.length,1);assert.equal(events[0].type,'levelup:workout-completed');
});


test('a hung optional music plugin never leaves Finish waiting or clears a different session', async()=>{
 const h=harness({capture:()=>new Promise(()=>{})});h.bind();
 const click=new Event('click',{cancelable:true});
 Object.defineProperty(click,'target',{value:{closest:selector=>selector.includes('.logger-list-finish')?{disabled:false}:null}});
 h.logger.dispatchEvent(click);
 assert.equal(h.calls.length,1);
 assert.equal(h.current(),null);
});
test('optional coach can hand off to the same saver after user skips',()=>{
 const h=harness();h.bind();
 h.logger.addEventListener('levelup:before-workout-completion',event=>event.preventDefault());
 const click=new Event('click',{cancelable:true});
 Object.defineProperty(click,'target',{value:{closest:()=>({disabled:false})}});
 h.logger.dispatchEvent(click);
 assert.equal(h.calls.length,0);
 h.logger.dispatchEvent(new Event('levelup:complete-workout-requested'));
 assert.equal(h.calls.length,1);
});
