import test from "node:test";
import assert from "node:assert/strict";
import { isSetEntryField, nextWorkingSetInput, focusNextWorkingSet, revealWorkingSetField } from "../js/workouts/logger-set-entry-focus.js";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
function fixture(){
 let focused=null;
 const makeInput=()=>({matches:()=>true,focus(options){focused={field:this,options};},disabled:false,readOnly:false,hidden:false});
 const rows=[true,false,false].map(done=>{
  const input=makeInput(),reps=makeInput();
  return {input,reps,hidden:false,contains:node=>node===input||node===reps,
   classList:{contains:name=>name==='completed'&&done},querySelectorAll:()=>[input,reps],closest:()=>card};
 });
 const card={querySelectorAll:()=>rows};
 return {rows,get focused(){return focused}};
}
test('focus moves from a completed working set to the next weight field synchronously',()=>{
 const f=fixture();const [one,two]=f.rows;
 assert.equal(isSetEntryField(one.reps,one),true);
 assert.equal(focusNextWorkingSet(one,one.reps),two.input);
 assert.equal(f.focused.field,two.input);
 assert.deepEqual(f.focused.options,{preventScroll:true});
});
test('skip completed/hidden rows; invalid, undone, final or different-row entries do not move focus',()=>{
 const f=fixture();const [one,two,three]=f.rows;
 two.classList.contains=()=>true;
 assert.equal(nextWorkingSetInput(one),three.input);
 three.input.disabled=true;
 assert.equal(focusNextWorkingSet(one,one.input),three.reps);
 assert.equal(focusNextWorkingSet(three,three.input),null);
 assert.equal(focusNextWorkingSet(one,two.input),null);
 assert.equal(focusNextWorkingSet(two,three.input),null);
 assert.equal(focusNextWorkingSet(one,null),null);
});
test('scroll adjusts only if the next field is clipped by header or keyboard',()=>{
 let top=300,bottom=340;
 const field={isConnected:true,getBoundingClientRect:()=>({top,bottom})};
 const mode={isConnected:true,scrollTop:100,getBoundingClientRect:()=>({top:0,bottom:800})};
 const header={getBoundingClientRect:()=>({bottom:138})};
 revealWorkingSetField(field,mode,header,{offsetTop:0,height:400});
 assert.equal(mode.scrollTop,100);
 top=390;bottom=430;
 revealWorkingSetField(field,mode,header,{offsetTop:0,height:400});
 assert.equal(mode.scrollTop,142);
 top=100;bottom=130;
 revealWorkingSetField(field,mode,header,{offsetTop:0,height:400});
 assert.equal(mode.scrollTop,96);
});
test('core transfer runs only after a successful completion, before persistence, not on a timeout',()=>{
 const core=read('js/workouts/workout-session.js');
 assert.match(core,/if \(set.completed && !editingSessionId\) logger\.__levelUpContinueSetEntry\?\.\(row\);\s*persist\(\);/);
 assert.match(core,/entryField && event.isPrimary !== false && event.button === 0 && event.cancelable\) event.preventDefault\(\)/);
 assert.match(core,/const target = focusNextWorkingSet\(row, input\);[\s\S]*?cancel\(\);/);
 assert.match(core,/logger\.__levelUpAdvanceExercise\?\.\(card\)/);
});
