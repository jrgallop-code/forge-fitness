import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculateSelectedVolume,publishedMuscleVolume} from '../js/progress/muscle-breakdown-metrics.js';
import {buildPublishedAppMetrics} from '../js/core/published-app-metrics.js';
import {readFileSync} from 'node:fs';
globalThis.localStorage={getItem:()=>null};
const today=new Date();
const date=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
test('cloud snapshot uses the exact UI rows, date range and displayed set values',()=>{
 const sessions=[{date,exercises:[{exerciseId:'pec-deck',sets:Array.from({length:10},()=>({reps:10}))},{exerciseId:'leg-extension',sets:Array.from({length:9},()=>({reps:10}))}]}];
 const ui=calculateSelectedVolume('1w',sessions),published=publishedMuscleVolume(sessions);
 assert.deepEqual(published.rows.map(r=>[r.muscle,r.sets]),ui.entries);
 assert.equal(published.rows.find(r=>r.muscle==='Chest').display,'10 sets');
 assert.equal(published.rows.find(r=>r.muscle==='Quads').display,'9 sets');
 assert.equal(buildPublishedAppMetrics({forge_workout_sessions:sessions}).training.rows[0].sets,10);
 assert.match(readFileSync('js/core/backup-manager.js','utf8'),/summary: \{ \.\.\.getBackupSummary\(data\), publishedAppMetrics \}/);
});
test('absent app metrics remain null; no invention',()=>{
 const result=buildPublishedAppMetrics({});
 assert.equal(result.training,null);assert.equal(result.weight,null);assert.equal(result.nutrition,null);
});
