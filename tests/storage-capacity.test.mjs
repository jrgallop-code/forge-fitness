import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const script=readFileSync(new URL('../js/core/storage-capacity.js',import.meta.url),'utf8');
const finish=readFileSync(new URL('../js/workouts/workout-finish-authority.js',import.meta.url),'utf8');
const H='forge_workout_sessions',A='level_up_active_workout',F='level_up_food_log_v1';
const exercises=Array.from({length:9},(_,index)=>({exerciseId:'exercise-'+index,name:'Cable exercise '+index,supersetGroup:index===2||index===3?'A':null,sets:Array.from({length:3},(_,i)=>({weight:50+index+i,reps:12,completed:true,rir:2,notes:'Preserve this data 💪'}))}));
const plan={id:'custom',name:'Day 3 — Chest / Arms / Core',days:[{name:'Chest / Arms',exercises:exercises.map(e=>({id:e.exerciseId,supersetGroup:e.supersetGroup,sets:3,reps:'12-15'}))}]};
const history=Array.from({length:1500},(_,i)=>({id:'session-'+i,date:'2026-12-26',planSnapshot:plan,exercises}));
const active={id:'active-recovery',status:'in_progress',planId:plan.id,planName:plan.name,planSnapshot:plan,exercises,pausedAt:'2026-12-27T13:27:00Z',accumulatedMs:3180000,date:'2026-12-27'};
function make(initial,quota){
 const map=new Map(Object.entries(initial));
 class Storage {getItem(k){return map.get(String(k))??null;}setItem(k,v){k=String(k);v=String(v);const next=new Map(map);next.set(k,v);const size=[...next].reduce((n,[k,v])=>n+k.length+v.length,0);if(size>quota){const e=Error('The quota has been exceeded.');e.name='QuotaExceededError';throw e;}map.set(k,v);}removeItem(k){map.delete(k);}get length(){return map.size;}key(i){return [...map.keys()][i];}}
 const localStorage=new Storage();const window={addEventListener(){}};let ctx=vm.createContext({Storage,localStorage,window,TextEncoder,TextDecoder,btoa,atob,console});
 return {map,localStorage,window,ctx,install(){vm.runInContext(script,ctx);return window.__levelUpStorageCapacity;}};
}
test('lossless codec handles Unicode, BOM, arbitrary binary-sized text and full dictionaries',()=>{const h=make({},Infinity),api=h.install();for(const value of ['hello','\ufeffabc','éè漢字💪\u0000',JSON.stringify(history),Array.from({length:90000},(_,i)=>String.fromCodePoint(32+(i*71)%8000)).join('')])assert.equal(api.decompress(api.compress(value)),value);});
test('full storage rejects Finish before migration; after migration history and all completed sets save without deleting food or other data',()=>{
 const raw=JSON.stringify(history), food=JSON.stringify({today:Array.from({length:400},(_,i)=>({id:i,food:'chicken and rice',nutrition:{calories:400,protein:40}}))}),draft=JSON.stringify(active), initial={[H]:raw,[F]:food,[A]:draft,settings:'keep'};
 const quota=Object.entries(initial).reduce((n,[k,v])=>n+k.length+v.length,0)+100;
 const h=make(initial,quota);vm.runInContext(finish,h.ctx);const authority=h.window.__levelUpWorkoutFinishAuthority;
 assert.throws(()=>authority.commit(h.localStorage,active,null),/quota/);assert.equal(h.localStorage.getItem(A),draft);
 h.install();assert.equal(h.localStorage.getItem(H),raw);assert.equal(h.localStorage.getItem(F),food);assert.equal(h.localStorage.getItem(A),draft);assert.ok(h.map.get(H).length<raw.length*0.4);
 authority.commit(h.localStorage,active,null);const rows=JSON.parse(h.localStorage.getItem(H));assert.equal(rows.length,1501);assert.deepEqual(rows[0],history[0]);assert.deepEqual(rows[1500].exercises.map(({exerciseName,...e})=>e),exercises);assert.equal(h.localStorage.getItem(A),null);assert.equal(h.localStorage.getItem(F),food);assert.equal(h.localStorage.getItem('settings'),'keep');
 // A regular backup iterates original keys and reads decoded values.
 const backup={};for(let i=0;i<h.localStorage.length;i++){const k=h.localStorage.key(i);backup[k]=h.localStorage.getItem(k);}assert.equal(backup[H],JSON.stringify(rows));assert.equal(backup[F],food);
});
test('restoring plaintext backup is transparent and capacity-safe; legacy uncompressed values still work',()=>{const h=make({},1000000);h.install();const value=JSON.stringify(history.slice(0,500));h.localStorage.setItem(H,value);assert.equal(h.localStorage.getItem(H),value);assert.match(h.map.get(H),/^LEVELUP:LZW15:1:/);h.localStorage.setItem('untouched','hello');assert.equal(h.map.get('untouched'),'hello');h.localStorage.removeItem(H);assert.equal(h.localStorage.getItem(H),null);});
test('quota retry compacts earlier records even if they were written outside the wrapper; no deletion on failed retry',()=>{const raw=JSON.stringify(history.slice(0,20));const h=make({},raw.length+100);h.install();h.map.set(H,raw);h.localStorage.setItem('new-small','x'.repeat(600));assert.equal(h.localStorage.getItem(H),raw);assert.equal(h.localStorage.getItem('new-small'),'x'.repeat(600));assert.throws(()=>h.localStorage.setItem('huge','x'.repeat(raw.length*2)),/quota/);assert.equal(h.localStorage.getItem(H),raw);});
