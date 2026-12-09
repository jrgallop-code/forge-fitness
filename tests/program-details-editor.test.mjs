import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('manual coach and import share a single details flow',async()=>{for(const p of ['workouts','smart-build','routine-importer'])assert.match(await read('js/workouts/'+p+'.js'),/openProgramDetails\(/);});
test('program details default to private and only expose explicit link sharing',async()=>{const s=await read('js/workouts/program-details-editor.js');assert.match(s,/value="private">Keep private/);assert.match(s,/shareWorkoutPlan\(draft\)/);assert.match(s,/var\(--surface\)/);});
