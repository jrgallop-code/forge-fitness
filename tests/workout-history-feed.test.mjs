import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRenderer,sessions} from './workout-history-feed.fixture.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('history is newest-first, renders every recorded exercise, keeps lazy thumbnails and session controls',()=>{
    const fixture=createRenderer(), html=fixture.renderWorkoutHistory();
    assert(html.indexOf('data-session-id="newest"')<html.indexOf('data-session-id="middle"'));
    assert(html.indexOf('data-session-id="middle"')<html.indexOf('data-session-id="older"'));
    for(const name of ['Lat Pulldown','Seated Cable Row','Rower','Plank','Custom &lt;exercise&gt;'])assert(html.includes(name),name);
    assert.equal((html.match(/class="history-exercise-row"/g)||[]).length,7);
    assert(!html.includes('data-test-thumbnail="blank"'));
    assert.match(html,/data-test-thumbnail="push-up" data-loading="lazy"/);
    assert.match(html,/data-test-thumbnail="lat-pulldown" data-loading="eager"/);
    assert.match(html,/800 kg/);assert.match(html,/42 min/);
    assert.equal((html.match(/data-history-open/g)||[]).length,3);
    assert.equal((html.match(/class="delete-history-workout /g)||[]).length,3);
});
test('detail uses original session set formatting, including RIR, timed holds, cardio, drop sets and PRs',()=>{
    const fixture=createRenderer(),html=fixture.renderWorkoutPreview(sessions[1],2);
    for(const expected of ['Workout details','Day 1 — Back / Chest','Strength Program','25 kg × 20 · RIR 2','Drop 1','15 kg × 6','5 min • 900 m','Easy &lt;steady&gt; pace','40 sec','data-preview-edit','data-preview-resume','data-preview-close','workout-pr-trophy','Recorded result'])assert(html.includes(expected),expected);
    assert.equal((html.match(/class="workout-preview-exercise"/g)||[]).length,5);
    assert(!html.includes('Easy <steady> pace'));
    assert(fixture.renderWorkoutPreview(sessions[2],0).includes('3 complete rounds'));
});
test('active session and resumed-workout exclusion remain in history',()=>{
    const fixture=createRenderer();
    fixture.setActive({id:'active',resumedFromSessionId:'newest',planName:'Current workout',trainingDayName:'Today',date:'2026-12-30',exercises:[]});
    const html=fixture.renderWorkoutHistory();
    assert(html.includes('history-resume-active'));
    assert(html.includes('history-discard-active'));
    assert(!html.includes('data-session-id="newest"'));
});
test('native and offline assets use the updated history feed, retaining normal thumbnail eager default',()=>{
    assert(read('index.html').includes('css/workout-history-preview.css?v=history-feed-1'));
    assert(read('service-worker.js').includes('./css/workout-history-preview.css?v=history-feed-1'));
    assert(read('service-worker.js').includes('./js/workouts/workout-history.js?v=history-feed-1'));
    assert(read('js/core/router.js').includes('workout-history.js?v=history-feed-1'));
    assert.match(read('js/workouts/exercise-thumbnails.js'),/loading = "eager"/);
    const css=read('css/workout-history-preview.css');
    assert.match(css,/history-workout-card \{[\s\S]*?border-bottom: 4px solid var\(--history-divider\) !important/);
    assert.match(css,/workout-history-preview-sheet \{[\s\S]*?overflow-y: auto/);
});
