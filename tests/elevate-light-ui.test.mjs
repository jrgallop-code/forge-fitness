import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Light UI is isolated and does not alter navigation or logger hit targets',()=>{
 const css=read('css/elevate-light-ui.css').replace(/\/\*[\s\S]*?\*\//g,'');
 let count=0;
 for(const [,sel,body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)){assert.ok(sel.trim().startsWith('html[data-theme="elevate-light"]'),sel);assert.doesNotMatch(body,/(?:^|;)\s*(?:display|position|z-index|pointer-events|touch-action|overflow|transform)\s*:/);if(sel.includes('session-set-row')||sel.includes('bottom-nav'))assert.doesNotMatch(body,/(?:^|;)\s*(?:width|height|min-height|padding|margin|gap)\s*:/);count++;}
 assert.ok(count>=25);assert.match(read('index.html'),/css\/elevate-light-ui\.css\?v=2/);assert.match(read('tools/verify-ipa-thumbnails.py'),/css\/elevate-light-ui\.css/);
});

test('Elevate Light habit grids retain all day outlines and existing state distinctions',()=>{
 const css=read('css/dashboard-habit-cards.css');
 const light=css.split('/* Elevate Light: retain the complete visible day grid from Arctic. */')[1];
 assert.ok(light);
 for(const [,selector,body] of light.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
  for(const part of selector.split(','))assert.ok(part.trim().startsWith('html[data-theme="elevate-light"]'),part);
  assert.doesNotMatch(body,/(?:^|;)\s*(?:display|position|grid-template-columns|width|height|aspect-ratio|gap|pointer-events|visibility)\s*:/);
 }
 assert.match(light,/\.dashboard-habit-cell\s*\{[^}]*background: #e8f0fa;[^}]*border: 1px solid #c4d3e6;/);
 for(const state of ['--weight .dashboard-habit-cell.is-active','--workouts .dashboard-habit-cell.is-active','--checkins .dashboard-habit-cell.is-handled','--checkins .dashboard-habit-cell.is-ready','--checkins .dashboard-habit-cell.is-waiting','--checkins .dashboard-habit-cell.is-past'])assert.ok(light.includes(state),state);
 assert.match(css,/grid-template-columns: repeat\(10, minmax\(0, 1fr\)\)/);
 assert.match(css,/grid-template-columns: repeat\(16, minmax\(0, 1fr\)\)/);
 assert.match(read('index.html'),/dashboard-habit-cards\.css\?v=activity-calendar-1-elevate-light/);
});

test('Elevate Light nutrition layout is isolated to food log and leaves hit targets unchanged',()=>{
 const css=read('css/food-log.css').split('/* Elevate Light food log: calorie ring and stacked macro tracks. */')[1];
 assert.ok(css);
 for(const [,selector,body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
  assert.ok(selector.trim().startsWith('html[data-theme="elevate-light"] .food-'),selector);
  assert.doesNotMatch(body,/(?:^|;)\s*(?:pointer-events|z-index|touch-action|position|transform)\s*:/);
 }
 assert.match(css,/grid-template-columns:minmax\(0,1fr\) minmax\(0,1\.16fr\)/);
 assert.match(css,/conic-gradient\(#2563eb var\(--food-progress\)/);
 assert.match(css,/\.food-macro-total>i>b\s*\{background:#2563eb!important/);
 const source=read('js/nutrition/food-log.js');
 assert.match(source,/document\.documentElement\.dataset\.theme === "elevate-light"/);
 assert.match(source,/class="food-elevate-ring"/);
 assert.match(source,/class="food-diary-ring"/);
});
