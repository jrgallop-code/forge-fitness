import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {firefox,webkit} from 'playwright';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const engine=process.env.STORAGE_ENGINE==='webkit'?webkit:firefox;
const browser=await engine.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:393,height:844}});
 await page.route('https://storage-capacity.test/',route=>route.fulfill({contentType:'text/html',body:'<section id="workout-session-logger"><button class="logger-list-finish">Finish</button><button id="save-session-btn">Complete Workout</button></section>'}));
 await page.goto('https://storage-capacity.test/');
 await page.evaluate(()=>{
  const exercise={exerciseId:'custom-curl',name:'Cable curl',supersetGroup:'A',sets:Array.from({length:20},(_,i)=>({weight:50,reps:i+1,completed:true,notes:'Keep all the data 💪'}))};
  const plan={id:'custom',days:[{name:'Chest / Arms / Core',exercises:[{id:'custom-curl',supersetGroup:'A'}]}]};
  const history=Array.from({length:250},(_,i)=>({id:'session-'+i,planSnapshot:plan,exercises:[exercise]}));
  const active={id:'active-full',status:'in_progress',date:'2026-12-27',planSnapshot:plan,planId:plan.id,trainingDayName:'Chest / Arms / Core',accumulatedMs:3180000,pausedAt:'2026-12-27T13:27:00Z',exercises:[exercise]};
  const old=JSON.stringify(history),food=JSON.stringify({day:Array.from({length:100},()=>({name:'rice',calories:100}))});
  localStorage.setItem('forge_workout_sessions',old);localStorage.setItem('level_up_active_workout',JSON.stringify(active));localStorage.setItem('level_up_food_log_v1',food);
  window.rawBefore=old;window.foodBefore=food;
  const nativeGet=Storage.prototype.getItem,nativeSet=Storage.prototype.setItem;
  window.nativeRaw=()=>nativeGet.call(localStorage,'forge_workout_sessions');
  // Keep actual browser storage, but force its quota threshold to the seeded
  // record size so every engine exercises the quota failure deterministically.
  const used=()=>Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).reduce((n,k)=>n+k.length+nativeGet.call(localStorage,k).length,0);
  const cap=used()+32;
  Storage.prototype.setItem=function(key,value){
   if(this===localStorage){const old=nativeGet.call(this,key); const size=used()-(old===null?0:String(key).length+old.length)+String(key).length+String(value).length;if(size>cap)throw new DOMException('The quota has been exceeded.','QuotaExceededError');}
   return nativeSet.call(this,key,value);
  };
  window.preMigrationRejected=false;
  try{localStorage.setItem('forge_workout_sessions',JSON.stringify([...history,active]));}catch(error){window.preMigrationRejected=error.name==='QuotaExceededError';}
  document.getElementById('workout-session-logger').__levelUpSession=active;
 });
 assert.equal(await page.evaluate(()=>window.preMigrationRejected),true);
 await page.addScriptTag({content:await read('js/core/storage-capacity.js')});
 const before=await page.evaluate(()=>({exact:localStorage.getItem('forge_workout_sessions')===window.rawBefore,food:localStorage.getItem('level_up_food_log_v1')===window.foodBefore,raw:window.nativeRaw().length,logical:window.rawBefore.length}));
 assert.ok(before.exact && before.food && before.raw<before.logical*0.5);
 await page.addScriptTag({content:await read('js/workouts/workout-finish-authority.js')});
 await page.locator('.logger-list-finish').click();
 const result=await page.evaluate(()=>{const history=JSON.parse(localStorage.getItem('forge_workout_sessions'));return {count:history.length,id:history.at(-1).id,sets:history.at(-1).exercises[0].sets.length,active:localStorage.getItem('level_up_active_workout'),old:JSON.stringify(history.slice(0,-1))===window.rawBefore,food:localStorage.getItem('level_up_food_log_v1')===window.foodBefore};});
 assert.deepEqual(result,{count:251,id:'session-full',sets:20,active:null,old:true,food:true});
 console.log('Quota-exceeded Finish recovered by lossless on-device compression; all old records and 20 sets preserved.');
}finally{await browser.close();}
