import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('section layout is loaded after existing Elevate styling and cached offline',()=>{
  const html=read('index.html'), sw=read('service-worker.js');
  const stylesheet='css/elevate-section-layout.css?v=6';
  assert(html.indexOf(stylesheet)>html.indexOf('css/progress-streamlined.css?v=8'));
  assert.equal(html.match(/href="css\/elevate-section-layout\.css\?v=6"/g)?.length,1);
  assert(sw.includes('"./'+stylesheet+'"'));
  assert.match(sw,/const CACHE_VERSION = "[^"]*cardio-keypad-20261231-1[^"]*"/);
});
test('only named content sections are restyled in both Elevate appearances',()=>{
  const css=read('css/elevate-section-layout.css');
  const code=css.replace(/\/\*[\s\S]*?\*\//g,'');
  assert.equal((code.match(/\{/g)||[]).length,(code.match(/\}/g)||[]).length);
  for(const selector of ['dashboard-command-weekly','dashboard-weekly-metric','dashboard-command-insights','food-daily-summary','food-meal','workout-live-plan-row','progress-page','analytics-card','more-menu-group']) assert(code.includes('.'+selector),selector);
  for(const selector of ['.sim-inline-locked','.sim-glass-wrap','.sim-locked-dashboard','.dashboard-habit-checkins-locked','[data-sim-preview]',':has(.workout-live-landing:not([hidden]))']) assert(code.includes(selector),selector);
  assert(!/\.session-exercise-card|\.sim-paywall|\.food-sheet-card|\.workout-live-program-card|\.bottom-nav|\.onboarding/.test(code));
  for(const line of code.split('\n').filter(l=>l.trim().startsWith('html'))) {
    assert((line.includes('[data-theme="elevate-light"]')||line.includes('[data-theme="elevate-dark"]'))&&line.includes('#content'),line);
  }
});

test("major sections use stronger 4px rules and rows use 2px rules; weekly metrics remain open",()=>{
 const css=read("css/elevate-section-layout.css");
 assert.match(css,/border-bottom: 4px solid var\(--lu-section-major-rule\)/);
 assert.match(css,/border-top: 4px solid var\(--lu-section-major-rule\)/);
 assert.match(css,/border-bottom: 2px solid var\(--lu-section-rule\)/);
 assert.match(css,/border-inline-end: 0 !important/);
 assert.match(css,/--lu-section-major-rule: #cbd2dc/);
 assert.match(css,/--lu-section-major-rule: #454a54/);
});
test("today's workout, habit and muscle cards use a clear neutral outline without a fill",()=>{
 const css=read("css/elevate-section-layout.css");
 assert.doesNotMatch(css,/--lu-action-card-outline/);
 assert.match(css,/:is\(\.schedule-dashboard-card\.dashboard-command-today,\.dashboard-command-today-empty\)[^{}]*\{[\s\S]*?background: transparent !important;[\s\S]*?border: 2px solid var\(--lu-section-major-rule\) !important;[\s\S]*?border-radius: 14px !important/);
 assert.match(css,/\.dashboard-habit-grid > \.dashboard-habit-card[^{}]*,\n[^{}]*\.dashboard-muscle-snapshot-grid > \.dashboard-muscle-card[^{}]*\{[\s\S]*?background: transparent !important;[\s\S]*?border: 2px solid var\(--lu-section-major-rule\) !important;[\s\S]*?border-radius: 14px !important/);
 assert.match(css,/\.dashboard-command-weekly:not\([^{}]*\{[\s\S]*?background: transparent !important/);
 assert.match(css,/\.schedule-actions:has\(\[data-schedule-start\]\)/);
 assert.match(css,/min-height: 44px !important/);
});
