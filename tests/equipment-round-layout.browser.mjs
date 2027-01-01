import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { firefox, webkit } from 'playwright';

const read = p => readFileSync(new URL('../'+p, import.meta.url), 'utf8');
const source = read('js/onboarding/onboarding.js');
const ctx = {answers:{trainingSetup:'full_gym'},intro:(_,title,copy)=>'<h2>'+title+'</h2><p>'+copy+'</p>'};
vm.runInNewContext(source.slice(source.indexOf('const TRAINING_SETUPS='),source.indexOf('const ACQUISITION_SOURCES='))+source.slice(source.indexOf('function schedule('),source.indexOf('function units()'))+';result=schedule("equipment")',ctx);
const styles=['appearance-themes','elevate-dark-ui','onboarding','theme-surface-audit','elevate-typography'].map(name=>read('css/'+name+'.css')).join('\n');
const picker=read('js/workouts/equipment-visual-picker.js').replace(/^export /gm,'').replaceAll('import.meta.url','"https://example.invalid/js/workouts/equipment-visual-picker.js"');
const browser=await (process.env.EQUIPMENT_ENGINE==='webkit'?webkit:firefox).launch({headless:true});
try {
 for (const theme of ['elevate-light','elevate-dark']) for (const width of [320,390,430]) {
  const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
  await page.route('https://example.invalid/assets/equipment-art/**',route=>{
   const file=route.request().url().split('/').pop();
   if(!/^[a-z-]+-v1\.webp$/.test(file))return route.abort();
   return route.fulfill({contentType:'image/webp',body:readFileSync(new URL('../assets/equipment-art/'+file,import.meta.url))});
  });
  await page.setContent('<html data-theme="'+theme+'" data-theme-mode="'+(theme.endsWith('dark')?'dark':'light')+'"><head><base href="https://example.invalid/"><style>'+styles+'</style></head><body style="margin:0;padding:16px"><select id="equipment">'+['','Dumbbells','Barbell','Cable','Machine','Bodyweight','Kettlebell','Smith Machine'].map(x=>'<option value="'+x+'">'+(x||'All')+'</option>').join('')+'</select><div id="preview" class="levelup-onboarding ob-adaptive" style="display:none"><div class="levelup-onboarding-shell"><header class="levelup-onboarding-topbar">Equipment</header><div class="levelup-onboarding-progress"></div><main class="levelup-onboarding-body">'+ctx.result+'</main><footer class="levelup-onboarding-footer"><button>Back</button><button>Continue</button></footer></div></div></body></html>');
  await page.addScriptTag({content:picker+'\nmountEquipmentPicker(document.querySelector("#equipment"));'});
  const circles=page.locator('.equipment-art-rail .equipment-art-disc');
  assert.equal(await circles.count(),7);
  const square=async locator=>{for(const element of await locator.all()){const size=await element.boundingBox();assert.ok(size && size.width>40 && Math.abs(size.width-size.height)<2,JSON.stringify(size));assert.equal(await element.evaluate(el=>getComputedStyle(el).borderTopLeftRadius),'50%')}};
  await square(circles);
  await page.locator('.equipment-art-rail button').first().click();
  assert.equal(await page.locator('#equipment').inputValue(),'Dumbbells');
  await page.locator('[data-equipment-expand]').click();
  await square(page.locator('.equipment-art-gallery .equipment-art-disc'));
  await page.locator('.equipment-art-gallery button').filter({hasText:'Smith Machine'}).click();
  assert.equal(await page.locator('#equipment').inputValue(),'Smith Machine');
  await page.locator('[data-equipment-clear]').click();
  assert.equal(await page.locator('#equipment').inputValue(),'');
  await page.evaluate(()=>{document.querySelector('#preview').style.display='flex';});
  await square(page.locator('.onboarding-setup-grid .ob-equipment-art'));
  assert.equal(await page.locator('[data-training-setup]').count(),4);
  assert.equal(await page.locator('[data-training-setup="full_gym"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('.onboarding-setup-card').first().evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
  assert.ok(await page.locator('.levelup-onboarding-body').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await page.close();
 }
 console.log('Circular equipment artwork and filters checked at 320, 390, and 430 px in both Elevate themes.');
} finally {await browser.close();}
