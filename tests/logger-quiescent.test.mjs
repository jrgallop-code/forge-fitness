import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const actions=read('js/workouts/session-exercise-actions.js');
test('timer ticks, unrelated text and menu labels cannot schedule a logger-wide pass',()=>{
 const fragment=actions.slice(actions.indexOf('const structuralSelector'),actions.indexOf('let enhanceFrame'));
 const match=vm.runInNewContext(fragment+'\nhasLoggerStructure');
 const text={nodeType:3};
 const unrelated={nodeType:1,matches:()=>false,querySelector:()=>null};
 const card={nodeType:1,matches:sel=>sel.includes('.session-exercise-card')};
 assert.equal(match([{addedNodes:[text]}]),false);
 assert.equal(match([{addedNodes:[unrelated]}]),false);
 assert.equal(match([{addedNodes:[card]}]),true);
 assert.doesNotMatch(actions,/setInterval\(/);
});
test('unchanged menu labels and attributes cause no DOM mutation',()=>{
 const fragment=actions.slice(actions.indexOf('function setLabel('),actions.indexOf('function ensureExerciseOverflow('));
 const {setLabel,setHidden,setAttributeIfChanged}=vm.runInNewContext(fragment+'\n({setLabel,setHidden,setAttributeIfChanged})');
 let writes=0; const node={get textContent(){return 'Smart Swap'},set textContent(v){writes++},get hidden(){return true},set hidden(v){writes++},getAttribute:()=> 'true',setAttribute(){writes++}};
 setLabel(node,'Smart Swap');setHidden(node,true);setAttributeIfChanged(node,'aria-expanded','true');assert.equal(writes,0);
 setLabel(node,'Other');setHidden(node,false);setAttributeIfChanged(node,'aria-expanded','false');assert.equal(writes,3);
});
test('workout clock shares one interval across versioned imports',()=>{
 const src=read('js/workouts/workout-session.js');
 const definition=src.slice(src.indexOf('const runtime = window.'),src.indexOf('export function initializeWorkoutRuntime'));
 const fn=src.slice(src.indexOf('function resumeRuntimeTimers()'),src.indexOf('function updateTimerDisplays()'));
 const page={}; let id=0;
 const pending=new Set();
 const sandbox={window:page,getActiveWorkout:()=>({id:'active'}),checkRestTimerExpiry:()=>{},setInterval:()=>{pending.add(++id);return id},clearInterval:n=>pending.delete(n)};
 const first=vm.runInNewContext(definition+fn+'\nresumeRuntimeTimers',{...sandbox});
 const second=vm.runInNewContext(definition+fn+'\nresumeRuntimeTimers',{...sandbox});
 first(); second(); first(); assert.equal(pending.size,1);
 assert.doesNotMatch(src,/setInterval\(updateTimerDisplays/);
});
