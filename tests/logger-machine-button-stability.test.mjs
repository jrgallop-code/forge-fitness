import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

function makeFixture() {
 let moves=0, opened=0;
 const classes=new Set();
 const button={parentElement:null,title:'',classList:{toggle:(k,v)=>v?classes.add(k):classes.delete(k)},attributes:{},getAttribute(k){return this.attributes[k]??null},setAttribute(k,v){this.attributes[k]=v},addEventListener(k,fn){this[k]=fn}};
 const actions={prepend(node){moves++;node.parentElement=this}};
 const header={};
 const thumbnail={parentElement:header,get nextElementSibling(){return button.parentElement===header?button:null},insertAdjacentElement(_,node){moves++;node.parentElement=header}};
 const card={dataset:{exerciseId:'chest-supported-row',equipmentProfileId:'default'},querySelector(sel){if(sel==='.compact-exercise-actions')return actions;if(sel==='.logger-machine-profile-btn')return button.parentElement?button:null;if(sel.includes('logger-form-guide-btn'))return thumbnail;return null}};
 const logger={};
 const context={document:{createElement:()=>button},getExerciseById:()=>({name:'Chest-Supported Row'}),supportsEquipmentProfiles:()=>true,getEquipmentProfile:()=>({id:card.dataset.equipmentProfileId,name:card.dataset.equipmentProfileId==='default'?'Default machine':'Cable machine'}),openMachineSheet:()=>opened++};
 return {button,actions,card,logger,context,get moves(){return moves},get opened(){return opened}};
}

test('machine button is placed once despite repeated logger scans and profile changes',()=>{
 const source=read('js/workouts/machine-profile-ui.js');
 const fragment=source.slice(source.indexOf('function addMachineButton('),source.indexOf('function openMachineSheet('));
 const f=makeFixture();
 const add=vm.runInNewContext(fragment+'\naddMachineButton',f.context);
 for(let i=0;i<300;i++)add(f.logger,f.card);
 assert.equal(f.moves,1,'repeated scans must not move a live control');
 assert.equal(f.button.parentElement,f.actions);
 f.card.dataset.equipmentProfileId='custom';
 add(f.logger,f.card);
 assert.equal(f.moves,1);
 assert.equal(f.button.title,'Cable machine');
 f.button.click();
 assert.equal(f.opened,1,'the profile sheet still opens');
});

test('machine control is not treated as a guide thumbnail or observed as new structure',()=>{
 const profile=read('js/workouts/machine-profile-ui.js');
 const observer=profile.slice(profile.indexOf('let scanQueued = false;'));
 assert.doesNotMatch(observer,/logger-form-guide-btn|logger-machine-profile-btn/);
 assert.match(observer,/\.compact-exercise-actions/);
 const cleanup=read('js/workouts/logger-ui-cleanup.js');
 assert.match(cleanup,/card\.querySelector\("\.logger-form-guide-btn:not\(\.logger-machine-profile-btn\)"\)/);
 assert.match(cleanup,/thumbnail\.nextElementSibling !== title/);
});
