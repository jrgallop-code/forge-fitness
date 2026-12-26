import {firefox} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('index.html');
const css=[...html.matchAll(/href="(css\/[^"?]+\.css)(?:\?[^"]*)?"/g)].map(m=>m[1]).filter(p=>existsSync(new URL('../'+p,import.meta.url))).map(read).join('\n')+'\n'+read('css/dashboard-recovery-card.css');
const fixture=`<section class="session-exercise-swap-panel"><div class="session-smart-swap"><button class="session-smart-option"><span class="session-smart-option-reasons"><em id="reason">Same primary muscles</em></span></button></div></section>
<div class="dashboard dashboard-command-insights"><article class="metric-card dashboard-weight-trend-card"><span id="phase" class="dashboard-weight-phase-badge">Lean bulk</span></article><button class="dashboard-muscle-card is-volume"><span id="volume" class="dashboard-muscle-status">57.5 set credits</span><span id="open" class="dashboard-muscle-link">Open <b id="arrow">›</b></span></button>
<section class="performance-dashboard-card"><div id="score" class="performance-score"><strong>85</strong><span>Score</span></div><div id="top" class="performance-top">Top improvement</div><div class="performance-row"><strong>Leg press <span id="pr" class="performance-pr">Estimated 1RM PR</span></strong><span id="improved" class="performance-row-status is-improved">Improved</span></div><div class="performance-row"><span id="declined" class="performance-row-status is-declined">Declined</span></div></section></div><i id="probe"></i>`;
const browser=await firefox.launch({headless:true});
try {
  for(const theme of ['elevate-light','elevate-dark']){
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.setContent(`<!doctype html><html data-theme="${theme}" data-theme-mode="${theme.endsWith('light')?'light':'dark'}"><head><style>${css}</style></head><body>${fixture}</body></html>`);
    const checks=await page.evaluate(()=>{
      const probe=document.querySelector('#probe');
      const eq=(id,property,token)=>{
        probe.style.setProperty(property,`var(${token})`,'important');
        const actual=getComputedStyle(document.querySelector('#'+id)).getPropertyValue(property);
        const expected=getComputedStyle(probe).getPropertyValue(property);
        return {id,property,actual,expected};
      };
      return [
        ...['reason','phase','pr'].flatMap(id=>[eq(id,'color','--accent-text'),eq(id,'background-color','--accent-soft')]),
        ...['score','top'].map(id=>eq(id,'background-color','--accent-soft')),
        ...['open','arrow'].map(id=>eq(id,'color','--accent-text')),
        ...['volume','improved'].map(id=>eq(id,'color','--success-text')),
        eq('declined','color','--danger-text')
      ];
    });
    for(const c of checks)assert.equal(c.actual,c.expected,`${theme} ${c.id} ${c.property}`);
    await page.close();
  }
  console.log('Elevate Light and Dark: computed colour checks passed');
} finally {await browser.close();}
