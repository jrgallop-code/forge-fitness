// Opt-in, bounded, local-only Progress performance diagnostics.
let recording = false, frame = 0, lastFrame = 0, started = 0, lastScroll = -Infinity;
let frames = 0, slowFrames = 0, estimatedMissed60Hz = 0, worstFrame = 0, scrollFrames = 0, scrollSlowFrames = 0;
let buckets = new Map(), events = [], observer;
let domObserver, domStats, memoryStart, memoryEnd;
let mutationTargets = new Map();
function memoryReading(){const m=performance.memory;return m&&Number.isFinite(m.usedJSHeapSize)?{usedJSHeapBytes:m.usedJSHeapSize,heapLimitBytes:m.jsHeapSizeLimit}:null;}
function observeDOM(){
 const root=document.getElementById('content');if(!root||typeof MutationObserver!=='function')return;
 domObserver=new MutationObserver(records=>{if(!recording||!progress())return;const scrolling=performance.now()-lastScroll<180;domStats.batches++;domStats.records+=records.length;if(scrolling)domStats.recordsWhileScrolling+=records.length;for(const record of records){domStats.added+=record.addedNodes.length;domStats.removed+=record.removedNodes.length;if(record.type==='attributes'){domStats.attributes++;const el=record.target;const region=el.closest?.('[id], [data-recovery-muscle], .volume-cell, .recovery-map-shell');const key=[el.localName,record.attributeName,region?.id||region?.localName||'unknown',el.classList?.contains('volume-cell')?'volume-cell':el.classList?.contains('recovery-user-muscle')?'recovery-user-muscle':''].join('|');if(mutationTargets.has(key)||mutationTargets.size<120)mutationTargets.set(key,(mutationTargets.get(key)||0)+1);}if(record.type==='childList'){const el=record.target;const region=el.closest?.('[id]');const cls=typeof el.className==='string'?el.className.trim().split(/\s+/).slice(0,2).join('.') : '';const key=[el.localName||'node','children',region?.id||'unknown',cls].join('|');if(mutationTargets.has(key)||mutationTargets.size<120)mutationTargets.set(key,(mutationTargets.get(key)||0)+1);}if(record.type==='characterData')domStats.text++;}});
 domObserver.observe(root,{subtree:true,childList:true,attributes:true,characterData:true,attributeFilter:['class','style','hidden']});
}
const progress = () => !!document.querySelector("#content .progress-page");
const round = n => Math.round(n * 10) / 10;
export function perfStart() { return recording && progress() ? performance.now() : null; }
export function perfEnd(name, start) {
 if (start === null || !recording) return;
 const duration = performance.now() - start;
 const item = buckets.get(name) || { calls:0,totalMs:0,maxMs:0,over16ms:0,whileScrolling:0 };
 item.calls++; item.totalMs += duration; item.maxMs = Math.max(item.maxMs,duration);
 if(duration>16.7)item.over16ms++;
 if(performance.now()-lastScroll<180)item.whileScrolling++;
 buckets.set(name,item);
 if(duration>50) { events.push({name,ms:round(duration),atMs:round(performance.now()-started)}); if(events.length>80)events.shift(); }
}
export function measureProgress(name, fn) {
 const start=perfStart();
 try { return fn(); } finally { perfEnd(name,start); }
}
function onScroll(){ if(progress())lastScroll=performance.now(); }
function tick(now){
 if(!recording)return;
 if(progress() && !document.hidden){
  if(lastFrame){
   const delta=now-lastFrame;frames++;worstFrame=Math.max(worstFrame,delta);
   if(delta>25)slowFrames++;
   estimatedMissed60Hz+=Math.max(0,Math.round(delta/16.667)-1);
   if(now-lastScroll<180){scrollFrames++;if(delta>25)scrollSlowFrames++;}
  }
  lastFrame=now;
 }else lastFrame=0;
 frame=requestAnimationFrame(tick);
}
function report(){
 return {version:4,topMutationTargets:[...mutationTargets].sort((a,b)=>b[1]-a[1]).slice(0,20).map(([target,count])=>({target,count})),platform:window.Capacitor?.getPlatform?.()||'web',dom:domStats?{...domStats}:null,jsHeap:{start:memoryStart??null,end:memoryEnd??memoryReading(),note:'Unavailable on most iOS WebViews; not a measurement of native GPU memory.'},durationMs:round(performance.now()-started),frames,slowFramesOver25ms:slowFrames,estimatedMissed60Hz,worstFrameMs:round(worstFrame),scrollFrames,scrollSlowFrames,components:[...buckets].map(([name,v])=>({name,...v,totalMs:round(v.totalMs),maxMs:round(v.maxMs)})).sort((a,b)=>b.totalMs-a.totalMs),slowEvents:events.slice(),navigation:(window.__levelUpNavigationTimings||[]).filter(x=>String(x.page).startsWith("progress")&&x.at>=Date.now()-(performance.now()-started)).map(({page,duration})=>({page,duration})),longTaskSupported:!!observer};
}
function start(){
 if(recording)return;
 buckets=new Map();events=[];frames=slowFrames=estimatedMissed60Hz=worstFrame=scrollFrames=scrollSlowFrames=0;lastFrame=0;lastScroll=-Infinity;started=performance.now();recording=true;
 mutationTargets=new Map();domStats={batches:0,records:0,recordsWhileScrolling:0,added:0,removed:0,attributes:0,text:0};memoryStart=memoryReading();memoryEnd=null;observeDOM();
 clearTimeout(autoStop);autoStop=setTimeout(()=>{if(recording)lastReport=stop();},120000);
 window.addEventListener("scroll",onScroll,{capture:true,passive:true});
 frame=requestAnimationFrame(tick);
 try { if(globalThis.PerformanceObserver?.supportedEntryTypes?.includes("longtask")){observer=new PerformanceObserver(list=>{if(!progress())return;for(const entry of list.getEntries()){events.push({name:"browser long task",ms:round(entry.duration),atMs:round(entry.startTime-started)});if(events.length>80)events.shift();}});observer.observe({entryTypes:["longtask"]});} }catch{observer=null;}
}
function stop(){memoryEnd=memoryReading();domObserver?.disconnect();domObserver=null;const result=report();recording=false;clearTimeout(autoStop);cancelAnimationFrame(frame);window.removeEventListener("scroll",onScroll,true);observer?.disconnect();observer=null;return result;}
let lastReport=null;
let autoStop=0;
function openPanel(){
 if(document.getElementById("levelup-progress-diagnostic"))return;
 const panel=document.createElement("dialog");panel.id="levelup-progress-diagnostic";
 panel.style.cssText="max-width:90vw;width:360px;padding:16px;border:1px solid var(--line,#777);border-radius:16px;background:var(--card,#222);color:var(--text,#fff)";
 panel.innerHTML='<h3>Progress diagnostics</h3><p>Record navigation and scrolling. Measures frame gaps, chart timings and DOM mutation counts. No workout data is collected or uploaded.</p><button type="button" data-start>Start recording</button> <button type="button" data-stop>Stop &amp; review</button><p data-status></p><textarea readonly rows="9" style="width:100%;box-sizing:border-box" aria-label="Performance report"></textarea><button type="button" data-copy>Copy report</button> <button type="button" data-close>Close</button>';
 document.body.append(panel);
 const output=panel.querySelector("textarea"),status=panel.querySelector("[data-status]");
 if(lastReport)output.value=JSON.stringify(lastReport,null,2);
 status.textContent=recording?"Recording is active. Close this panel and reproduce the lag.":"Not recording.";
 panel.querySelector("[data-start]").onclick=()=>{start();panel.close();};
 panel.querySelector("[data-stop]").onclick=()=>{if(recording)lastReport=stop();if(lastReport)output.value=JSON.stringify(lastReport,null,2);status.textContent="Recording stopped.";};
 panel.querySelector("[data-copy]").onclick=async()=>{try{await navigator.clipboard.writeText(output.value);status.textContent="Copied."; }catch{output.focus();output.select();status.textContent="Select and copy the report manually."; }};
 panel.querySelector("[data-close]").onclick=()=>panel.close();
 panel.addEventListener("close",()=>panel.remove(),{once:true});panel.showModal();
}
// Long press the Progress bottom navigation button for 700 ms; suppress
// only the resulting click, never normal taps.
let hold=0, target=null, x=0,y=0,suppressUntil=0;
function cancel(){clearTimeout(hold);hold=0;target=null;}
if(typeof document!=="undefined" && typeof window!=="undefined"){
 document.addEventListener("pointerdown",e=>{const el=e.target.closest?.('[data-page="progress"]');if(!el)return;cancel();target=el;x=e.clientX;y=e.clientY;hold=setTimeout(()=>{if(target){suppressUntil=performance.now()+1000;openPanel();}cancel();},700);},{passive:true});
 document.addEventListener("pointermove",e=>{if(target&&Math.hypot(e.clientX-x,e.clientY-y)>10)cancel();},{passive:true});
 for(const name of ["pointerup","pointercancel"])document.addEventListener(name,cancel,{passive:true});
 document.addEventListener("click",e=>{if(performance.now()<suppressUntil&&e.target.closest?.('[data-page="progress"]')){e.preventDefault();e.stopImmediatePropagation();}},true);
 window.__levelUpProgressDiagnostics={start,stop,report,open:openPanel};
}
