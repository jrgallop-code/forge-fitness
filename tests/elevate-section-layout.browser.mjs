import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const { firefox, webkit, chromium } = createRequire(import.meta.url)('playwright');
const read = p => readFileSync(new URL('../'+p, import.meta.url), 'utf8');
const cssPath = 'css/elevate-section-layout.css';
const styles = [...read('index.html').matchAll(/href="(css\/[^"?]+\.css)(?:\?[^"]*)?"/g)]
  .map(m => m[1]).filter(p => p!==cssPath && existsSync(new URL('../'+p,import.meta.url)))
  .map(read).join('\n');
const libraryStyles=read('js/workouts/exercise-library-page.js').match(/const styles\s*=\s*`([\s\S]*?)`;/)?.[1]||'';
const dynamicStyles = ['css/dashboard-recovery-card.css','css/dashboard-food-summary.css','css/workout-landing-live.css','css/workout-landing-live-polish.css']
  .filter(p => existsSync(new URL('../'+p,import.meta.url))).map(read).join('\n')+'\n'+libraryStyles;
const flat = read(cssPath);
const fixtures = [
  { name:'today', cls:'dashboard-command-center', markup:`
    <section id="today-card" class="section-card schedule-dashboard-card dashboard-command-today"><div class="schedule-heading"><div><span class="eyebrow">TODAY'S WORKOUT</span><h2>Back, Chest and Core</h2></div><span class="schedule-day-label">Scheduled</span></div><p>Day 1 of your workout plan</p><div class="schedule-actions"><button class="primary-btn" data-schedule-start>Start Workout</button><button class="secondary-btn" data-schedule-open>Schedule</button></div></section>
    <section id="weekly" class="dashboard-command-weekly"><div class="dashboard-command-weekly-head"><h2>Training Summary</h2></div>
      <div class="dashboard-weekly-grid">${['Workouts','Working Sets','Exercises'].map((s,i)=>`<div class="dashboard-weekly-metric" id="metric${i}"><span>${s}</span><strong>${i+4}</strong><em>last 7 days</em></div>`).join('')}</div></section>
    <section class="dashboard dashboard-command-insights"><article id="food" class="dashboard-food-summary-card"><h3>Nutrition</h3><p>1,920 kcal</p></article><article id="weight" class="metric-card dashboard-weight-trend-card"><h3>Weight trend</h3><p>168 lb</p></article><article id="sets" class="metric-card dashboard-seven-day-sets-card"><h3>Sets</h3><p>54</p></article><article id="locked" class="metric-card sim-locked-dashboard"><h3>Pro feature</h3><button class="primary-btn" data-sim-preview>Upgrade to Pro</button></article></section>
    <div class="dashboard-muscle-snapshot-grid" data-dashboard-muscle-snapshot>
      <button id="recovery" class="dashboard-muscle-card is-recovery" data-dashboard-open-muscle-mode="recovery"><span class="dashboard-muscle-copy"><strong>Recovery</strong></span><span class="dashboard-muscle-visual"><svg width="46" height="84"></svg></span></button>
      <button id="volume" class="dashboard-muscle-card is-volume" data-dashboard-open-muscle-mode="volume"><span class="dashboard-muscle-copy"><strong>Volume</strong></span><span class="dashboard-muscle-visual"><svg width="46" height="84"></svg></span></button>
    </div>
    <section class="dashboard-habit-section"><div class="dashboard-habit-grid" id="habits">
      ${[['habit','weigh-in','Weigh-In',30],['workouts','workouts','Workouts',30],['checkin','checkins','Check-Ins',31]].map(([id,kind,label,cells])=>`<button id="${id}" class="dashboard-habit-card dashboard-habit-card--${kind}"><span class="dashboard-habit-card-heading"><strong>${label}</strong><small>Last 30 Days</small></span><span class="dashboard-habit-heatmap">${'<i class="dashboard-habit-cell"></i>'.repeat(cells)}</span><span class="dashboard-habit-divider"></span><span class="dashboard-habit-summary"><b>3/7</b><small>last 7 days</small></span></button>`).join('')}
    </div></section>
    <div class="dashboard-habit-grid"><div id="locked-checkin" class="dashboard-habit-card dashboard-habit-card--checkins dashboard-habit-checkins-locked"><div class="dashboard-checkins-pro-overlay"><button class="primary-btn">Upgrade to Pro</button></div></div></div>
    <div class="dashboard-muscle-snapshot-grid"><button id="locked-recovery" class="dashboard-muscle-card is-recovery sim-locked-dashboard">Unlock Pro</button></div>`,
    flat:['weekly','food','weight','sets'], outlined:['habit','workouts','checkin','recovery','volume'], action:'today-card', unchanged:['locked','locked-checkin','locked-recovery'] },
  {name:'today-empty',cls:'dashboard-command-center',markup:`<section id="today-fallback" class="section-card dashboard-command-today dashboard-command-today-empty"><div><span class="eyebrow">TODAY</span><h2>No workout scheduled</h2><p>Choose your next workout.</p></div><button class="primary-btn" data-dashboard-open-workout>Open Workout</button></section>`,flat:[],action:'today-fallback',unchanged:[]},
  {name:'nutrition',markup:`<section class="food-log-page"><header class="food-log-heading"><h2>Nutrition</h2><button class="primary-btn" id="add">+ Log Food</button></header><article class="food-daily-summary" id="summary"><div class="food-calorie-total"><strong>1,740</strong><small>of 2,400 calories</small></div></article>
    <div class="food-meals"><details class="food-meal" id="meal"><summary><span class="food-meal-title"><strong>Breakfast</strong><small>2 items</small></span><b>520 kcal</b></summary><div class="food-meal-body"><p>Food entry</p></div></details><details class="food-meal"><summary><strong>Lunch</strong></summary></details></div></section>`,flat:['summary','meal'],unchanged:['add']},
  {name:'workouts', markup:`<section id="workouts" class="workout-page section-card workout-live-page"><section class="workout-live-landing"><h2>Workouts</h2><article id="featured" class="workout-live-program-card"><strong>Featured program</strong></article><div class="workout-live-plan-list"><article id="routine" class="workout-live-plan-row"><div class="workout-live-row-main lu-program-row-main" role="button" tabindex="0"><span class="workout-live-row-copy"><strong>Upper Body</strong><em>Strength & hypertrophy</em></span></div><button class="workout-live-row-action">Open</button></article></div></section></section>`,flat:['routine'],unchanged:['featured']},
  {name:'progress',markup:`<section class="section-card progress-page" id="progress"><h2>Progress</h2><div id="lifting-progress"><div class="training-summary-grid"><div id="training" class="training-summary-card"><span>Workouts</span><strong>10</strong></div><div class="training-summary-card"><span>Sets</span><strong>58</strong></div></div><article class="analytics-card" id="chart"><h3>Training volume</h3><svg width="100%" viewBox="0 0 300 100" aria-label="Example chart"><path d="M0 80 L60 40 L120 60 L180 20 L240 40 L300 10" fill="none" stroke="var(--accent)"/></svg></article><section id="pro" class="analytics-card sim-inline-locked"><button data-sim-preview>Unlock Pro</button></section></div></section>`,flat:['training','chart'],unchanged:['pro']},
  {name:'more', markup:`<section class="more-menu-grid"><div class="more-menu-group" id="group"><h3>Account & app</h3><button class="more-menu-card" id="account"><span class="more-menu-icon">A</span><span><strong>Account & Cloud</strong></span></button><button class="more-menu-card" id="last-setting"><span class="more-menu-icon">B</span><span><strong>Appearance</strong></span></button></div><div class="more-menu-group"><h3>Support</h3><button class="more-menu-card">Help</button></div></section>`,flat:['account'],unchanged:[]},
  {name:'program',markup:`<section id="workout-plan-detail-screen"><div class="plan-detail-days is-day-list"><section class="plan-detail-day" id="program-day"><header class="plan-detail-day-heading"><h3>Upper Body</h3></header><div class="plan-detail-exercise-list"><button class="plan-detail-exercise-row" id="program-row">Bench press</button><button class="plan-detail-exercise-row" id="last-program-row">Lat pulldown</button></div></section><section class="plan-detail-day"><h3>Lower Body</h3></section></div></section>`,flat:['program-row'],unchanged:[]},
  {name:'library',markup:`<section id="standalone-exercise-library" class="exercise-library-page"><header><h2>Exercise Library</h2></header><p id="library-count" data-library-count>2 exercises</p><div data-library-results><div class="exercise-library-row" id="library-row"><button class="exercise-library-guide">Bench press</button></div><div class="exercise-library-row"><button class="exercise-library-guide">Lat pulldown</button></div></div></section>`,flat:['library-row'],unchanged:[]},
  {name:'logger',markup:`<section class="workout-page section-card workout-live-page" id="logger"><section class="workout-live-landing" hidden></section><article class="session-exercise-card" id="exercise"><h3>Bench press</h3><button class="primary-btn">Complete set</button></article></section>`,flat:[],unchanged:['logger','exercise']}
];
// Match the explicit hierarchy in elevate-section-layout.css; do not weaken
// checks for individual rows and metric separators.
const bottomRules={weekly:'4px',food:'4px',summary:'4px',chart:'4px',meal:'2px',routine:'2px',weight:'2px',sets:'2px',training:'2px',account:'2px','program-row':'2px','library-row':'2px'};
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
          const expected=bottomRules[id]==='4px'?(theme==='elevate-dark'?'rgb(69, 74, 84)':'rgb(203, 210, 220)'):(theme==='elevate-dark'?'rgb(53, 56, 63)':'rgb(220, 225, 232)');
          assert.equal(await page.locator('#'+id).evaluate(el=>getComputedStyle(el).borderBottomColor),expected,`${theme} ${id} divider contrast`);
        }
        if(f.action){
          const card=page.locator('#'+f.action), s=await snapshot(f.action);
          assert.equal(s.background,'rgba(0, 0, 0, 0)',`${theme} action uses the page background`);
          assert.equal(s.radius,'14px');
          assert.equal(s.border,'2px');assert.equal(s.shadow,'none');
          const outline=await card.evaluate(el=>{const s=getComputedStyle(el);return [s.borderTopColor,s.borderTopStyle,s.paddingTop];});
          assert.deepEqual(outline,[theme==='elevate-dark'?'rgb(69, 74, 84)':'rgb(203, 210, 220)','solid','12px'],`${theme} major-divider color and preserved inset`);
          const box=await card.boundingBox(), primary=await card.locator('.primary-btn').boundingBox();
          assert(box.x>=-1&&box.x+box.width<=width+1,'Action card fits viewport');
          assert(primary.height>=44&&primary.x>=box.x&&primary.x+primary.width<=box.x+box.width+1,'Primary action is a usable touch target');
          const primaryBtn=card.locator('.primary-btn');
          await primaryBtn.evaluate(b=>b.addEventListener('click',()=>b.dataset.testClick='yes',{once:true}));
          await primaryBtn.click();
          assert.equal(await primaryBtn.getAttribute('data-test-click'),'yes','Existing workout action remains tappable');
        }
        if(f.name==='today'){
          const todayStyle=await page.locator('#today-card').evaluate(el=>{const s=getComputedStyle(el);return [s.backgroundColor,s.borderTopColor,s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth,s.borderLeftWidth,s.borderRadius,s.boxShadow];});
          for(const id of f.outlined){
            const card=page.locator('#'+id);
            const cardStyle=await card.evaluate(el=>{const s=getComputedStyle(el);return [s.backgroundColor,s.borderTopColor,s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth,s.borderLeftWidth,s.borderRadius,s.boxShadow];});
            assert.deepEqual(cardStyle,todayStyle,`${theme} ${width}px ${id} matches today's workout outline`);
            const rect=await card.boundingBox();
            assert(rect&&rect.width>0&&rect.height>=44&&rect.x>=-1&&rect.x+rect.width<=width+1,`${id} fits viewport and remains tappable`);
            await card.evaluate(el=>el.addEventListener('click',()=>el.dataset.testClick='yes',{once:true}));
            await card.click();
            assert.equal(await card.getAttribute('data-test-click'),'yes',`${id} remains interactive`);
          }
          const [weigh,workouts,checkin,recovery,volume]=await Promise.all(['habit','workouts','checkin','recovery','volume'].map(id=>page.locator('#'+id).boundingBox()));
          assert(Math.abs(weigh.y-workouts.y)<1&&weigh.x+weigh.width<workouts.x,'Weigh-in and workouts retain two distinct columns');
          assert(Math.abs(recovery.y-volume.y)<1&&recovery.x+recovery.width<volume.x,'Recovery and volume retain two distinct columns');
          assert(checkin.y>weigh.y+weigh.height&&Math.abs(checkin.width-(workouts.x+workouts.width-weigh.x))<2,'Check-ins remains a full-width card below habits');
          assert.equal(await page.locator('#checkin .dashboard-habit-cell').count(),31,'Check-in heatmap remains intact');
          assert.equal(await page.locator('#metric0').evaluate(el=>getComputedStyle(el).borderInlineEndWidth),'0px','Weekly metrics are open and unboxed');
          assert((await page.locator('#today-card').boundingBox()).y < (await page.locator('#weekly').boundingBox()).y,'Workout action remains above training summary');
        }
        if(f.name==='program'){
          assert.equal(await page.locator('#program-day').evaluate(el=>getComputedStyle(el).borderTopWidth),'4px');
          assert.equal(await page.locator('#last-program-row').evaluate(el=>getComputedStyle(el).borderBottomWidth),'0px');
        }
        if(f.name==='library'){
          assert.equal(await page.locator('#library-count').evaluate(el=>getComputedStyle(el).borderBottomWidth),'4px');
        }
        if(f.name==='more'){
          assert.equal(await page.locator('#group').evaluate(el=>getComputedStyle(el).borderBottomWidth),'4px');
          assert.equal(await page.locator('#last-setting').evaluate(el=>getComputedStyle(el).borderBottomWidth),'0px');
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
  console.log('Selective-card Elevate: both themes, three iPhone widths, action/habit/muscle outlines, major/row rules, protected surfaces and tap targets passed ('+engine+')');
}finally{await browser.close();}
