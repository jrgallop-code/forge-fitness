import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {firefox,webkit} from 'playwright';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const css=[...read('index.html').matchAll(/href="(css\/[^"?]+\.css)(?:\?[^"]*)?"/g)].map(m=>m[1]).filter(p=>existsSync(new URL(p,root))).map(read).join('\n');
const engine=process.env.SMART_BUILD_ENGINE==='webkit'?webkit:firefox;
const browser=await engine.launch({headless:true});
try{
 for(const [theme,width] of [['elevate-light',320],['elevate-dark',393]]){
  const context=await browser.newContext({viewport:{width,height:740},reducedMotion:'reduce'});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://smart-build.test/**',route=>{
   const path=new URL(route.request().url()).pathname.slice(1);
   if(!path)return route.fulfill({contentType:'text/html',body:`<!doctype html><html data-theme="${theme}" data-theme-mode="${theme.endsWith('dark')?'dark':'light'}"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body><main id="content"><section class="section-card smart-build-dedicated-page"><div data-workout-home></div></section></main><nav class="bottom-nav">Tabs</nav></body></html>`});
   if(path.startsWith('assets/')&&existsSync(new URL(path,root)))return route.fulfill({contentType:path.endsWith('.webp')?'image/webp':'application/octet-stream',body:readFileSync(new URL(path,root))});
   return route.fulfill({status:404,body:'Not found'});
  });
  await page.goto('https://smart-build.test/');
  await page.addScriptTag({content:`
    const getTrainingPreferences=()=>({}),getAllExercises=()=>[],showRoutineLock=()=>false;
    const renderMusclePriorityChoice=(m,selected)=>'<button class="muscle-priority-card '+(selected?'selected':'')+'" data-priority="'+m+'"><span class="muscle-priority-visual"></span><span class="muscle-priority-label">'+m+'</span></button>';
    `+read('js/workouts/smart-build.js').replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+`
    const root=document.querySelector('.smart-build-dedicated-page');initializeSmartBuild(root);openSmartBuild(root);
  `});
  const wizard=page.locator('[data-smart-build-wizard]');
  await wizard.locator('[data-goal="strength"]').click();
  assert.equal(await wizard.locator('[data-goal="strength"]').getAttribute('aria-pressed'),'true');
  for(let step=2;step<=5;step++){
    await wizard.locator('[data-smart-next]').click();
    assert.equal(await wizard.locator('[data-smart-step-caption]').textContent(),`Step ${step} of 6`);
  }
  await wizard.locator('[data-equipment="Dumbbells"]').click();
  assert.equal(await wizard.locator('[data-equipment="Dumbbells"]').getAttribute('aria-pressed'),'true');
  assert.equal(await wizard.locator('[data-equipment="Full Gym"]').getAttribute('aria-pressed'),'false');
  assert.equal(await wizard.locator('.smart-equipment-grid img').count(),5);
  const geometry=await wizard.locator('.smart-equipment-grid').evaluate(el=>{
   const box=el.getBoundingClientRect();return [...el.querySelectorAll('button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=box.left-1&&r.right<=box.right+1&&r.height>=44;});
  });
  assert.equal(geometry,true,`${theme} equipment cards fit`);
  assert.equal(await wizard.locator('.smart-question-card').evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.equal(await page.locator('.bottom-nav').evaluate(el=>getComputedStyle(el).display),'none');
  await wizard.locator('[data-smart-back]').click();
  assert.equal(await wizard.locator('[data-smart-step-caption]').textContent(),'Step 4 of 6');
  assert.deepEqual(errors,[]);
  await context.close();console.log(engine.name(),theme,width,'Smart Build navigation, layout and reduced motion passed');
 }
}finally{await browser.close()}
