import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const {firefox,webkit}=createRequire(import.meta.url)('playwright');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const styles=[...read('index.html').matchAll(/href="(css\/[^"?]+\.css)(?:\?[^"]*)?"/g)].map(m=>m[1]).filter(p=>existsSync(new URL('../'+p,import.meta.url))).map(read).join('\n');
const library=read('js/workouts/exercise-library-page.js').match(/const styles=`([\s\S]*?)`;\s*export function installExerciseLibraryStyles/)[1];
const plan=`<section class="workout-page section-card showing-plan-details"><section id="workout-plan-detail-screen" class="workout-plan-detail-screen"><h2>Full body</h2><h3 class="plan-workouts-title">Workout breakdown</h3><div class="plan-detail-days is-day-list">${[1,2,3].map(i=>`<section class="plan-detail-day" data-plan-day-index="${i-1}"><div class="plan-detail-day-heading"><div><span>DAY ${i}</span><h3>Strength ${i}</h3></div><strong>2 exercises<button data-start-plan-day="${i-1}" style="min-height:44px">Start ›</button></strong></div><div class="plan-detail-exercise-list">${['Barbell Romanian Deadlift','Incline Dumbbell Chest Press'].map(n=>`<button class="plan-detail-exercise-row has-exercise-guide" data-exercise-guide="x"><span class="plan-detail-exercise-thumb"><span class="routine-thumbnail" style="position:relative;display:inline-grid;place-items:center;width:44px;height:44px;overflow:hidden"><img alt="" width="44" height="44" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></span></span><span class="plan-detail-exercise-copy"><span class="plan-detail-exercise-name">${n}<span class="exercise-guide-label">Form guide</span></span><span class="plan-detail-exercise-target">3 sets × 10–12 reps</span></span></button>`).join('')}</div></section>`).join('')}</div></section></section>`;
const lib=`<section id="standalone-exercise-library" class="exercise-library-page"><button data-library-back>← Workout</button><header><h2>Exercise Library</h2></header><button data-library-create class="primary-btn">Create custom exercise</button><div data-library-browse><input data-library-search><div class="exercise-library-tabs"><button aria-pressed="true">All</button><button>My Exercises</button><button>Strength</button></div><p data-library-count>2 exercises</p><div data-library-results>${['Barbell Romanian Deadlift','Incline Dumbbell Chest Press'].map(n=>`<div class="exercise-library-row"><button class="exercise-library-guide" data-library-guide="x"><span class="routine-thumbnail" style="position:relative;display:inline-grid;place-items:center;width:44px;height:44px;overflow:hidden"><img alt="" width="44" height="44" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></span><span><strong>${n}</strong><small>Barbell · Form guide</small></span></button><span>›</span></div>`).join('')}</div></div></section>`;
const browser=await (process.env.SECTION_ENGINE==='webkit'?webkit:firefox).launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 for(const theme of ['elevate-light','elevate-dark'])for(const width of [320,390,430]){
  await page.setViewportSize({width,height:844});
  const doc=markup=>`<!doctype html><html class="levelup-native-ios" data-theme="${theme}" data-theme-mode="${theme.endsWith('light')?'light':'dark'}"><head><style>${styles}</style><style>${library}</style></head><body><div id="app"><main id="content">${markup}</main></div></body></html>`;
  await page.setContent(doc(plan));
  const days=await page.locator('[data-plan-day-index]').evaluateAll(els=>els.map(el=>{const s=getComputedStyle(el),r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,width:r.width,radius:s.borderRadius,border:s.borderTopWidth,bg:s.backgroundColor}}));
  assert.equal(days.length,3);assert.ok(days[1].top>=days[0].bottom-1);assert.ok(days[2].top>=days[1].bottom-1);
  for(const d of days){assert.equal(d.radius,'0px');assert.equal(d.bg,'rgba(0, 0, 0, 0)');assert.equal(d.border,'3px');assert.ok(d.width<=width);}
  const row=await page.locator('.plan-detail-exercise-row').first().evaluate(el=>{const s=getComputedStyle(el);return {radius:s.borderRadius,bg:s.backgroundColor,border:s.borderBottomWidth,h:el.getBoundingClientRect().height}});
  assert.deepEqual({radius:row.radius,bg:row.bg,border:row.border},{radius:'0px',bg:'rgba(0, 0, 0, 0)',border:'1px'});assert.ok(row.h>=68);
  const thumb=await page.locator('.plan-detail-exercise-thumb').first().evaluate(el=>{
    const inner=el.querySelector('.routine-thumbnail'),img=inner.querySelector('img');
    const outer=el.getBoundingClientRect(),a=inner.getBoundingClientRect(),b=img.getBoundingClientRect();
    return {w:outer.width,h:outer.height,dw:outer.width-b.width,dh:outer.height-b.height,
       innerWidth:a.width,innerHeight:a.height,imageWidth:b.width,imageHeight:b.height,fit:getComputedStyle(img).objectFit};
  });
  assert.equal(thumb.w,56);assert.equal(thumb.h,56);assert.ok(thumb.dw<=2.1&&thumb.dh<=2.1,'image fills the outer frame, allowing only its thin border');
  assert.equal(thumb.innerWidth,thumb.imageWidth);assert.equal(thumb.innerHeight,thumb.imageHeight);assert.equal(thumb.fit,'cover');
  await page.setContent(doc(lib));
  const palette=await page.locator('#standalone-exercise-library').evaluate(el=>({bg:getComputedStyle(el).backgroundColor,body:getComputedStyle(document.body).backgroundColor,width:el.getBoundingClientRect().width,scrollWidth:el.scrollWidth}));
  assert.equal(palette.bg,palette.body);assert.ok(palette.scrollWidth<=palette.width+1);
  const lrow=await page.locator('.exercise-library-row').first().evaluate(el=>{const s=getComputedStyle(el);return [s.borderRadius,s.backgroundColor,s.borderBottomWidth]});
  assert.deepEqual(lrow,['0px','rgba(0, 0, 0, 0)','1px']);
  const catalogueThumb=await page.locator('.exercise-library-guide .routine-thumbnail').first().evaluate(el=>{
    const r=el.getBoundingClientRect(),img=el.querySelector('img');return [r.width,r.height,getComputedStyle(img).objectFit];
  });
  assert.deepEqual(catalogueThumb,[54,54,'cover']);
 }
 console.log('Flat program days and themed catalogue: verified three iPhone widths in both themes.');
}finally{await browser.close();}
