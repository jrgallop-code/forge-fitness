import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {firefox,webkit} from 'playwright';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const css=[...read('index.html').matchAll(/href="(css\/[^"?]+\.css)(?:\?[^"]*)?"/g)].map(m=>m[1]).filter(p=>existsSync(new URL(p,root))).map(read).join('\n');
const engine=process.env.EXPENDITURE_ENGINE==='webkit'?webkit:firefox;
const browser=await engine.launch({headless:true});
try{
 for(const [theme,width,height,pro] of [['elevate-light',320,568,false],['elevate-dark',393,852,true]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://intro.test/**',route=>{
   const path=new URL(route.request().url()).pathname.slice(1);
   if(!path)return route.fulfill({contentType:'text/html',body:`<!doctype html><html data-theme="${theme}" data-theme-mode="${theme.endsWith('dark')?'dark':'light'}"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body><main id="content"><section>Dashboard</section></main></body></html>`});
   if(path.startsWith('assets/')&&existsSync(new URL(path,root)))return route.fulfill({contentType:path.endsWith('.webp')?'image/webp':path.endsWith('.png')?'image/png':'application/octet-stream',body:readFileSync(new URL(path,root))});
   return route.fulfill({status:404,body:'Not found'});
  });
  await page.goto('https://intro.test/');
  await page.addScriptTag({content:`
   localStorage.setItem("level_up_cloud_session",JSON.stringify({token:"test"}));localStorage.setItem("level_up_cloud_account",JSON.stringify({id:"test"}));localStorage.setItem("level_up_verified_membership_v1",JSON.stringify({token:"test",owner:"test"}));
   const onboardingIsHandled=()=>true,hasVerifiedPro=()=>${pro},testingPurchases=()=>false,simulatorAvailable=()=>true,openMembershipOffer=()=>window.paywallOpened=true;
   document.addEventListener('levelup:navigate',event=>window.destination=event.detail);
   window.enterNutrition=()=>document.getElementById('content').innerHTML='<section data-calories-hub>Nutrition</section><div hidden><div aria-modal="true"></div></div>';
   `+read('js/nutrition/expenditure-intro.js').replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+'\ninitializeExpenditureIntroduction();'});
  assert.equal(await page.locator('#nutrition-expenditure-intro').count(),0);
  await page.evaluate(()=>window.enterNutrition());
  const dialog=page.locator('#nutrition-expenditure-intro[open]');
  await dialog.waitFor();
  const palette=await dialog.evaluate(el=>{
    const probe=document.createElement('span');
    probe.style.setProperty('background-color','var(--card)','important');
    probe.style.setProperty('color','var(--heading)','important');
    el.append(probe);
    const expected={background:getComputedStyle(probe).backgroundColor,text:getComputedStyle(probe).color};
    const actual={background:getComputedStyle(el).backgroundColor,text:getComputedStyle(el.querySelector('h1')).color};
    probe.remove();return {expected,actual,backgroundImage:getComputedStyle(el).backgroundImage};
  });
  assert.deepEqual(palette.actual,palette.expected,theme+" should use current app surfaces and ink");
  assert.equal(palette.backgroundImage,'none');

  for(let i=0;i<3;i++){
   const bounds=await dialog.evaluate(el=>{const r=el.getBoundingClientRect(),b=el.querySelector('[data-nei-next]').getBoundingClientRect();return {dialog:r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1,action:b.top>=r.top&&b.bottom<=r.bottom+1&&b.height>=44,animation:getComputedStyle(el.querySelector('.nei-scene')).animationName}});
   assert.equal(bounds.dialog,true);assert.equal(bounds.action,true);assert.equal(bounds.animation,'none');
   assert.equal(await dialog.locator('[data-nei-page][aria-current="step"]').count(),1);
   assert.equal(await dialog.locator('[data-nei-page][aria-current="step"]').getAttribute('data-nei-page'),String(i));
   if(i<2)await dialog.locator('[data-nei-next]').click();
  }
  assert.match(await dialog.locator('[data-nei-next]').innerText(),pro?/View my expenditure/:/Explore Level Up Pro/);
  await dialog.locator('[data-nei-next]').click();await dialog.waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>Boolean(window.paywallOpened)),!pro);
  if(pro)assert.equal(await page.evaluate(()=>window.destination.tab),'nutrition');
  await page.evaluate(()=>{document.getElementById('content').innerHTML='<section>Dashboard</section>';window.enterNutrition()});
  await page.waitForTimeout(600);
  assert.equal(await page.locator('#nutrition-expenditure-intro[open]').count(),0);
  assert.deepEqual(errors,[]);await context.close();
  console.log(engine.name(),theme,width,'first-visit, membership action, reduced motion and safe bounds passed');
 }
}finally{await browser.close()}
