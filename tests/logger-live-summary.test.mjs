import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {DETAILED_BODY_TEST,detailedBodyMarkup,detailedMasks} from '../js/core/detailed-anatomy.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('js/workouts/logger-live-summary.js');
const volume=read('js/workouts/volume-calculator.js').replace(/^import .*$/gm,'').replace(/export function/g,'function');
const fragment=source.slice(source.indexOf('export function completedWorkoutMetrics'),source.indexOf('function anatomy')).replace('export function','function');
const calculate=vm.runInNewContext(volume+'\n'+fragment+'\ncompletedWorkoutMetrics',{isStaticHold:()=>false,getExerciseImpacts:e=>new Map([[e.muscleGroup,1],['Triceps',.5]])});
test('live totals use only completed working sets, with normal volume and fractional muscle credits',()=>{
 const workout={exercises:[{exerciseId:'dumbbell-bench-press',muscleGroup:'Chest',sets:[{completed:true,weight:30,reps:10,dropSets:[{weight:20,reps:5}]},{completed:false,weight:30,reps:10},{completed:true,weight:10,reps:5,isWarmup:true}]},{trackingType:'notes',sets:[{completed:true,weight:40,reps:5}]}]};
 let result=calculate(workout);
 assert.equal(result.sets,1);
 assert.equal(result.volume,800);
 assert.equal(result.muscles.get('Chest'),1);
 assert.equal(result.muscles.get('Triceps'),.5);
 workout.exercises[0].sets[1].completed=true;
 result=calculate(workout);
 assert.equal(result.sets,2);
 assert.equal(result.volume,1400);
 workout.exercises[0].sets[0].completed=false;
 result=calculate(workout);
 assert.equal(result.sets,1);
 assert.equal(result.volume,600);
});
test('live summary reuses canonical set palette and only updates when completed set data changes',()=>{
 assert.match(source,/getSetBandColor\(sets\)/);
 assert.match(source,/if\(key===state.key\)return/);
 assert.doesNotMatch(source,/setInterval|MutationObserver|fetch\(/);
 assert.match(read('js/workouts/workout-session.js'),/refreshLiveWorkoutSummary\(logger, session\)/);
 assert.match(read('js/workouts/superset-runtime.js'),/refreshLiveWorkoutSummary\(logger, active\)/);
});

test('both live body views and the dialog use the shared detailed artwork; legacy rollback remains available',()=>{
 const code=source.slice(source.indexOf('function anatomy'),source.indexOf('function updateDialog'));
 for(const sex of ['male','female']){
  const c=vm.createContext({DETAILED_BODY_TEST:true,detailedBodyMarkup,getAnatomyConfig:()=>({sex,asset:'legacy.svg',viewBox:'0 0 960 1920',imageX:0,regions:{Calves:['calf']}}),escapeHtml:String});
  vm.runInContext(code,c);
  for(const side of ['front','back']){
   const html=c.anatomy(side);
   assert.match(html,/logger-live-detailed-body levelup-detailed-anatomy/);
   assert.ok(html.includes(`${sex}-${side}-light.webp`));assert.ok(html.includes(`${sex}-${side}-dark.webp`));
   assert.match(html,/opacity="0.68"/);
   const masks=detailedMasks(sex,side).filter(m=>m.muscle==='Calves');
   assert.ok(masks.some(m=>m.group==='tibialis'));
   for(const mask of masks)assert.match(html,new RegExp(`data-detailed-mask="${mask.id}"[^>]*data-live-muscle="Calves"`));
  }
  c.DETAILED_BODY_TEST=false;
  assert.match(c.anatomy('front'),/legacy.svg#calf/);
 }
 assert.match(source,/logger-live-map-button[^>]*>\$\{anatomy\("front"\)\}\$\{anatomy\("back"\)\}/);
 assert.match(source,/logger-live-anatomy-pair[^>]*>\$\{anatomy\("front"\)\}\$\{anatomy\("back"\)\}/);
});
test('live calf and shin masks follow the same completed-set band, clear on undo, and avoid redundant paint',()=>{
 const code=source.slice(source.indexOf('function paintMap'),source.indexOf('function updateDialog'));
 const c=vm.createContext({getSetBandColor:n=>'color-'+n,getSetBandIndex:n=>n>0?1:0});
 vm.runInContext(code,c);
 const makeNode=group=>({dataset:{liveMuscle:group},writes:0,hasAttribute:k=>k==='data-detailed-mask',style:{values:{},setProperty(k,v){this.values[k]=v;}}});
 const nodes=[makeNode('Calves'),makeNode('Calves'),makeNode('Chest')];
 const root={querySelectorAll:()=>nodes};
 const trained=new Map([['Calves',1]]);
 c.paintMap(root,trained);
 assert.equal(nodes[0].style.values.fill,'var(--set-band-1,color-1)');
 assert.deepEqual(nodes[0].style.values,nodes[1].style.values);
 assert.equal(nodes[0].style.values['fill-opacity'],'1');
 assert.equal(nodes[2].style.values['fill-opacity'],'0');
 for(const node of nodes)node.style.setProperty=()=>{throw Error('Unchanged maps should not repaint');};
 c.paintMap(root,trained);
 for(const node of nodes)node.style.setProperty=function(k,v){this.values[k]=v;};
 c.paintMap(root,new Map());
 assert.equal(nodes[0].style.values['fill-opacity'],'0');
 assert.equal(nodes[1].style.values['fill-opacity'],'0');
});


test('compact header, ordinary set saves and superset saves import exactly one summary URL',()=>{
 const urls=['js/workouts/logger-compact-header.js','js/workouts/workout-session.js','js/workouts/superset-runtime.js'].map(path=>read(path).match(/from ["'](\.\/logger-live-summary\.js\?v=[^"']+)["']/)?.[1]);
 assert.ok(urls.every(Boolean));
 assert.equal(new Set(urls).size,1);
 assert.ok(read('service-worker.js').includes(urls[0].replace('./','./js/workouts/')));
 const compactUrl=read('js/workouts/workout-session.js').match(/from ["'](\.\/logger-compact-header\.js\?v=[^"']+)["']/)?.[1];
 assert.ok(compactUrl);
 assert.ok(read('index.html').includes(compactUrl.replace('./','js/workouts/')));
 assert.match(read('js/workouts/logger-compact-header.js'),/hasCurrentLiveWorkoutSummary\(header, active.id\)/);
});
test('ownership is DOM-local and stale rows are removed before the unchanged-fingerprint return',()=>{
 assert.match(source,/Symbol\.for\("levelup\.logger\.live-summary\.state"\)/);
 assert.doesNotMatch(source,/new WeakMap\(/);
 assert.match(source,/row\[LIVE_SUMMARY_STATE\]=state/);
 assert.ok(source.indexOf('row.remove()') < source.indexOf('if(key===state.key)return'));
});
