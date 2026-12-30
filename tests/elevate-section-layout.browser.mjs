import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const { firefox, webkit, chromium } = createRequire(import.meta.url)('playwright');
const read = p => readFileSync(new URL('../'+p, import.meta.url), 'utf8');
const cssPath = 'css/elevate-section-layout.css';
const styles = [...read('index.html').matchAll(/href="(css\/[^"?]+\.css)(?:\?[^"]*)?"/g)]
  .map(m => m[1]).filter(p => p!==cssPath && existsSync(new URL('../'+p,import.meta.url)))
  .map(read).join('\n');
const dynamicStyles = ['css/dashboard-recovery-card.css','css/dashboard-food-summary.css','css/workout-landing-live.css','css/workout-landing-live-polish.css']
  .filter(p => existsSync(new URL('../'+p,import.meta.url))).map(read).join('\n');
const flat = read(cssPath);
const fixtures = [
  { name:'today', cls:'dashboard-command-center', markup:`
    <section id="weekly" class="dashboard-command-weekly"><div class="dashboard-command-weekly-head"><h2>Training Summary</h2></div>
      <div class="dashboard-weekly-grid">${['Workouts','Working Sets','Exercises'].map((s,i)=>`<div class="dashboard-weekly-metric" id="metric${i}"><span>${s}</span><strong>${i+4}</strong><em>last 7 days</em></div>`).join('')}</div></section>
    <section class="dashboard dashboard-command-insights"><article id="weight" class="metric-card dashboard-weight-trend-card"><h3>Weight trend</h3><p>168 lb</p></article><article id="sets" class="metric-card dashboard-seven-day-sets-card"><h3>Sets</h3><p>54</p></article><article id="locked" class="metric-card sim-locked-dashboard"><h3>Pro feature</h3><button class="primary-btn" data-sim-preview>Upgrade to Pro</button></article></section>
    <section class="dashboard-habit-section"><div class="dashboard-habit-grid"><button id="habit" class="dashboard-habit-card dashboard-habit-card--weigh-in"><strong>Weigh-ins</strong></button><div id="checkin" class="dashboard-habit-card dashboard-habit-checkins-locked"><div class="dashboard-checkins-pro-overlay"><button class="primary-btn">Upgrade to Pro</button></div></div></div></section>`,
    flat:['weekly','weight','sets','habit'], unchanged:['locked','checkin'] },
  {name:'nutrition',markup:`<section class="food-log-page"><header class="food-log-heading"><h2>Nutrition</h2><button class="primary-btn" id="add">+ Log Food</button></header><article class="food-daily-summary" id="summary"><div class="food-calorie-total"><strong>1,740</strong><small>of 2,400 calories</small></div></article>
    <div class="food-meals"><details class="food-meal" id="meal"><summary><span class="food-meal-title"><strong>Breakfast</strong><small>2 items</small></span><b>520 kcal</b></summary><div class="food-meal-body"><p>Food entry</p></div></details><details class="food-meal"><summary><strong>Lunch</strong></summary></details></div></section>`,flat:['summary','meal'],unchanged:['add']},
  {name:'workouts', markup:`<section id="workouts" class="workout-page section-card workout-live-page"><section class="workout-live-landing"><h2>Workouts</h2><article id="featured" class="workout-live-program-card"><strong>Featured program</strong></article><div class="workout-live-plan-list"><article id="routine" class="workout-live-plan-row"><div class="workout-live-row-main lu-program-row-main" role="button" tabindex="0"><span class="workout-live-row-copy"><strong>Upper Body</strong><em>Strength & hypertrophy</em></span></div><button class="workout-live-row-action">Open</button></article></div></section></section>`,flat:['routine'],unchanged:['featured']},
  {name:'progress',markup:`<section class="section-card progress-page" id="progress"><h2>Progress</h2><div id="lifting-progress"><div class="training-summary-grid"><div id="training" class="training-summary-card"><span>Workouts</span><strong>10</strong></div><div class="training-summary-card"><span>Sets</span><strong>58</strong></div></div><article class="analytics-card" id="chart"><h3>Training volume</h3><svg width="100%" viewBox="0 0 300 100" aria-label="Example chart"><path d="M0 80 L60 40 L120 60 L180 20 L240 40 L300 10" fill="none" stroke="var(--accent)"/></svg></article><section id="pro" class="analytics-card sim-inline-locked"><button data-sim-preview>Unlock Pro</button></section></div></section>`,flat:['training','chart'],unchanged:['pro']},
  {name:'more', markup:`<section class="more-menu-grid"><div class="more-menu-group" id="group"><h3>Account & app</h3><button class="more-menu-card" id="account"><span class="more-menu-icon">A</span><span><strong>Account & Cloud</strong></span></button><button class="more-menu-card"><span class="more-menu-icon">B</span><span><strong>Appearance</strong></span></button></div></section>`,flat:['account'],unchanged:[]},
  {name:'logger',markup:`<section class="workout-page section-card workout-live-page" id="logger"><section class="workout-live-landing" hidden></section><article class="session-exercise-card" id="exercise"><h3>Bench press</h3><button class="primary-btn">Complete set</button></article></section>`,flat:[],unchanged:['logger','exercise']}
];
// Match the explicit hierarchy in elevate-section-layout.css; do not weaken
// checks for individual rows and metric separators.
const bottomRules={weekly:'3px',summary:'3px',chart:'3px',meal:'2px',routine:'1px',weight:'1px',sets:'1px',habit:'1px',training:'1px',account:'1px'};
const engine=process.env.SECTION_ENGINE||'firefox';
const browser=await ({firefox,webkit,chromium}[engine]).launch({
  headless:true,...(process.env.SECTION_CHROMIUM_PATH?{executablePath:process.env.SECTION_CHROMIUM_PATH,args:['--no-sandbox']}:{}),
});
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  for(const theme of ['elevate-light','elevate-dark']) {
    for(const width of [320,390,430]) {
      await page.setViewportSize({width,height:844});
      for(const f of fixtures) {
        await page.setContent(`<!doctype html><html class="levelup-native-ios" data-theme="${theme}" data-theme-mode="${theme.endsWith('light')?'light':'dark'}" data-ios-quick-log-installed="1"><head><style>${styles}</style><style id="flat"></style><style>${dynamicStyles}</style></head><body><div id="app"><main id="content" class="${f.cls||''}">${f.markup}</main></div></body></html>`);
        const snapshot=async id=>page.locator('#'+id).evaluate(el=>{const s=getComputedStyle(el);return {background:s.backgroundColor, border:s.borderTopWidth,radius:s.borderTopLeftRadius,shadow:s.boxShadow};});
        const before={};
        for(const id of f.unchanged) before[id]=await snapshot(id);
        await page.locator('#flat').evaluate((el,css)=>{el.textContent=css;},flat);
        for(const id of f.flat) {
          const s=await snapshot(id);
          assert.equal(s.background,'rgba(0, 0, 0, 0)',`${theme} ${width} ${id} background`);
          assert.equal(s.border,'0px',`${theme} ${width} ${id} border`);
          assert.equal(s.radius,'0px',`${theme} ${width} ${id} radius`);
          assert.equal(s.shadow,'none',`${theme} ${width} ${id} shadow`);
          assert.equal(await page.locator('#'+id).evaluate(el=>getComputedStyle(el).borderBottomWidth),bottomRules[id],`${theme} ${width} ${id} divider`);
        }
        if(f.name==='today'){
          assert.equal(await page.locator('#metric0').evaluate(el=>getComputedStyle(el).borderInlineEndWidth),'1px','Weekly metrics keep thin vertical separators');
        }
        for(const id of f.unchanged) assert.deepEqual(await snapshot(id),before[id],`${theme} ${width} protected ${id}`);
        if(f.name==='nutrition'){
          const meal=page.locator('#meal > summary');
          assert((await meal.boundingBox()).height>=60,'Meal target remains easy to tap');
          await meal.click();
          assert(await page.locator('#meal').evaluate(el=>el.open),'Meal still opens');
        }
        if(f.name==='more') assert((await page.locator('#account').boundingBox()).height>=44,'Settings target remains easy to tap');
        if(f.name==='progress') {
          const rect=await page.locator('#chart svg').boundingBox();
          assert(rect && rect.width>0 && rect.x>=-1 && rect.x+rect.width<=width+1,'Chart fits the viewport');
        }
      }
    }
  }
  console.log('Section-based Elevate: both themes, three iPhone widths, card protections and tap targets passed ('+engine+')');
}finally{await browser.close();}
