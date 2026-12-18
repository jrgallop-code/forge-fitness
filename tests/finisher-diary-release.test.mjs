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
test('Finisher collection is archived and not offered in Explore',()=>{
 assert.doesNotMatch(read('js/workouts/workout-plans.js'),/import .*finisher-series/);
 assert.doesNotMatch(read('js/workouts/workout-series-browser.js'),/definitions\.unshift\(\["finisher"/);
 assert.doesNotMatch(read('js/workouts/workout-landing-live.js'),/data-finisher-open|data-finisher-feature/);
});
test('nutrition diary exposes direct meal add and resets old search',()=>{
 const food=read('js/nutrition/food-log.js'),css=read('css/food-log.css');
 assert.match(food,/food-diary-ring/);assert.match(css,/conic-gradient\(var\(--accent\) var\(--food-progress\)/);
 assert.match(food,/food-meal-quick-add/);
 assert.match(food,/function closeFoodSheet\(\) \{\s*resetFoodSearch\(\)/);
 assert.match(food,/foodSearchController !== controller/);
});
