import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('one writer formats the timer, with no observer rewriting it', () => {
 const header=read('js/workouts/logger-compact-header.js');
 const session=read('js/workouts/workout-session.js');
 const format=vm.runInNewContext(header.slice(header.indexOf('export function compactDurationText'),header.indexOf('function compactDurationDisplay')).replace('export function','function')+'\ncompactDurationText');
 assert.equal(format('00:03:09'),'3:09');
 assert.equal(format('01:03:09'),'1:03:09');
 assert.doesNotMatch(header,/durationObserver|observeDuration/);
 assert.match(session,/durationDisplay\.closest\('\.logger-compact-workout-header'\) \? compactDurationText\(duration\)/);
 assert.match(session,/logger\.__levelUpSession = session;[\s\S]*?ensureCompactHeader\(logger\)/);
 assert.match(header,/logger\.prepend\(header\)/);
});
test('active header is pinned with safe-area and scroll space',()=>{
 const css=read('css/logger-swipe-navigation.css');
 assert.match(css,/\.logger-compact-workout-header \{[\s\S]*?position: fixed;[\s\S]*?top: 0;/);
 assert.match(css,/padding-top: var\(--logger-pinned-height\) !important/);
 assert.match(css,/height: calc\(var\(--logger-pinned-height\) \+ env\(safe-area-inset-top/);
 assert.match(css,/scroll-padding-top:/);
 assert.match(css,/\.workout-timer-actions button\[hidden\]/);
});
test('unchanged progression guidance does not replace existing DOM',()=>{
 const src=read('js/workouts/progression-prompt-v2.js');
 const setter=vm.runInNewContext(src.slice(src.indexOf('const promptMarkup ='),src.indexOf('function hidePrompt'))+'\nsetPromptMarkup');
 let writes=0, markup='';
 const node={get childElementCount(){return markup?1:0},hasChildNodes:()=>!!markup,set innerHTML(value){markup=value;writes++}};
 setter(node,'<div>Progress</div>');
 setter(node,'<div>Progress</div>');
 assert.equal(writes,1);
 setter(node,'<div>Repeat</div>');
 assert.equal(writes,2);
 setter(node,'');
 setter(node,'');
 assert.equal(writes,3);
});
