import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('section layout is loaded after existing Elevate styling and cached offline',()=>{
  const html=read('index.html'), sw=read('service-worker.js');
  const stylesheet='css/elevate-section-layout.css?v=2';
  assert(html.indexOf(stylesheet)>html.indexOf('css/progress-streamlined.css?v=8'));
  assert.equal(html.match(/href="css\/elevate-section-layout\.css\?v=2"/g)?.length,1);
  assert(sw.includes('"./'+stylesheet+'"'));
  assert.match(sw,/const CACHE_VERSION = "[^"]*section-layout-20261230-1[^"]*"/);
});
test('only named content sections are restyled in both Elevate appearances',()=>{
  const css=read('css/elevate-section-layout.css');
  const code=css.replace(/\/\*[\s\S]*?\*\//g,'');
  assert.equal((code.match(/\{/g)||[]).length,(code.match(/\}/g)||[]).length);
  for(const selector of ['dashboard-command-weekly','dashboard-weekly-metric','dashboard-command-insights','food-daily-summary','food-meal','workout-live-plan-row','progress-page','analytics-card','more-menu-group']) assert(code.includes('.'+selector),selector);
  for(const selector of ['.sim-inline-locked','.sim-glass-wrap','.sim-locked-dashboard','.dashboard-habit-checkins-locked','[data-sim-preview]',':has(.workout-live-landing:not([hidden]))']) assert(code.includes(selector),selector);
  assert(!/\.session-exercise-card|\.sim-paywall|\.food-sheet-card|\.workout-live-program-card|\.bottom-nav|\.onboarding/.test(code));
  for(const line of code.split('\n').filter(l=>l.trim().startsWith('html:'))) {
    assert(line.includes('[data-theme="elevate-light"]')&&line.includes('[data-theme="elevate-dark"]')&&line.includes('#content'),line);
  }
});

test("major sections use broader horizontal rules while fine grid lines remain",()=>{const css=read("css/elevate-section-layout.css");assert.match(css,/border-bottom: 3px solid var\(--lu-section-major-rule\)/);assert.match(css,/border-bottom: 2px solid var\(--lu-section-rule\)/);assert.match(css,/border-inline-end: 1px solid var\(--lu-section-rule\)/);});
