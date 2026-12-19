import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const calculator=read('js/workouts/workout-logger-compact.js');
const cleanup=read('js/workouts/logger-ui-cleanup.js');

test('calculated warm-up panel is enhanced immediately, including after manual calculation',()=>{
  const snippet=calculator.slice(calculator.indexOf('function renderWarmupCalculator('),calculator.indexOf('// Presentation-only state'));
  let calls=0, submit;
  const panel={innerHTML:'',hidden:false,querySelector(selector){
    if(selector==='.warmup-load-form' && this.innerHTML.includes('warmup-load-form'))return {addEventListener(_,fn){submit=fn}};
    if(selector==='.warmup-working-load')return {value:'100'};
    return null;
  }};
  const render=vm.runInNewContext(snippet+'\nrenderWarmupCalculator',{getWarmupSteps:()=>[{percent:50,load:50,reps:8}],formatLoad:String,enhanceWarmupPanel:p=>{assert.equal(p,panel);calls++}});
  render(panel,null,'compound','');
  assert.equal(calls,1);
  submit({preventDefault(){}});
  assert.equal(calls,2);
  assert.match(panel.innerHTML,/50 lb/);
  render(panel,100,'compound','history');
  assert.equal(calls,3);
});
test('Add to Workout is installed exactly once and adds warm-ups to the selected exercise',()=>{
  const snippet=cleanup.slice(cleanup.indexOf('export function enhanceWarmupPanel('),cleanup.indexOf('function enhanceWarmupLogging(')).replace('export function','function');
  const state={warmupSets:[]};const active={id:'active',exercises:[state]};let saved=0,rendered=0,adds=0;
  const button={setAttribute(){}};
  const card={dataset:{trackingType:'reps'},querySelector:()=>button};
  const actions={querySelector:s=>s==='.warmup-add-to-workout'?actions.add:null,appendChild(node){actions.add=node;adds++},insertAdjacentElement(){}};
  const panel={hidden:false,closest:()=>card,querySelector:s=>s==='.warmup-panel-actions'?actions:null,querySelectorAll:()=>[{}]};
  const enhance=vm.runInNewContext(snippet+'\nenhanceWarmupPanel',{getWarmupState:()=>({active,state}),document:{createElement:()=>({addEventListener(_,fn){this.click=fn}})},parseWarmupSuggestions:()=>[{weight:50,reps:8,completed:false}],saveActiveWorkout:(a,c)=>{assert.equal(a,active);assert.equal(c,card);saved++},renderWarmupRows:c=>{assert.equal(c,card);rendered++},window:{confirm:()=>true}});
  enhance(panel);enhance(panel);assert.equal(adds,1);
  actions.add.click();assert.equal(state.warmupSets.length,1);assert.equal(state.warmupSets[0].weight,50);assert.equal(saved,1);assert.equal(rendered,1);assert.equal(panel.hidden,true);
});
test('warm-up add and remove sync into the live session before the next core save',()=>{
  const snippet=cleanup.slice(cleanup.indexOf('function saveActiveWorkout('),cleanup.indexOf('function enhanceCardioNotes('));
  const live={id:'active',exercises:[{exerciseId:'row',warmupSets:[],sets:[{weight:100}]}]};
  const active={id:'active',exercises:[{exerciseId:'row',warmupSets:[{weight:50,reps:8}]}]};
  const card={dataset:{exerciseIndex:'0'},closest:()=>({__levelUpSession:live})};
  let stored;
  const save=vm.runInNewContext(snippet+'\nsaveActiveWorkout',{ACTIVE_WORKOUT_STORAGE_KEY:'active',localStorage:{setItem(_,value){stored=JSON.parse(value)}}});
  save(active,card);
  assert.equal(live.exercises[0].warmupSets[0].weight,50);
  assert.equal(live.exercises[0].sets[0].weight,100);
  assert.equal(stored.exercises[0].warmupSets.length,1);
  active.exercises[0].warmupSets=[];
  save(active,card);assert.equal(live.exercises[0].warmupSets.length,0);
});
