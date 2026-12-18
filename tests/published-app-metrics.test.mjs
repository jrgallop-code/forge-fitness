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

import {macroMetric,buildNutritionSnapshot} from '../js/nutrition/nutrition-published-metrics.js';
import vm from 'node:vm';
test('nutrition export uses actual Nutrition Progress averaging and formatting, including unfinished today',()=>{
 const source=readFileSync('js/nutrition/calorie-stats.js','utf8');
 const context=vm.createContext({localDateKey:()=>date});
 const start=source.indexOf('function average(days, key)');
 const end=source.indexOf('// Export the exact 7D values',start);
 assert(start>=0&&end>start);
 vm.runInContext(source.slice(start,end),context);
 const days=[{date:'2000-01-01',logged:true,complete:true,calories:2700,protein:180,carbs:270,fat:90},{date,logged:true,complete:false,calories:1000,protein:80,carbs:100,fat:40}];
 const targets={calories:2800,protein:180,carbs:300,fat:90};
 const result=buildNutritionSnapshot(days,targets,context.average,context.calorieAverage,context.formatNumber);
 assert.equal(result.calories.average,2700);
 assert.equal(result.calorieDays,1);
 assert.equal(result.loggedDays,2);
 assert.equal(result.macros[0].averageDisplay,'130 g');
 assert.equal(result.macros[0].goalDisplay,'180 g');
 assert.equal(result.macros[0].percentDisplay,'72%');
 assert.deepEqual(result.macros[0],macroMetric('Protein','protein',days,180,context.average,context.formatNumber));
 assert.equal(result.macros[1].averageGrams,185);
 assert.equal(result.macros[2].averageGrams,65);
 assert.equal(buildNutritionSnapshot([{...days[0],nutritionPending:true}],targets,context.average,context.calorieAverage,context.formatNumber).macros,null);
 assert.equal(buildNutritionSnapshot([],targets,context.average,context.calorieAverage,context.formatNumber).calories,null);
 assert.match(source,/stableCalorieDays\(7, \{ persist: false \}\)/);
 assert.match(source,/const metric = macroMetric\(label, key, days, target/);
 assert.match(readFileSync('js/core/backup-manager.js','utf8'),/publishedAppMetrics\.nutrition = publishedNutritionMetrics\(data\)/);
});
