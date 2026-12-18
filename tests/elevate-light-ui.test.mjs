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
