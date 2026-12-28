import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { firefox } from 'playwright';

const read = p => readFile(new URL('../'+p, import.meta.url),'utf8');
const index = await read('index.html');
const paths = [...index.matchAll(/href="(css\/[^"?]+\.css)(?:\?[^"]*)?"/g)].map(m=>m[1]);
// Like the app's browser, tolerate stale optional stylesheet links, but
// fail immediately if a stylesheet needed by this geometry test is absent.
const required = new Set([
  'css/styles.css','css/workout-logger-compact.css','css/logger-swipe-navigation.css',
  'css/logger-compact-polish.css','css/logger-complete-label.css',
  'css/session-exercise-actions.css','css/appearance-themes.css',
  'css/elevate-light-ui.css','css/workout-mode.css','css/machine-profile.css'
]);
const styles = (await Promise.all([...paths,'css/workout-mode.css','css/machine-profile.css'].map(async path => {
  try { return await read(path); }
  catch (error) {
    if (error.code !== 'ENOENT' || required.has(path)) throw error;
    console.warn('Ignoring stale optional stylesheet link:',path);
    return null;
  }
}))).filter(Boolean);
const title = 'Chest-Supported Incline Dumbbell Row With Neutral Grip';
const portrait = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="50" height="100"><rect width="50" height="100" fill="white"/></svg>');
const thumbnail = '<button class="logger-form-guide-btn logger-guide-thumbnail" aria-label="Form guide"><span class="routine-thumbnail" style="position:relative;display:inline-grid;place-items:center;width:44px;height:44px;overflow:hidden"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M3 10h18" stroke="currentColor"/></svg><img src="' + portrait + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:1"></span></button>';
const toggle = '<button class="logger-exercise-collapse-toggle"><span class="logger-exercise-set-count">0/3</span><span class="logger-exercise-chevron"></span></button>';
const card = (cardio,collapsed) => {
 const header = cardio ? `<div class="cardio-session-action-header">${thumbnail}<h4>Indoor Rower</h4><button class="session-inline-swap">Smart Swap</button>${toggle}</div>` : `<div class="compact-exercise-header">${thumbnail}<div class="logger-exercise-title"><h4>${title}</h4><small class="logger-exercise-position">Exercise 3 of 7</small></div><div class="compact-exercise-actions"><button class="logger-form-guide-btn logger-machine-profile-btn"><svg viewBox="0 0 24 24"><path d="M4 21V3h12"/></svg></button><button class="exercise-timer-btn">◷</button><button class="exercise-more-btn">•••</button></div>${toggle}</div>`;
 return `<article class="session-exercise-card ${cardio?'cardio-session-card':''}" data-exercise-collapsed="${collapsed}" data-tracking-type="${cardio?'notes':'reps'}">${header}<p class="session-target">Target: 3 sets × 10–12 reps</p>${cardio?'':`<div class="session-set-header"><span>Set</span><span>Previous</span><span>LBS</span><span>Reps</span><span>✓</span><span>−</span></div><div class="session-set-row"><button class="drop-set-menu-trigger">1<span class="set-rir-superscript">RIR 2</span></button><span class="previous-set-value">157.5 lb × 15 reps with drop set</span><input class="session-weight" value="157.5"><input class="session-reps" placeholder="10-12"><button class="complete-set-btn">✓</button><button class="logger-remove-set-btn">−</button></div>`}</article>`;
};

