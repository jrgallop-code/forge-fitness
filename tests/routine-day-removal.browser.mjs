import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium,firefox,webkit} from 'playwright';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const strip=s=>s.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
const engine=process.env.CHROMIUM_PATH?chromium:process.env.REVIEW_ENGINE==='webkit'?webkit:firefox;
const browser=await engine.launch(process.env.CHROMIUM_PATH?{headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{headless:true});
try{
 for(const [theme,width] of [['elevate-light',320],['elevate-dark',393]]){
  const page=await browser.newPage({viewport:{width,height:740}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setContent(`<!doctype html><html data-theme="${theme}" data-theme-mode="${theme.endsWith('dark')?'dark':'light'}"><body><main id="content"><section id="plan-builder" class="plan-builder"><div class="builder-heading"><h3>Build Routine</h3><button id="close-plan-builder-btn">Close</button></div><div class="builder-field"><input id="plan-name"></div><div id="workout-days"></div><div class="builder-footer"><button id="add-day-btn">Add Day</button><button id="save-plan-btn">Next</button></div></section></main></body></html>`);
  for(const css of ['styles.css','routine-builder.css','elevate-light-ui.css','elevate-dark-ui.css'])await page.addStyleTag({content:read('css/'+css)});
  await page.addScriptTag({content:strip(read('js/workouts/routine-day-identity.js'))+'\n'+strip(read('js/workouts/manual-plan-setup.js'))+`
   const getExerciseById=()=>null;
   window.openFixture=(editing)=>{
    const plan={...(editing?{id:'routine'}:{}),days:[{name:'Push',exercises:[{id:'press'}]},{name:'Pull',exercises:editing?[{id:'row'}]:[]}]};
    ensureRoutineDayIds(plan);
    const render=()=>{document.getElementById('workout-days').innerHTML=plan.days.map(d=>'<div class="workout-day-card"><input class="day-name-input" value="'+d.name+'"></div>').join('');
     initializeRoutineEditor({plan,render,changed(){},removeDay(index){const r=removeRoutineDay(plan,index);render();return r;},restoreDay(r){const i=restoreRoutineDay(plan,r);render();document.dispatchEvent(new CustomEvent('levelup:routine-day-selected',{detail:{dayIndex:i}}));return i;}});};
    document.dispatchEvent(new CustomEvent('levelup:plan-builder-opened'));render();
   };
   window.openFixture(false);
  `});
  await page.getByRole('tab',{name:'Pull'}).click();
  const remove=page.getByRole('button',{name:'Remove Day',exact:true});
  await remove.click();
  assert.equal(await page.getByRole('tab').count(),1);assert.equal(await page.locator('dialog[open]').count(),0);
  assert.equal(await remove.isDisabled(),true);
  await page.getByRole('button',{name:'Undo'}).click();assert.equal(await page.getByRole('tab').count(),2);
  await page.evaluate(()=>window.openFixture(true));
  await page.getByRole('tab',{name:'Pull'}).click();await remove.click();
  assert.equal(await page.locator('dialog[open]').count(),1);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await page.getByRole('tab').count(),2);
  await remove.click();await page.locator('[data-confirm-day-remove]').click();assert.equal(await page.getByRole('tab').count(),1);
  await page.getByRole('button',{name:'Undo'}).click();assert.equal(await page.getByRole('tab').count(),2);
  assert.equal(await page.locator('[data-routine-toolbar]').evaluate(el=>el.scrollWidth>el.clientWidth+1),false);
  assert.deepEqual(errors,[]);await page.close();
  console.log(engine.name(),theme,width,'day removal, confirmation, undo and final-day protection passed');
 }
}finally{await browser.close();}
