import {createRequire} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const {firefox,webkit}=createRequire(import.meta.url)('playwright');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const styles=[...read('index.html').matchAll(/href="(css\/[^"?]+\.css)(?:\?[^"]*)?"/g)]
    .map(m=>m[1]).filter(p=>existsSync(new URL('../'+p,import.meta.url))).map(read).join('\n');
const libraryStyles=read('js/workouts/exercise-library-page.js').match(/const styles\s*=\s*`([\s\S]*?)`;/)?.[1]||'';
const fixtures=[
 {cls:'dashboard-command-center',body:`
    <header class="dashboard-command-header"><span id="date" class="dashboard-command-date">THURSDAY, DECEMBER 31</span><h2 id="page-title">Good morning, John</h2><p id="body">Training, recovery, and progress at a glance.</p></header>
    <section class="dashboard-command-weekly"><div class="dashboard-command-weekly-head"><div><h2 id="section-title">Training Summary</h2></div></div><div class="dashboard-weekly-grid"><div class="dashboard-weekly-metric"><span>Working Sets</span><strong>71 <small>/ 85</small></strong></div></div></section>`,sizes:{date:12,'page-title':25,body:15,'section-title':19},weights:{date:500,'page-title':600,body:400,'section-title':600}},
 {body:`<section id="workout-plan-detail-screen"><header class="plan-detail-header"><h2 id="program-title">Training program</h2></header><div class="is-day-list"><div class="plan-detail-day-heading"><h3 id="day-title">Shoulders and Arms</h3></div><div class="plan-detail-exercise-row"><div class="plan-detail-exercise-copy"><strong class="plan-detail-exercise-name" id="exercise">Overhead Cable Extension</strong><span class="plan-detail-exercise-target" id="target">3 sets × 10–15 reps</span></div></div></div></section>`,
  sizes:{'program-title':25,'day-title':19,exercise:17,target:13},weights:{exercise:600,target:400}},
 {body:`<section id="standalone-exercise-library" class="exercise-library-page"><header><h2 id="library-title">Exercise Library</h2><p>Browse exercises.</p></header><div class="exercise-library-row"><button class="exercise-library-guide"><span><strong id="library-name">Cable Lateral Raise</strong><small id="library-meta">Shoulders</small></span></button></div></section>`,sizes:{'library-title':25,'library-name':17,'library-meta':13},weights:{'library-name':600,'library-meta':400}},
 {body:`<section id="workout-session-logger" class="workout-session-logger"><article class="session-exercise-card"><div class="logger-exercise-title"><h4 id="logger-name">Lat Pulldown</h4></div><p class="session-target" id="logger-target">3 sets × 10 reps</p><div class="session-set-header" id="logger-label">SET</div><div class="session-set-row"><input id="weight" type="text" value="25"></div></article></section>`,sizes:{'logger-name':17,'logger-target':13,'logger-label':11,weight:16},weights:{'logger-name':600,'logger-label':500,weight:500}},
 {body:`<section class="food-log-page"><header class="food-log-heading"><h2 id="nutrition-title">Nutrition</h2></header><details class="food-meal"><summary><span class="food-meal-title"><strong id="meal">Breakfast</strong><small id="meal-meta">2 items</small></span></summary></details></section>`,sizes:{'nutrition-title':25,meal:17,'meal-meta':13},weights:{meal:600,'meal-meta':400}},
 {body:`<section class="more-menu-grid"><div class="more-menu-group"><h3 id="group">Account & app</h3><button class="more-menu-card"><span class="more-menu-icon">A</span><span><strong id="setting">Account & Cloud</strong></span></button></div></section>`,sizes:{group:19,setting:17},weights:{group:600,setting:600}}
];
const browser=await (process.env.TYPOGRAPHY_ENGINE==='webkit'?webkit:firefox).launch({headless:true});
try{
    const page=await browser.newPage();
    for(const theme of ['elevate-light','elevate-dark']){
        for(const width of [320,390,430]){
            await page.setViewportSize({width,height:844});
            for(const fixture of fixtures){
                await page.setContent(`<!doctype html><html class="levelup-native-ios" data-theme="${theme}"><head><style>${styles}</style><style>${libraryStyles}</style></head><body><main id="content" class="${fixture.cls||''}">${fixture.body}</main></body></html>`);
                for(const [id,size] of Object.entries(fixture.sizes)){
                    const computed=await page.locator('#'+id).evaluate(el=>{const s=getComputedStyle(el);return {size:parseFloat(s.fontSize),weight:parseInt(s.fontWeight),family:s.fontFamily};});
                    assert.equal(computed.size,size,`${theme} ${width}px #${id} font size`);
                    if(fixture.weights[id])assert.equal(computed.weight,fixture.weights[id],`${theme} ${width}px #${id} weight`);
                    assert.match(computed.family,/-apple-system|system-ui/i,`${theme} #${id} system type`);
                }
            }
        }
    }
    console.log('Elevate type roles verified in both themes at 320, 390 and 430px');
}finally{await browser.close()}
