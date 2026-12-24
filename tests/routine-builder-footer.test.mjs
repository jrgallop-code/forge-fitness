import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const src=read('js/workouts/manual-plan-setup.js');
const css=read('css/routine-builder.css');
const mount=src.slice(src.indexOf('export function mountRoutineLayout('),src.indexOf('export function initializeRoutineEditor(')).replace('export function','function');

function element(tag,id='') {
 return {tag,id,children:[],dataset:{},attrs:{},className:'',parent:null,
  append(child){if(child.parent)child.parent.children.splice(child.parent.children.indexOf(child),1);this.children.push(child);child.parent=this;},
  prepend(child){this.append(child);this.children.unshift(this.children.pop());},
  insertBefore(child,anchor){this.append(child);this.children.pop();this.children.splice(this.children.indexOf(anchor),0,child);},
  setAttribute(k,v){this.attrs[k]=v;},
  querySelector(selector){return this.children.find(c=>selector.endsWith('.'+c.className)&&c.className||selector==='#'+c.id)||null;}
 };
}
test('mount moves existing controls into distinct scroll and footer surfaces without duplicating them',()=>{
 const builder=element('section'),header=element('header'),fields=element('div'),days=element('div','workout-days'),footer=element('div'),add=element('button','add-day-btn'),next=element('button','save-plan-btn');
 footer.className='builder-footer';const handler=()=>{};add.onclick=handler;next.onclick=handler;
 for(const item of [header,fields,days,footer])builder.append(item);footer.append(add);footer.append(next);
 const context={document:{createElement:tag=>element(tag)},builder};vm.createContext(context);vm.runInContext(mount+'\nmountRoutineLayout(builder);mountRoutineLayout(builder);',context);
 const scroll=builder.children[0];assert.equal(scroll.className,'routine-builder-scroll');assert.deepEqual(scroll.children,[header,fields,days,add]);assert.equal(builder.children[1],footer);assert.equal(footer.children.at(-1),next);assert.equal(next.onclick,handler);assert.equal(add.onclick,handler);assert.equal(footer.children[0].attrs.role,'status');assert.equal(builder.children.length,2);
});
test('footer stays in layout and global plus and hidden picker controls are suppressed',()=>{
 assert.match(css,/#plan-builder\.routine-builder > \.routine-builder-scroll\s*\{[^}]*flex:1 1 0;[^}]*overflow-y:auto/);
 assert.match(css,/#plan-builder\.routine-builder > \.builder-footer\s*\{[^}]*flex:0 0 auto;position:static!important/);
 assert.match(css,/body:has\(#plan-builder\.routine-builder:not\(\[hidden\]\)\) > \.ios-quick-log-nav \{display:none!important;\}/);
 assert.match(css,/\.builder-footer\[hidden\],[\s\S]*?#workout-days\[hidden\] \{display:none!important;\}/);
 assert.match(read('js/workouts/manual-builder-catalogue.js'),/querySelector\("\:scope>\.builder-footer"\)/);
});
