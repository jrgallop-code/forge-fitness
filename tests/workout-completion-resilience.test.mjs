import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {captureSetSong,finishSongCaptures} from '../js/music/spotify.js';
const source=readFileSync(new URL('../js/workouts/workout-session.js',import.meta.url),'utf8');
const binding=source.slice(source.indexOf('function bindWorkoutCompletion('),source.indexOf('function bindEquipmentProfileEvents('));
const plan={id:'p',days:[{name:'A',exercises:[]}]};
function harness({active={id:'active-1',planSnapshot:plan,exercises:[],trainingDayIndex:0},capture=async()=>{},save}={}){
  let current=active;const calls=[],message={textContent:''},button=new EventTarget(),logger=new EventTarget();
  logger.isConnected=true; logger.querySelector=id=>id==='#save-session-btn'?button:id==='#session-message'?message:null;
  const ctx={getActiveWorkout:()=>current,isCircuit:p=>p?.trainingContext==='circuit',finishSongCaptures:capture,saveCompletedSession:opts=>{calls.push(opts);if(save)save(opts);current=null;},console:{warn(){},error(){}}};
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
  const duplicate=h.logger.__levelUpCompletionHandler();await duplicate;assert.equal(h.calls.length,0);
  release();await new Promise(resolve=>setImmediate(resolve));assert.equal(h.calls.length,1);
});
test('another active workout cannot be cleared by stale completion handler',async()=>{
  const h=harness();h.bind();const other={...h.active,id:'active-2'};h.setActive(other);await h.logger.__levelUpCompletionHandler();assert.equal(h.calls.length,0);assert.equal(h.current(),other);assert.match(h.message.textContent,/no longer the active session/);
});
test('Spotify persist failure is settled without blocking workout save',async()=>{
  globalThis.window={Capacitor:{Plugins:{LevelUpSpotify:{snapshot:async()=>({connected:true,paused:false,observedAt:Date.now(),track:{uri:'spotify:track:abc',title:'Demo'}})}}}};
  try{const pending=captureSetSong({completed:true},()=>{throw Error('persist failed');});await assert.rejects(pending,/persist failed/);await finishSongCaptures();}finally{delete globalThis.window;}
});
