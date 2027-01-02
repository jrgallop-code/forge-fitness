import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirstPartyQueue} from '../js/privacy/first-party-events.js';
const wait=()=>new Promise(r=>setImmediate(r));
function fixture(){
  const map=new Map(),sent=[];let user={id:'a',token:'a-token'},online=false,time=Date.parse('2026-12-30T14:00Z'),seq=0;
  const q=createFirstPartyQueue({storage:{getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)},identity:()=>user,now:()=>time,uuid:()=>String(++seq),version:async()=> '1.0.13',online:()=>online,send:async(events,token)=>{sent.push({events,token});return 200;}});
  return {q,sent,map,enable(id='a',eventsV1=true){q.setPreference({allowed:true,actionFlags:true,eventsV1},id);},clock(ms){time+=ms;},connect(){online=true;},switch(id){user={id,token:id+'-token'};}};
}
test('queues authenticated events offline, expires repeat app opens, retries on connectivity',async()=>{
  const f=fixture();f.enable();
  assert.equal(await f.q.record('app_open'),true);
  assert.equal(await f.q.record('app_open'),false);
  await f.q.record('meal_logged');f.clock(30*60*1000);assert.equal(await f.q.record('app_open'),false);f.clock(24*60*60*1000);assert.equal(await f.q.record('app_open'),true);
  assert.equal(f.sent.length,0);
  f.connect();await f.q.flush();await wait();
  assert.deepEqual(f.sent.flatMap(x=>x.events.map(e=>e.event)),['app_open','meal_logged','app_open']);
  assert.equal(f.sent[0].events[0].user_id,'a');
  assert.deepEqual(Object.keys(f.sent[0].events[0]).sort(),['app_version','event','id','platform','ts','user_id']);
  await f.q.flush();assert.equal(f.sent.length,1);
});
test('existing app-use times enable only opens; new event count choice independent, opt-out purges',async()=>{
 const f=fixture();f.enable('a',false);assert.equal(await f.q.record('app_open'),true);assert.equal(await f.q.record('workout_started'),false);
 f.enable();assert.equal(await f.q.record('workout_started'),true);
 f.q.setPreference({allowed:false},'a');f.connect();await f.q.flush();assert.equal(f.sent.length,0);
 assert.equal(await f.q.record('app_open'),false);
});
test('queued user events cannot leak into another signed-in account',async()=>{
 const f=fixture();f.enable();await f.q.record('meal_logged');f.switch('b');f.enable('b');f.connect();await f.q.record('app_open');await f.q.flush();await wait();
 assert(f.sent.every(s=>s.token==='b-token'&&s.events.every(e=>e.user_id==='b')));
});
