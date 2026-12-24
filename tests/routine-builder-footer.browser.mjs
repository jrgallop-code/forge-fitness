import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium,firefox} from 'playwright';

const read = p => readFileSync(new URL('../'+p,import.meta.url),'utf8');
const editor = read('js/workouts/manual-plan-setup.js');
const mount = editor.slice(editor.indexOf('export function mountRoutineLayout('), editor.indexOf('export function initializeRoutineEditor(')).replace('export function','function');
const styles = ['styles.css','routine-builder.css','workout-landing-live-polish.css','ios-quick-log.css','elevate-light-ui.css','elevate-dark-ui.css'].map(p=>read('css/'+p));
const card = name => '<article class="exercise-builder-row"><div class="routine-exercise-content"><h3>'+name+'</h3>'+Array.from({length:5},()=>'<div class="routine-set-row"><span>1</span><input value="20"><input value="10"><button>−</button></div>').join('')+'</div></article>';
const browser=process.env.CHROMIUM_PATH?await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}):await firefox.launch({headless:true});
try {
 for(const theme of ['elevate-light','elevate-dark'])for(const width of [320,393,430]){
  const page=await browser.newPage({viewport:{width,height:760}});
  await page.setContent('<!doctype html><html data-theme="'+theme+'"><body><main id="content" class="workout-live-page"><section class="routine-builder manual-catalogue plan-builder" id="plan-builder"><div class="builder-heading"><h3>Build Routine</h3></div><div class="builder-field"><input id="plan-name"></div><div id="workout-days"><div class="workout-day-card"><div class="exercise-builder-list">'+card('Copenhagen Plank')+card('Squat')+card('Curl')+'</div><button class="add-exercise-btn">Add Exercises</button></div></div><div class="builder-footer"><button id="add-day-btn">Add Training Day</button><button id="save-plan-btn">Next</button></div></section></main><nav class="bottom-nav"></nav><button class="ios-quick-log-nav">+</button></body></html>');
  for(const content of styles)await page.addStyleTag({content});
  await page.addScriptTag({content:mount+'\nmountRoutineLayout(document.querySelector("#plan-builder"));mountRoutineLayout(document.querySelector("#plan-builder"));'});
  const layout=()=>page.evaluate(()=>{
   const s=document.querySelector('.routine-builder-scroll'),f=document.querySelector('#plan-builder > .builder-footer'),next=document.querySelector('#save-plan-btn'),day=document.querySelector('#add-day-btn'),add=document.querySelector('.add-exercise-btn');
   return {scrollBottom:s.getBoundingClientRect().bottom,footerTop:f.getBoundingClientRect().top,footerBottom:f.getBoundingClientRect().bottom,nextBottom:next.getBoundingClientRect().bottom,dayAfter:day.getBoundingClientRect().top>=add.getBoundingClientRect().bottom,canScroll:s.scrollHeight>s.clientHeight,quick:getComputedStyle(document.querySelector('body > .ios-quick-log-nav')).display,wrappers:document.querySelectorAll('.routine-builder-scroll').length,footerDisplay:getComputedStyle(f).display};
  });
  const a=await layout();assert.equal(a.wrappers,1);assert.equal(a.quick,'none');assert.ok(a.canScroll);assert.ok(a.dayAfter);assert.ok(Math.abs(a.scrollBottom-a.footerTop)<1);assert.ok(Math.abs(a.footerBottom-760)<1);
  await page.locator('.routine-builder-scroll').evaluate(el=>el.scrollTop=el.scrollHeight);
  const b=await layout();assert.equal(a.nextBottom,b.nextBottom);assert.ok(b.dayAfter);
  await page.locator('#add-day-btn').click();
  await page.evaluate(()=>{document.body.classList.add('manual-picker-open');document.querySelector('#workout-days').hidden=true;document.querySelector('#plan-builder > .builder-footer').hidden=true;});
  assert.equal((await layout()).footerDisplay,'none');
  assert.equal(await page.locator('#add-day-btn').isVisible(),false);
  await page.evaluate(()=>{document.body.classList.remove('manual-picker-open');document.querySelector('#workout-days').hidden=false;document.querySelector('#plan-builder > .builder-footer').hidden=false;});
  await page.locator('#save-plan-btn').click();
  await page.locator('#plan-builder').evaluate(el=>el.hidden=true);
  assert.equal(await page.locator('.ios-quick-log-nav').isVisible(),true);
  await page.close();
  console.log('PASS',theme,width);
 }
}finally{await browser.close();}