const browser = await firefox.launch({headless:true});
try {
  for (const width of [320,375,393,430]) {
    const page=await browser.newPage({viewport:{width,height:844}});
    await page.setContent(`<html data-theme="elevate-light" data-theme-mode="light" class="level-up-installed-pwa"><body class="levelup-workout-mode-active"><section id="levelup-workout-mode"><div id="levelup-workout-mode-content" class="workout-page levelup-workout-mode-page"><section id="workout-session-logger" class="plan-builder workout-session-logger logger-compact-session-header" data-exercise-layout="scroll"><section class="logger-compact-workout-header"><div class="logger-compact-time-row"><span>0:33</span><button>Finish</button></div><div class="logger-compact-meta-row">Training day</div><div class="logger-live-summary"><div class="logger-live-metric"><small>Volume</small><strong>12,345 lb</strong></div><div class="logger-live-metric"><small>Sets completed</small><strong>12</strong></div><button class="logger-live-map-button"><svg viewBox="0 0 24 48"></svg><svg viewBox="0 0 24 48"></svg></button></div></section><div id="session-exercises">${card(true,true)}${card(false,true)}${card(true,false)}${card(false,false)}</div></section></div></section></body></html>`);
    for(const content of styles) await page.addStyleTag({content});
    const metrics=await page.evaluate(()=>{
      const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};};
      const cards=[...document.querySelectorAll('.session-exercise-card')];
      const closed=cards[1],open=cards[3];
      const title=open.querySelector('h4'),position=open.querySelector('.logger-exercise-position'),actions=open.querySelector('.compact-exercise-actions');
      const row=open.querySelector('.session-set-row');
      const rowItems=[...row.children].map(rect);
      const heads=[...open.querySelector('.session-set-header').children].map(e=>rect(e));
      const summary=document.querySelector('.logger-live-summary'),pinned=document.querySelector('.logger-compact-workout-header');
      const thumbnailImages=cards.map(c=>{const button=c.querySelector('.logger-guide-thumbnail'),wrapper=button.querySelector('.routine-thumbnail'),image=wrapper.querySelector('img');return {clientWidth:button.clientWidth,clientHeight:button.clientHeight,wrapper:rect(wrapper),image:rect(image),border:getComputedStyle(wrapper).borderWidth,fit:getComputedStyle(image).objectFit};});
      return {thumbnailImages,summary:rect(summary),pinned:rect(pinned),summaryCells:[...summary.children].map(rect),thumbs:cards.map(c=>rect(c.querySelector('.logger-guide-thumbnail'))),cardRects:cards.map(rect),title:rect(title),position:rect(position),menu:rect(open.querySelector('.exercise-more-btn')),closedMenu:rect(closed.querySelector('.exercise-more-btn')),closedHeader:rect(closed.querySelector('.compact-exercise-header')),timer:rect(open.querySelector('.exercise-timer-btn')),machine:rect(open.querySelector('.logger-machine-profile-btn')),row:rect(row),rowItems,heads,font:getComputedStyle(title).fontSize,header:rect(open.querySelector('.compact-exercise-header'))};
    });
    for(const thumb of metrics.thumbs) {
      assert.ok(Math.abs(thumb.left-metrics.thumbs[0].left)<1,`thumbnail x differs at ${width}px`);
      assert.ok(Math.abs(thumb.width-44)<1,`thumbnail size differs at ${width}px`);
    }
    for (const t of metrics.thumbnailImages) {
      assert.ok(Math.abs(t.wrapper.width-t.clientWidth)<1 && Math.abs(t.wrapper.height-t.clientHeight)<1,`thumbnail does not fill its outer frame at ${width}px`);
      assert.deepEqual(t.image,t.wrapper,`image does not fill its thumbnail at ${width}px`);
      assert.equal(t.border,'0px');
      assert.equal(t.fit,'contain');
    }
    assert.ok(metrics.summary.bottom<=metrics.pinned.bottom+1,`summary spills from pinned header at ${width}px`);
    for(let i=1;i<metrics.summaryCells.length;i++)assert.ok(metrics.summaryCells[i-1].right<=metrics.summaryCells[i].left+0.5,`summary cells overlap at ${width}px`);
    assert.equal(metrics.font,'16px',`exercise title font at ${width}px`);
    assert.ok(metrics.title.bottom<=metrics.position.top+0.5,`title and position overlap at ${width}px`);
    assert.ok(Math.abs(metrics.menu.left-metrics.closedMenu.left)<1,`menu shifts horizontally at ${width}px`);
    assert.ok(Math.abs((metrics.menu.top-metrics.header.top)-(metrics.closedMenu.top-metrics.closedHeader.top))<1,`menu shifts vertically at ${width}px`);
    assert.ok(Math.abs(metrics.timer.top-metrics.menu.top)<1,`timer not aligned at ${width}px`);
    assert.ok(metrics.menu.left-metrics.timer.right>=0 && metrics.menu.left-metrics.timer.right<=9,`timer not beside menu at ${width}px`);
    assert.ok(metrics.title.right<=metrics.machine.left+0.5 && metrics.position.right<=metrics.machine.left+0.5,`title overlaps controls at ${width}px`);
    assert.ok(Math.abs(metrics.machine.top-metrics.timer.top)<1,`machine not beside timer at ${width}px`);
    assert.ok(Math.abs(metrics.machine.width-metrics.timer.width)<1 && Math.abs(metrics.machine.height-metrics.timer.height)<1,`machine size differs at ${width}px`);
    assert.ok(metrics.timer.left-metrics.machine.right>=0 && metrics.timer.left-metrics.machine.right<=9,`machine gap at ${width}px`);
    assert.ok(metrics.header.right<=width+1,`header overflows ${width}px`);
    for(let i=0;i<metrics.rowItems.length;i++){
      const b=metrics.rowItems[i];
      assert.ok(b.left>=metrics.row.left-1&&b.right<=metrics.row.right+1,`set cell spills at ${width}px`);
      if(i)assert.ok(metrics.rowItems[i-1].right<=b.left+0.5,`set cells overlap at ${width}px`);
    }
    if(width===393)await page.screenshot({path:'logger-layout.png'});
    console.log(`Logger header and sets fit at ${width}px; all thumbnails aligned.`);
    await page.close();
  }
  // Click the real compact Finish control with a custom superset in a mounted
  // browser DOM. Use the production completion and persistence functions,
  // with isolated fixture storage and optional services stubbed out.
  const page=await browser.newPage({viewport:{width:393,height:844}});
  await page.route('https://levelup-fixture.test/',route=>route.fulfill({contentType:'text/html',body:'<section id="workout-session-logger"><div class="logger-compact-workout-header"><button class="logger-list-finish">Finish</button></div><div id="session-message"></div><article class="session-exercise-card" data-exercise-index="0" data-exercise-id="custom-curl"><div class="session-set-row completed" data-set-index="0"><button class="complete-set-btn">✓</button></div></article><article class="session-exercise-card" data-exercise-index="1" data-exercise-id="triceps"><div class="session-set-row completed" data-set-index="0"><button class="complete-set-btn">✓</button></div></article><button id="save-session-btn" hidden>Complete Workout</button></section>'}));
  await page.goto('https://levelup-fixture.test/');
  const workout=await read('js/workouts/workout-session.js');
  const block=(start,end)=>workout.slice(workout.indexOf(start),workout.indexOf(end,workout.indexOf(start)));
  await page.addScriptTag({content:`
    const plan={id:'custom-plan',name:'Custom arms',days:[{name:'Arms',exercises:[{id:'custom-curl',supersetGroup:'A'},{id:'triceps',supersetGroup:'A'}]}]};
    const session={id:'active-browser-test',status:'in_progress',date:'2026-12-27',planId:plan.id,planSnapshot:plan,trainingDayIndex:0,exercises:[{exerciseId:'custom-curl',equipmentProfileId:'machine-1',sets:[{weight:50,reps:15,completed:false}]},{exerciseId:'triceps',sets:[{weight:60,reps:12,completed:true}]}]};
    const key='level_up_active_workout', history='forge_workout_sessions';
    localStorage.setItem(key,JSON.stringify(session));localStorage.setItem(history,JSON.stringify([{id:'previous'}]));
    const getActiveWorkout=()=>JSON.parse(localStorage.getItem(key)||'null');
    const isCircuit=()=>false,finishSongCaptures=()=>new Promise(()=>{}),stopHoldTimer=()=>{},getWorkoutElapsedMs=()=>3600000,clone=x=>JSON.parse(JSON.stringify(x)),classifyWorkoutSource=()=> 'manual_builder',getLocalDateValue=()=>session.date,tagCircuitSession=()=>{},sessionStorageKey=()=>history,resolveSessionExerciseIdentity=e=>({exerciseId:e.exerciseId}),clearActiveWorkout=()=>localStorage.removeItem(key),renderActiveWorkoutBanner=()=>{},resumeCompletedWorkout=()=>{};
    const showCompletedWorkoutRecap=completed=>{document.body.dataset.recap=completed.id;};
    ${block('function reconcileSupersetCompletion(', 'function bindEquipmentProfileEvents(')}
    ${block('function enrichCompletedExercise(', 'function renderSessionExercises(')}
    ${block('function saveCompletedSession(', 'function saveActiveWorkout(')}
    const logger=document.getElementById('workout-session-logger');logger.__levelUpSession=session;
    bindWorkoutCompletion({plan,logger,session,editingSessionId:null});
    // A replacement hidden button cannot break the real visible Finish.
    const old=logger.querySelector('#save-session-btn');old.replaceWith(old.cloneNode(true));
  `});
  await page.locator('.logger-list-finish').click();
  const result=await page.evaluate(()=>({history:JSON.parse(localStorage.getItem('forge_workout_sessions')),active:localStorage.getItem('level_up_active_workout'),recap:document.body.dataset.recap}));
  assert.equal(result.active,null);
  assert.equal(result.recap,'session-browser-test');
  assert.equal(result.history.length,2);
  assert.equal(result.history[0].id,'previous');
  assert.equal(result.history[1].exercises[0].sets[0].completed,true);
  assert.equal(result.history[1].exercises[0].sets[0].reps,15);
  assert.equal(result.history[1].exercises[0].supersetGroup,'A');
  assert.equal(result.history[1].exercises[0].equipmentProfileId,'machine-1');
  await page.close();
  console.log('Visible Finish saves custom superset history and opens recap even with a replaced hidden button and hanging optional native service.');
  // Independent authority is an actual early classic script. Exercise both
  // visible controls with the real file, including a later capture listener
  // that would otherwise swallow the Finish click.
  const rescuePage=await browser.newPage({viewport:{width:393,height:844}});
  await rescuePage.route('https://levelup-recovery.test/',route=>route.fulfill({contentType:'text/html',body:'<section id="workout-session-logger"><button class="logger-list-finish">Finish</button><button id="save-session-btn">Complete Workout</button></section><button data-recover-active-workout>Save recorded workout</button>'}));
  await rescuePage.goto('https://levelup-recovery.test/');
  await rescuePage.addScriptTag({content:await read('js/workouts/workout-finish-authority.js')});
  await rescuePage.evaluate(()=>{
    window.addEventListener('click',event=>{if(event.target.closest('.logger-list-finish,#save-session-btn'))event.stopImmediatePropagation();},true);
    window.recoveredRecaps=[];
    window.__levelUpAfterRecoveredWorkout=completed=>window.recoveredRecaps.push(completed.id);
    window.seedRecovery=(id)=>{
      const active={id:'active-'+id,status:'in_progress',date:'2026-12-27',pausedAt:'2026-12-27T17:07:00Z',accumulatedMs:3180000,planId:'custom',trainingDayName:'Day 3 — Chest / Arms / Core',planSnapshot:{id:'custom',days:[{exercises:[{id:'curl',supersetGroup:'A'},{id:'pushdown',supersetGroup:'A'},{id:'back'}]}]},exercises:[{exerciseId:'curl',sets:[{weight:50,reps:12,completed:true}]},{exerciseId:'pushdown',sets:[{weight:60,reps:12,completed:true}]},{exerciseId:'back',sets:[{completed:false}]}]};
      localStorage.setItem('level_up_active_workout',JSON.stringify(active));
      const logger=document.getElementById('workout-session-logger'); logger.__levelUpSession=active;
      logger.querySelectorAll('button').forEach(b=>b.disabled=false);
      logger.__levelUpCompletionHandler=()=>{throw Error('Broken logger callback');};
    };
    localStorage.setItem('forge_workout_sessions',JSON.stringify([{id:'old'}]));window.seedRecovery('first');
  });
  await rescuePage.locator('.logger-list-finish').click();
  assert.equal(await rescuePage.evaluate(()=>localStorage.getItem('level_up_active_workout')),null);
  assert.equal(await rescuePage.locator('#levelup-workout-save-status').count(),0,'successful Finish stays silent; no obsolete status dialog');
  await rescuePage.evaluate(()=>window.seedRecovery('second'));
  await rescuePage.locator('#save-session-btn').click();
  assert.equal(await rescuePage.evaluate(()=>localStorage.getItem('level_up_active_workout')),null);
  assert.equal(await rescuePage.locator('#levelup-workout-save-status').count(),0,'successful Finish stays silent; no obsolete status dialog');
  await rescuePage.evaluate(()=>window.seedRecovery('third'));
  await rescuePage.evaluate(()=>document.querySelector('[data-recover-active-workout]').hidden=false);
  rescuePage.once('dialog',d=>d.accept());
  await rescuePage.locator('[data-recover-active-workout]').click();
  const restored=await rescuePage.evaluate(()=>JSON.parse(localStorage.getItem('forge_workout_sessions')));
  assert.deepEqual(restored.map(r=>r.id),['old','session-first','session-second','session-third']);
  assert.deepEqual(await rescuePage.evaluate(()=>window.recoveredRecaps),['session-first','session-second','session-third']);
  assert.equal(restored[3].exercises[2].sets[0].completed,false);
  assert.equal(await rescuePage.evaluate(()=>localStorage.getItem('level_up_active_workout')),null);
  console.log('Early Finish and independent recovery save preserve partial custom superset workouts despite swallowed clicks or broken logger callbacks.');
  await rescuePage.close();
} finally { await browser.close(); }
