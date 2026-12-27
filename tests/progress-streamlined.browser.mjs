import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { chromium, firefox } from "playwright";
const read=p=>readFileSync(p,"utf8");
const strip=s=>s.replace(/^import .*;\s*$/gm,"").replace(/^export /gm,"");
const render=vm.runInNewContext(strip(read("js/progress/progress-ui.js"))+"\nrenderProgress",{renderCalorieStats:()=>"",renderPhotoJournal:()=>""});
const css=read("css/progress-streamlined.css");
const layout=strip(read("js/progress/training-progress-collapse.js"));
const nav=strip(read("js/progress/lifting-tabs-carousel.js"));
const chart=strip(read("js/progress/exercise-chart-viewport.js"));
const weight=read("js/progress/weight-tracker.js");
const selectCode=weight.slice(weight.indexOf("export function selectProgressTab("),weight.indexOf("\nfunction initializeProgressTabs()")).replace("export function","function");
const browser=process.env.PROGRESS_CHROMIUM_PATH ? await chromium.launch({headless:true,executablePath:process.env.PROGRESS_CHROMIUM_PATH,args:["--no-sandbox"]}) : await firefox.launch({headless:true});
try {
 for (const theme of ["elevate-dark","elevate-light"]) for(const width of [320,390,430]){
  const page=await browser.newPage({viewport:{width,height:844}});
  await page.setContent(`<html data-theme="${theme}"><style>*{box-sizing:border-box}body{margin:0;font:14px system-ui;--text:#555;--heading:#333;--muted:#666;--line:#ccc;--surface-raised:#eee;--accent:#3788fa;--card:#fff}#content{padding:10px}.progress-tabs{display:flex}.progress-page [hidden]{display:none!important}.analytics-card{padding:12px}.training-progress-view{min-width:0}h2{margin:0}${css}</style><div id="content">${render()}</div></html>`);
  await page.addScriptTag({content:`${selectCode}\nfunction updateWeightDisplay(){}function initializeStepsProgress(){}\n${nav}\n${layout}\n${chart}\nconst ids={weight:"weight-tab",lifting:"lifting-tab",nutrition:"nutrition-progress-tab",cardio:"cardio-progress-tab",steps:"steps-progress-tab",photo:"photo-log-tab"};for(const [key,id] of Object.entries(ids))document.getElementById(id).onclick=()=>selectProgressTab(key);document.querySelectorAll(".training-progress-tab").forEach(b=>b.onclick=()=>{document.querySelectorAll(".training-progress-tab").forEach(t=>t.classList.toggle("active",t===b));document.querySelectorAll(".training-progress-view").forEach(p=>p.hidden=p.dataset.view!==b.dataset.view)});const canvas=document.querySelector("#exercise-strength-chart");const host=document.createElement("div");host.id="exercise-strength-chart-v2";canvas.replaceWith(host);window.testChart=()=>mountExerciseChart(host,{records:[{date:"2026-12-01",value:50},{date:"2026-12-25",value:70}],valueFor:r=>r.value,formatValue:v=>v+" lb",detailFor:r=>r.value+" lb",label:"Estimated 1RM",key:"test"});\n`});
  const category=page.locator("[data-progress-category]");
  assert.equal(await category.inputValue(),"lifting");
  assert.equal(await page.locator(".training-progress-disclosure").isVisible(),true);
  await category.selectOption("weight"); assert.equal(await page.locator("#weight-progress").isVisible(),true);
  await category.selectOption("lifting"); await page.locator('.training-progress-tab[data-view="exercises"]').click();
  assert.equal(await page.locator(".training-progress-disclosure").isVisible(),false);
  const tabs=await page.locator(".training-progress-tab").evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width));
  assert.ok(Math.max(...tabs)-Math.min(...tabs)<2,"equal training tabs");
  await page.evaluate(()=>{document.querySelector(".exercise-metric-controls").classList.add("ep-metric-strip");testChart()});
  assert.equal(await page.locator("[data-exercise-metric-select]").isVisible(),true);
  assert.equal(await page.locator("[data-exercise-metric]").first().isVisible(),false);
  await page.locator("[data-exercise-metric-select]").selectOption("strength");
  await page.locator("[data-days='0']").click();
  await page.waitForFunction(()=>document.querySelector("[data-days='0']").getAttribute("aria-pressed")==="true");
  await page.locator(".ep-zoom-disclosure summary").click();
  await page.locator('[data-ep-zoom="in"]').click();
  await page.waitForFunction(()=>document.querySelector("[data-days='0']").getAttribute("aria-pressed")==="false");
  await page.locator("[data-ep-reset]").click();
  await page.waitForFunction(()=>document.querySelector("[data-days='0']").getAttribute("aria-pressed")==="true");
  const bounds=await page.locator(".progress-page").evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));
  assert.ok(bounds.scroll<=bounds.width+2,JSON.stringify({theme,width,bounds}));
  await page.locator('.training-progress-tab[data-view="overview"]').click();
  assert.equal(await page.locator(".training-progress-disclosure").isVisible(),true);
  console.log("PASS",theme,width);
  await page.close();
 }
}finally{await browser.close();}
