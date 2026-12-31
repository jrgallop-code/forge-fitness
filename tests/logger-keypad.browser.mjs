import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { firefox, webkit } from 'playwright';
const read = path => readFile(new URL('../'+path,import.meta.url),'utf8');
const units=(await read('js/core/unit-system.js')).replace(/export /g,'');
const keypad=(await read('js/workouts/logger-keypad.js')).replace(/^import .*\n/m,'').replace(/export /g,'');
const drop=(await read('js/workouts/drop-set-runtime.js')).replace(/^import .*\n/gm,'');
const css=(await Promise.all(['css/appearance-themes.css','css/drop-set-runtime.css','css/workout-mode.css','css/logger-keypad.css'].map(read))).join('\n');
const touch=process.env.KEYPAD_ENGINE==='webkit';
const browser=await (touch?webkit:firefox).launch({headless:true});
try {
 for(const [theme,width,unit] of [['elevate-light',320,'kg'],['elevate-dark',393,'lb'],['elevate-light',430,'lb']]){
  const page=await browser.newPage({viewport:{width,height:760},hasTouch:touch});
  const tap=locator=>touch?locator.tap():locator.click();
  // Use an HTTP origin for unit and workout draft storage without external calls.
  await page.route('http://keypad.test/',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><body></body></html>'}));
  await page.goto('http://keypad.test/');
  await page.evaluate(({theme,unit})=>{
    document.documentElement.dataset.theme=theme;document.documentElement.classList.add('levelup-native-ios');
    window.Capacitor={getPlatform:()=> 'ios'};
    localStorage.setItem('level_up_unit_preferences_v2',JSON.stringify({liftingWeight:unit}));
    const row=i=>`<div class="session-set-row" data-set-index="${i}" style="display:flex;align-items:center;gap:5px;height:60px"><strong>${i+1}</strong><input class="session-weight" type="number" min="0" inputmode="decimal" style="width:75px"><input class="session-reps" type="number" min="0" inputmode="numeric" style="width:65px"><button class="complete-set-btn">✓</button></div>`;
    document.body.innerHTML=`<section id="levelup-workout-mode"><section id="workout-session-logger"><article class="session-exercise-card" data-exercise-index="0" data-exercise-id="test" data-tracking-type="reps"><div style="height:420px"></div>${row(0)}${row(1)}${row(2)}<textarea aria-label="Notes"></textarea></article></section></section>`;
    const logger=document.getElementById('workout-session-logger');
    logger.__levelUpSession={exercises:[{sets:[{},{},{}]}]};
    logger.addEventListener('levelup:set-rir-changed',e=>{window.rirChange=e.detail});
    logger.addEventListener('input',e=>{if(e.target.matches('.session-weight')) window.lastWeight=e.target.value});
  },{theme,unit});
  await page.addStyleTag({content:css});
  await page.addScriptTag({content:units+'\n{\n'+keypad+'\n}\n{\nconst getExerciseById=()=>({equipment:"barbell"});\n'+drop+'\n}'});
  const field=page.locator('.session-weight').first();
  const panel=page.locator('[data-levelup-logger-keypad]');
  assert.equal(await panel.isVisible(),false);
  // Use an actual first tap, not programmatic focus, on a fresh logger.
  await tap(field);
  await panel.waitFor({state:'visible',timeout:1200});
  assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('session-weight')),true);
  assert.equal(await panel.count(),1);
  assert.equal(await page.locator('html').getAttribute('data-levelup-logger-keypad'),null);
  assert.equal(await page.locator('html').getAttribute('data-levelup-logger-keypad-ready'),'1');
  assert.equal(await panel.isVisible(),true);
  assert.equal(await panel.evaluate(el=>getComputedStyle(el).backgroundColor),theme==='elevate-dark'?'rgb(23, 25, 30)':'rgb(238, 242, 247)');
  assert.equal(await field.getAttribute('inputmode'),'none');
  const press=key=>tap(panel.locator(`[data-lu-key="${key}"]`));
  await press('collapse');
  assert.equal(await panel.isVisible(),false);
  // A scroll/cancel does not open the keypad. A release without a synthetic
  // click must still open it, then a delayed retargeted click cannot close it.
  const pointerSequence=cancel=>field.evaluate((el,cancel)=>{
    const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    const props={bubbles:true,cancelable:true,pointerId:42,pointerType:'touch',isPrimary:true,button:0,clientX:x,clientY:y};
    el.dispatchEvent(new PointerEvent('pointerdown',props));
    el.dispatchEvent(new PointerEvent(cancel?'pointercancel':'pointerup',props));
    return {x,y};
  },cancel);
  await pointerSequence(true);
  await page.evaluate(()=>new Promise(requestAnimationFrame));
  assert.equal(await panel.isVisible(),false);
  const coords=await pointerSequence(false);
  await panel.waitFor({state:'visible',timeout:1200});
  await page.evaluate(({x,y})=>document.body.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:1,clientX:x,clientY:y})),coords);
  assert.equal(await panel.isVisible(),true);
  assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('session-weight')),true);
  await press('2');await press('.');await press('5');
  assert.equal(await field.inputValue(),'2.5');
  await press('plus');
  assert.equal(await field.inputValue(),unit==='kg'?'5':'7.5');
  assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('session-weight')),true);
  assert.equal(await page.evaluate(()=>window.lastWeight),unit==='kg'?'5':'7.5');
  // Ordinary logger buttons must still execute the existing canonical-unit
  // bridge; only actual keypad buttons may skip its temporary conversion.
  const normalAction=await page.evaluate(()=>{
    const field=document.querySelector('.session-weight');
    const button=document.querySelector('.complete-set-btn');
    let rendered;
    button.addEventListener('click',()=>{rendered={unit:field.dataset.levelUpRenderedUnit || 'imperial',value:Number(field.value)}},{once:true});
    button.click();
    return rendered;
  });
  assert.equal(normalAction.unit,'imperial');
  assert.ok(Math.abs(normalAction.value-(unit==='kg'?5/0.45359237:7.5))<0.001,'ordinary button reads canonical pounds');
  assert.equal(await field.inputValue(),unit==='kg'?'5':'7.5');
  await press('rir');
  assert.match(await panel.locator('[data-lu-choices]').innerText(),/Optional/);
  await press('rir-info');
  assert.equal(await panel.isVisible(),true);
  assert.match(await panel.locator('[data-lu-choices]').innerText(),/completely optional/);
  assert.match(await panel.locator('[data-lu-choices]').innerText(),/2 RIR/);
  assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('session-weight')),true);
  assert.equal(await page.evaluate(()=>window.rirChange),undefined);
  await press('rir-info-back');
  assert.equal(await panel.isVisible(),true);
  assert.equal(await panel.locator('[data-lu-key="rir-2"]').isVisible(),true);
  await press('rir-2');
  assert.equal(await page.evaluate(()=>window.rirChange.value),2);
  assert.equal(await page.locator('.drop-set-menu-trigger').first().locator('sup').textContent(),'2');
  await press('next');
  assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('session-reps')),true);
  await press('1');await press('0');await press('plus');
  assert.equal(await page.locator('.session-reps').first().inputValue(),'11');
  await press('next');
  assert.equal(await page.evaluate(()=>document.activeElement.closest('.session-set-row').dataset.setIndex),'1');
  const fits=await page.evaluate(()=>{
    const p=document.querySelector('[data-levelup-logger-keypad]').getBoundingClientRect();
    const f=document.activeElement.getBoundingClientRect();
    return p.left>=0&&p.right<=innerWidth+1&&p.bottom<=innerHeight+1&&f.bottom<=p.top;
  });
  assert.equal(fits,true);
  // Reproduce an earlier row retaining focus while another row is checked off.
  await page.evaluate(()=>{
    const rows=[...document.querySelectorAll('.session-set-row')];
    rows[0].classList.add('completed');
    for(const row of rows.slice(1)) row.querySelector('.complete-set-btn').addEventListener('click',()=>row.classList.toggle('completed'));
  });
  await page.locator('.session-reps').first().focus();
  await tap(page.locator('.complete-set-btn').nth(1));
  assert.equal(await panel.isVisible(),true);
  assert.equal(await page.evaluate(()=>document.activeElement.closest('.session-set-row').dataset.setIndex),'2');
  assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('session-weight')),true);
  assert.equal(await panel.locator('[data-lu-key="rir"]').textContent(),'RIR');
  await press('collapse');assert.equal(await panel.isVisible(),false);
  await page.locator('.drop-set-menu-trigger').first().click();
  const menu=page.locator('.drop-set-menu').first();
  assert.equal(await menu.isVisible(),true);
  assert.equal(await menu.locator('[data-set-rir-value]').count(),0);
  assert.equal(await menu.locator('[data-add-drop-set]').count(),1);
  await menu.locator('[data-close-set-menu]').click();
  await tap(field);
  await panel.waitFor({state:'visible',timeout:1200});
  await page.locator('textarea').focus();
  assert.equal(await panel.isVisible(),false);
  assert.equal(await page.locator('textarea').getAttribute('inputmode'),null);
  // Add a realistic cardio card after initial setup: all numeric fields use
  // the existing first-tap behaviour and original input/save event path.
  await page.evaluate(()=>{
    const logger=document.querySelector('#workout-session-logger');
    logger.insertAdjacentHTML('beforeend',`<article class="session-exercise-card cardio-session-card" data-exercise-index="1" data-tracking-type="notes">
      <h4>Rower</h4>
      <label>Time (minutes)<input class="session-cardio-duration" type="number" min="0" step="0.1" inputmode="decimal" placeholder="20"></label>
      <label>Distance (optional)<input class="session-cardio-distance" type="text" placeholder="1500 m"></label>
      <label>Effort (RPE)<input class="session-cardio-rpe" type="number" min="1" max="10" step="0.5" inputmode="decimal"></label>
      <label>Notes<textarea class="session-cardio-notes"></textarea></label>
    </article>`);
    window.cardioEdits={};
    logger.addEventListener('input',e=>{if(e.target.className.startsWith('session-cardio')) window.cardioEdits[e.target.className.split(' ')[0]]=e.target.value;});
  });
  const duration=page.locator('.session-cardio-duration');
  const distance=page.locator('.session-cardio-distance');
  const effort=page.locator('.session-cardio-rpe');
  await tap(duration);
  await panel.waitFor({state:'visible',timeout:1200});
  assert.equal(await duration.getAttribute('inputmode'),'none');
  assert.equal(await panel.locator('[data-lu-key="rir"]').isVisible(),false);
  assert.equal(await panel.locator('[data-lu-key="step"]').isVisible(),false);
  for (const key of ['1','2','.','5','plus']) await press(key);
  assert.equal(await duration.inputValue(),'13.5');
  await press('next');
  assert.equal(await distance.getAttribute('inputmode'),'none');
  assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('session-cardio-distance')),true);
  assert.match(await panel.locator('[data-lu-field]').innerText(),/Distance · m/);
  for (const key of ['1','5','0','0','plus']) await press(key);
  assert.equal(await distance.inputValue(),'1600 m');
  await press('step');
  await press('distance-km');
  assert.equal(await distance.inputValue(),'1600 km');
  await press('collapse');
  await tap(distance);
  await panel.waitFor({state:'visible',timeout:1200});
  for (const key of ['2','.','5']) await press(key);
  assert.equal(await distance.inputValue(),'2.5 km');
  await press('next');
  assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('session-cardio-rpe')),true);
  assert.equal(await effort.getAttribute('inputmode'),'none');
  assert.equal(await panel.locator('[data-lu-key="rir"]').isVisible(),false);
  for (const key of ['8','.','5','plus']) await press(key);
  assert.equal(await effort.inputValue(),'9');
  assert.deepEqual(await page.evaluate(()=>window.cardioEdits),{'session-cardio-duration':'13.5','session-cardio-distance':'2.5 km','session-cardio-rpe':'9'});
  await press('next');
  assert.equal(await panel.isVisible(),false);
  await tap(distance);
  await press('step');
  await press('distance-text');
  assert.equal(await panel.isVisible(),false);
  assert.equal(await distance.getAttribute('inputmode'),'text');
  await distance.fill('2 x 500 m');
  await page.locator('.session-cardio-notes').focus();
  assert.equal(await panel.isVisible(),false);
  assert.equal(await page.locator('.session-cardio-notes').getAttribute('inputmode'),null);
  await tap(distance);
  assert.equal(await panel.isVisible(),false,'Free-form distance remains editable with the text keyboard');
  assert.equal(await distance.inputValue(),'2 x 500 m');
  await tap(field);
  await panel.waitFor({state:'visible',timeout:1200});
  assert.equal(await panel.locator('[data-lu-key="rir"]').isVisible(),true,'RIR returns for lifting');
  await press('collapse');
  console.log(theme,width,unit,'first tap, RIR, cardio time/distance/effort, text fallback, next, collapse and drop-only menu OK');
  await page.close();
 }
}finally{await browser.close()}
