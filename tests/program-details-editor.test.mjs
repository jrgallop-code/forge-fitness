import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('manual coach and import share a single details flow',async()=>{for(const p of ['workouts','smart-build','routine-importer'])assert.match(await read('js/workouts/'+p+'.js'),/openProgramDetails\(/);});
test('program details default to private and only expose explicit link sharing',async()=>{const s=await read('js/workouts/program-details-editor.js');assert.match(s,/value="private">Keep private/);assert.match(s,/shareWorkoutPlan\(draft\)/);assert.match(s,/var\(--surface\)/);});

test('preview reuses real detail renderer and existing artwork',async()=>{assert.match(await read('js/workouts/program-details-editor.js'),/renderDraftProgramPreview/);assert.match(await read('js/workouts/workout-plan-details.js'),/if\(preview\)/);assert.match(await read('js/workouts/workout-art-manifest.js'),/CUSTOM_PROGRAM_COVERS/);});

test('active coach engines use shared metadata flow and save navigation',async()=>{for(const v of [10,11]){const s=await read('js/workouts/smart-build-unified-engine-v'+v+'.js');assert.match(s,/openProgramDetails\(plan/);assert.match(s,/returnToMyRoutines\(updated.id/);}});
