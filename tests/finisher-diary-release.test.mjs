import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {finisherSeries} from '../js/workouts/finisher-series.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('all seven finishers have real exercises and correct tiers',()=>{
 assert.equal(finisherSeries.length,7);
 assert.equal(finisherSeries.filter(p=>p.accessTier==='free').length,4);
 const manifest=read('js/workouts/exercise-thumbnail-manifest.js');
 for(const p of finisherSeries){assert.equal(p.days.length,1);for(const ex of p.days[0].exercises){assert.ok(manifest.includes('"'+ex.id+'"'),ex.id);assert.ok(ex.sets>0);}}
});
test('finishers are registered in shared catalogue and visible in Explore',()=>{
 assert.match(read('js/workouts/workout-plans.js'),/presetPlans\.push\(plan\)/);
 assert.match(read('js/workouts/workout-series-browser.js'),/definitions\.unshift\(\["finisher","Finisher Series"/);
 assert.match(read('js/workouts/workout-landing-live.js'),/data-finisher-open/);
 assert.match(read('js/workouts/workout-library-separation.js'),/data-finisher-feature/);
 assert.match(read('js/workouts/workout-art-manifest.js'),/assets\/program-covers\/finisher-series\.webp/);
});
test('nutrition diary exposes direct meal add and resets old search',()=>{
 const food=read('js/nutrition/food-log.js'),css=read('css/food-log.css');
 assert.match(food,/food-diary-ring/);assert.match(css,/conic-gradient\(var\(--accent\) var\(--food-progress\)/);
 assert.match(food,/food-meal-quick-add/);
 assert.match(food,/function closeFoodSheet\(\) \{\s*resetFoodSearch\(\)/);
 assert.match(food,/foodSearchController !== controller/);
});
