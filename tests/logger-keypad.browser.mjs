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
  console.log(theme,width,unit,'first tap, cancelled gesture, release fallback, RIR help, next, collapse, drop-only menu OK');
  await page.close();
 }
}finally{await browser.close()}
