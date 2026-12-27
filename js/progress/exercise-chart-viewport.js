// Exercise chart viewport: real calendar dates, adaptive ticks, no history recalculation during gestures.
const DAY=86400000;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dateOf=v=>Date.parse(String(v).slice(0,10)+"T12:00:00Z");
const ranges=[["1 Month",30],["3 Months",90],["6 Months",180],["1 Year",365],["All time",0]];
const colors=["#3788fa","#18bcb6","#f0aa45","#a78bfa","#ef758c","#5bbf76"];
export function normalizedSeries(points){const baselines=new Map();return points.filter(p=>p.value>0).map(p=>{if(!baselines.has(p.group))baselines.set(p.group,p.value);return {...p,rawValue:p.value,value:(p.value/baselines.get(p.group)-1)*100};});}
export function exerciseAxis(values){
 let lo=Infinity,hi=-Infinity;
 for(const value of values){if(Number.isFinite(value)){lo=Math.min(lo,value);hi=Math.max(hi,value);}}
 if(!Number.isFinite(lo))return {min:0,max:1,ticks:[0,.25,.5,.75,1]};
 const pad=Math.max((hi-lo)*.10,Math.abs(hi)*.025,.5);
 const a=lo<0?lo-pad:Math.max(0,lo-pad),b=hi+pad;
 const raw=(b-a)/4,power=10**Math.floor(Math.log10(raw));
 const step=([1,2,2.5,5,10].find(v=>v>=raw/power)||10)*power;
 const min=Math.floor(a/step)*step,max=Math.max(min+step,Math.ceil(b/step)*step);
 const ticks=Array.from({length:Math.round((max-min)/step)+1},(_,i)=>min+i*step);
 return {min,max,ticks};
}
function sample(points,width){
 if(points.length<=width/2)return points;
 const buckets=new Map();
 points.forEach((p,i)=>{const k=Math.floor(p.x/3),b=buckets.get(k)||{first:i,last:i,min:i,max:i};b.last=i;if(p.value<points[b.min].value)b.min=i;if(p.value>points[b.max].value)b.max=i;buckets.set(k,b);});
 return [...new Set([...buckets.values()].flatMap(b=>[b.first,b.min,b.max,b.last]))].sort((a,b)=>a-b).map(i=>points[i]);
}
function styles(){
 if(document.getElementById("exercise-viewport-style"))return;
 const s=document.createElement("style");s.id="exercise-viewport-style";s.textContent=`
 .exercise-chart-viewport{min-width:0;width:100%;padding:4px 0}
 .exercise-chart-viewport canvas{display:block;width:100%;height:248px;touch-action:pan-y;border:0;max-width:100%}
 .exercise-chart-viewport .ep-ranges{display:flex;align-items:center;gap:8px;margin:6px 0 10px}.ep-ranges select{min-height:36px;max-width:100%;font:600 13px system-ui;color:var(--text);background:var(--surface-raised,var(--card));border:1px solid var(--line);border-radius:9px;padding:6px 10px}.ep-chart-legend{display:flex;flex-wrap:wrap;gap:8px 14px;font-size:12px;color:var(--text);margin:8px 0}.ep-chart-legend i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px}.ep-chart-legend:empty{display:none}
 .ep-ranges button{flex:1;min-width:0;min-height:38px;padding:4px;border:0;border-radius:9px;background:transparent;color:var(--text);font:600 12px system-ui}
 .ep-ranges button[aria-pressed=true]{background:var(--accent);color:var(--accent-contrast,#fff)}
 .ep-chart-top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px}
 .ep-chart-top strong{font-size:23px;font-variant-numeric:tabular-nums;color:var(--heading)}
 .ep-chart-top small{display:block;color:var(--muted);font-size:11px}
 .ep-zoom-disclosure{position:relative;align-self:flex-start;margin-top:2px}
 .ep-zoom-disclosure summary{list-style:none;display:flex;align-items:center;justify-content:center;min-height:36px;padding:0 11px;border:1px solid var(--line);border-radius:9px;color:var(--muted);font-size:12px;font-weight:650;cursor:pointer}
 .ep-zoom-disclosure summary::-webkit-details-marker{display:none}
 .ep-zoom-actions{display:flex;justify-content:flex-end;gap:4px;margin-top:4px}
 .ep-zoom-disclosure[open] summary{color:var(--accent)}
 .ep-chart-top button{border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--text);min-width:36px;min-height:36px;font-size:18px}
 .ep-chart-hint{font-size:11px;color:var(--muted);text-align:center;margin:8px 0 0}
 .ep-chart-selection{min-height:20px;color:var(--text-secondary);font-size:12px;font-variant-numeric:tabular-nums}
 .exercise-metric-controls.ep-compact-metric{display:flex!important;align-items:center;gap:8px;margin:8px 0}
 .ep-compact-metric select{width:100%;min-height:42px;background:var(--surface-raised,var(--surface));color:var(--text);border:1px solid var(--line);border-radius:10px;font-size:15px;padding:8px}
 .ep-compact-metric button[hidden]{display:none!important}
 .ep-records{border-top:1px solid var(--line);margin-top:14px;padding-top:12px}
 .ep-records h4{margin:0 0 8px;font-size:16px}
 .ep-records div{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid var(--line);font-size:13px}
 .ep-records span{color:var(--muted)}
 .ep-detail-tabs{display:flex;border-bottom:1px solid var(--line);margin:8px 0 14px}.ep-detail-tabs button{flex:1;background:transparent;color:var(--muted);border:0;border-bottom:2px solid transparent;min-height:44px;font-weight:650}.ep-detail-tabs button[aria-selected=true]{color:var(--accent);border-bottom-color:var(--accent)}
 .exercise-metric-controls.ep-metric-strip{display:flex;gap:3px;padding:4px;border-radius:12px;background:var(--surface-raised,var(--card));margin:12px 0}.ep-metric-strip button{flex:1;min-width:0;min-height:38px;font-size:12px;padding:4px;border:0;background:transparent;border-radius:9px;color:var(--text)}.ep-metric-strip button[aria-pressed=true]{background:var(--accent);color:var(--accent-contrast,#fff)}.ep-metric-strip button[hidden]{display:none!important}
 #lifting-progress:has(.training-progress-view[data-view="exercises"]:not([hidden])) .training-analytics-range-control{display:none!important}
 .training-progress-view[data-view="exercises"] .analytics-card[hidden]{display:none!important}
 html:is([data-theme="elevate-light"],[data-theme="elevate-dark"]) .analytics-card:has(.ep-hevy-compact){background:transparent!important;border:0!important;box-shadow:none!important;padding:12px 16px!important}
 html:is([data-theme="elevate-light"],[data-theme="elevate-dark"]) #exercise-strength-chart-v2:has(.ep-hevy-compact){background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;margin:0!important;min-height:0!important;height:auto!important}
 html:is([data-theme="elevate-light"],[data-theme="elevate-dark"]) #exercise-strength-chart-v2:has(.ep-hevy-compact)::after{display:none!important}
 .ep-hevy-compact canvas{height:190px!important;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important}
 .ep-hevy-compact .ep-ranges{gap:4px;margin:0 0 12px;overflow-x:auto;scrollbar-width:none}
 .ep-hevy-compact .ep-ranges button{flex:1 0 auto;min-height:32px;border-radius:16px;padding:5px 10px}
 .ep-hevy-compact .ep-chart-top{min-height:42px}
 .ep-hevy-compact .ep-chart-top strong{font-size:28px}
 .ep-hevy-compact .ep-chart-top button{border:0;background:transparent}
 .ep-hevy-compact .ep-chart-selection:empty{min-height:0}
 .ep-hevy-compact .ep-chart-hint{font-size:10px;margin:3px 0}
 .ep-hevy-compact .ep-metric-strip{overflow-x:auto;scrollbar-width:none;gap:6px;background:transparent;padding:0;margin:8px 0}
 .ep-hevy-compact .ep-metric-strip button{flex:0 0 auto;white-space:nowrap;min-height:32px;padding:5px 12px;border-radius:16px;background:var(--surface-raised,var(--card))}
 .ep-hevy-compact .ep-metric-strip button[aria-pressed=true]{background:var(--accent);color:var(--accent-contrast,#fff)}
 .ep-hevy-compact .ep-records{margin-top:10px;padding-top:8px}
 .ep-hevy-compact .ep-records div{padding:7px 0}
 `;document.head.append(s);
}
export function mountExerciseChart(host,{records,valueFor,formatValue,detailFor,headlineFor=null,label,key,personalRecords=[],groupFor=null,groupNames={},normalize=false,recordsTitle="Personal Records"}){
 styles();
 const data=records.map(r=>({record:r,time:dateOf(r.date),value:Number(valueFor(r)),group:groupFor?String(groupFor(r)):"single"})).filter(p=>Number.isFinite(p.time)&&Number.isFinite(p.value)).sort((a,b)=>a.time-b.time);
 const theme=document.documentElement.dataset.theme;
 const compact=["elevate-light","elevate-dark"].includes(theme);
 const detail=!!host.closest(".ep-detail-ready");
 key=key+"|"+theme+"|"+detail;
 const old=host.__exerciseViewport;
 if(old?.key===key&&old.root.isConnected){old.update(data,personalRecords);return;}
 const priorRange=old?.getRange?.()??90;
 old?.dispose();
 host.innerHTML='<div class="exercise-chart-viewport"><div class="ep-chart-toolbar"></div><div class="ep-chart-top"><div><small data-ep-label></small><strong data-ep-value>—</strong><small data-ep-change></small></div><details class="ep-zoom-disclosure"><summary aria-label="Chart zoom controls">Zoom</summary><div class="ep-zoom-actions"><button type="button" data-ep-zoom="out" aria-label="Zoom out">−</button><button type="button" data-ep-zoom="in" aria-label="Zoom in">+</button><button type="button" data-ep-reset aria-label="Reset chart zoom">Reset</button></div></details></div><div class="ep-ranges" aria-label="Exercise chart timeframe"></div><div class="ep-chart-selection" aria-live="polite"></div><canvas role="img"></canvas><div class="ep-chart-legend"></div><p class="ep-chart-hint">Pinch to zoom · drag to explore · tap for details</p><div class="ep-detail-context-row" hidden><span data-ep-context-summary></span><button type="button" aria-haspopup="dialog">Options ›</button></div><section class="ep-records"></section></div>';
 const root=host.firstElementChild,canvas=root.querySelector("canvas"),ctx=canvas.getContext("2d"),rangeBar=root.querySelector(".ep-ranges"),selection=root.querySelector(".ep-chart-selection");
 if(!ctx)return;
 canvas.setAttribute("aria-label",label+" over time");
 root.querySelector("[data-ep-label]").textContent=label;
 root.classList.toggle("ep-hevy-compact",compact);
 if(detail){root.classList.add("ep-dedicated-chart");root.querySelector(".ep-chart-toolbar").append(rangeBar);root.querySelector(".ep-detail-context-row").hidden=false;}
 if(compact&&!detail){
  rangeBar.setAttribute("role","group");
  rangeBar.innerHTML=ranges.map(([name,days],i)=>'<button type="button" data-days="'+days+'" aria-label="'+name+'" aria-pressed="false">'+["1M","3M","6M","1Y","All"][i]+'</button>').join("");
  // The value comes first, then timeframe, then the plot.
 }else rangeBar.innerHTML='<select data-exercise-range-select aria-label="Chart timeframe">'+ranges.map(([name,days])=>'<option value="'+days+'">'+name+'</option>').join("")+'<option value="custom" disabled>Custom range</option></select>';
 const rangeSelect=rangeBar.querySelector("select"),legend=root.querySelector(".ep-chart-legend");
 const groupIds=[...new Set(data.map(p=>p.group))];
 const groupColor=g=>groupIds.length>1?colors[Math.max(0,groupIds.indexOf(g))%colors.length]:null;
 for(const g of groupIds){if(groupIds.length<2)break;const item=document.createElement("span"),dot=document.createElement("i");dot.style.background=groupColor(g);item.append(dot,document.createTextNode(groupNames[g]||g));legend.append(item);}
 rangeSelect?.addEventListener("change",()=>reset(Number(rangeSelect.value)));
 let points=data,pr=personalRecords,range=90,lastPreset=priorRange,start=0,end=0,domainStart=0,domainEnd=0,picked=null,frame=0,disposed=false,coords=[],geometry=null;
 const controller=new AbortController(),signal=controller.signal;
 function reset(days){lastPreset=days;range=days;domainEnd=Math.max(Date.now(),points.at(-1)?.time||0);domainStart=Math.min(points[0]?.time||domainEnd-DAY,domainEnd-30*DAY);end=domainEnd;start=days?Math.max(domainStart,end-days*DAY):domainStart;picked=null;queue();}
 function setWindow(a,b){const full=domainEnd-domainStart,span=clamp(b-a,Math.min(3*DAY,full),full);start=clamp(a,domainStart,domainEnd-span);end=start+span;range=null;picked=null;queue();}
 function zoom(f,anchor=.5){const span=end-start,center=start+span*anchor;setWindow(center-span*f*anchor,center+span*f*(1-anchor));}
 function queue(){if(!frame&&!disposed)frame=requestAnimationFrame(()=>{frame=0;draw();});}
 const formatters=[new Intl.DateTimeFormat(undefined,{year:"numeric"}),new Intl.DateTimeFormat(undefined,{month:"short",year:"2-digit"}),new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric"})];
 const fmtDate=(t,span)=>formatters[span>730*DAY?0:span>160*DAY?1:2].format(new Date(t));
 function draw(){
  if(disposed||!root.isConnected||root.closest("[hidden]"))return;
  const w=Math.round(canvas.clientWidth);if(w<100)return;
  const h=detail?224:compact?190:248,dpr=Math.min(2,devicePixelRatio||1),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
  if(canvas.width!==pw)canvas.width=pw;if(canvas.height!==ph)canvas.height=ph;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const cs=getComputedStyle(document.documentElement),color=(k,f)=>cs.getPropertyValue(k).trim()||f,accent=color("--accent","#3788fa"),muted=color("--muted","#888"),line=color("--line","#444");
  const rawVisible=points.filter(p=>p.time>=start&&p.time<=end),visible=normalize?normalizedSeries(rawVisible):rawVisible,left=compact?40:48,right=w-12,top=14,bottom=h-30,span=Math.max(DAY,end-start);
  const scale=exerciseAxis(visible.map(p=>p.value)),x=t=>left+(t-start)/span*(right-left),y=v=>top+(scale.max-v)/(scale.max-scale.min)*(bottom-top);
  geometry={left,right,top,bottom,w};ctx.font="11px system-ui";ctx.lineWidth=1;ctx.textAlign="right";ctx.textBaseline="middle";ctx.fillStyle=muted;ctx.strokeStyle=line;
  if(compact)ctx.globalAlpha=.65;
  for(const tick of scale.ticks){const yy=y(tick);ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();ctx.fillText(Math.abs(tick)>=1000?(tick/1000).toFixed(1).replace(/\.0$/,"")+"k":Number(tick.toFixed(2)).toString()+(normalize?"%":""),left-7,yy);}
  ctx.globalAlpha=1;
  const n=Math.max(2,Math.min(5,Math.floor((right-left)/65)));
  ctx.textBaseline="alphabetic";let lastLabel="";
  for(let i=0;i<n;i++){const t=start+span*i/(n-1),text=fmtDate(t,span);if(text===lastLabel)continue;lastLabel=text;ctx.textAlign=i===0?"left":i===n-1?"right":"center";ctx.fillText(text,x(t),h-8);}
  coords=visible.map(p=>({...p,x:x(p.time),y:y(p.value)}));
  if(coords.length){
   ctx.save();ctx.beginPath();ctx.rect(left,top,right-left,bottom-top);ctx.clip();
   const groups=new Map();for(const p of coords){if(!groups.has(p.group))groups.set(p.group,[]);groups.get(p.group).push(p);}
   for(const [group,series] of groups){const drawn=sample(series,w),ink=groupColor(group)||accent;
    if(!compact&&groups.size===1&&drawn.length>1){const gradient=ctx.createLinearGradient(0,top,0,bottom);ctx.globalAlpha=.14;gradient.addColorStop(0,ink);gradient.addColorStop(1,"transparent");ctx.beginPath();ctx.moveTo(drawn[0].x,bottom);drawn.forEach(p=>ctx.lineTo(p.x,p.y));ctx.lineTo(drawn.at(-1).x,bottom);ctx.closePath();ctx.fillStyle=gradient;ctx.fill();ctx.globalAlpha=1;}
    ctx.beginPath();drawn.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle=ink;ctx.lineWidth=compact?2:2.5;ctx.lineJoin="round";ctx.lineCap="round";ctx.stroke();
    ctx.fillStyle=ink;for(const p of (series.length<=35?series:[series.at(-1)])){ctx.beginPath();ctx.arc(p.x,p.y,compact?2.5:3,0,Math.PI*2);ctx.fill();}
   }
   if(picked){const p=coords.find(p=>p.record===picked.record);if(p){ctx.strokeStyle=muted;ctx.lineWidth=1;ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(p.x,top);ctx.lineTo(p.x,bottom);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=groupColor(p.group)||accent;ctx.beginPath();ctx.arc(p.x,p.y,5,0,Math.PI*2);ctx.fill();}}
   ctx.restore();
  }else{ctx.fillStyle=muted;ctx.textAlign="center";ctx.fillText("No sessions in this timeframe",w/2,h/2);}
  const latest=visible.at(-1),first=visible[0],change=latest&&first?.value>0&&visible.length>1?(latest.value/first.value-1)*100:null;
  root.querySelector("[data-ep-value]").textContent=groupFor? (visible.length?new Set(visible.map(p=>p.group)).size+" machines":"—") : latest?(headlineFor?headlineFor(latest.record):formatValue(latest.value)):"—";
  const changeEl=root.querySelector("[data-ep-change]");changeEl.textContent=normalize?"Change from first session in view":groupFor?"Individual machine performance":change===null?"":(change>0?"+":"")+change.toFixed(1)+"% in view";changeEl.style.color=groupFor?muted:change>0?color("--success-text","#35b978"):change<0?color("--danger-text","#ef4444"):muted;
  selection.textContent=picked?fmtDate(picked.time,30*DAY)+" · "+(groupFor?(groupNames[picked.group]||picked.group)+" · ":"")+detailFor(picked.record)+(normalize?" · "+formatValue(picked.value):""):"";
  if(rangeSelect){const next=range===null?"custom":String(range);if(rangeSelect.value!==next){rangeSelect.value=next;rangeSelect.dispatchEvent(new Event("progress:selector-sync",{bubbles:true}));}}
  else rangeBar.querySelectorAll("[data-days]").forEach(b=>b.setAttribute("aria-pressed",String(range!==null&&Number(b.dataset.days)===range)));
 }
 function pick(clientX){if(!coords.length)return;const x=clientX-canvas.getBoundingClientRect().left;picked=coords.reduce((a,b)=>Math.abs(a.x-x)<=Math.abs(b.x-x)?a:b);queue();}
 let gesture=null;
 const touchStart=e=>{if(e.touches.length===2){const a=e.touches[0],b=e.touches[1];gesture={pinch:true,d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),start,end,anchor:clamp(((a.clientX+b.clientX)/2-canvas.getBoundingClientRect().left-(geometry?.left||48))/Math.max(1,(geometry?.right||300)-(geometry?.left||48)),0,1)};}else if(e.touches.length===1)gesture={x:e.touches[0].clientX,y:e.touches[0].clientY,start,end,axis:null};};
 const touchMove=e=>{if(!gesture)return;if(gesture.pinch&&e.touches.length===2){e.preventDefault();const a=e.touches[0],b=e.touches[1],factor=gesture.d/Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)),span=gesture.end-gesture.start,center=gesture.start+span*gesture.anchor;setWindow(center-span*factor*gesture.anchor,center+span*factor*(1-gesture.anchor));}else if(!gesture.pinch&&e.touches.length===1){const dx=e.touches[0].clientX-gesture.x,dy=e.touches[0].clientY-gesture.y;if(!gesture.axis&&Math.max(Math.abs(dx),Math.abs(dy))>7)gesture.axis=Math.abs(dx)>Math.abs(dy)?"x":"y";if(gesture.axis==="x"){e.preventDefault();const delta=-dx/Math.max(1,(geometry?.right||300)-(geometry?.left||48))*(gesture.end-gesture.start);setWindow(gesture.start+delta,gesture.end+delta);}}};
 canvas.addEventListener("touchstart",touchStart,{passive:true,signal});canvas.addEventListener("touchmove",touchMove,{passive:false,signal});canvas.addEventListener("touchend",e=>{if(gesture&&!gesture.pinch&&!gesture.axis&&e.changedTouches.length)pick(e.changedTouches[0].clientX);gesture=null;},{signal});canvas.addEventListener("touchcancel",()=>gesture=null,{signal});canvas.addEventListener("click",e=>pick(e.clientX),{signal});
 root.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.days!==undefined)reset(Number(b.dataset.days));if(b.dataset.epZoom)zoom(b.dataset.epZoom==="in"?.65:1.55);if(b.hasAttribute("data-ep-reset"))reset(lastPreset);},{signal});
 const resize=typeof ResizeObserver==="function"?new ResizeObserver(queue):null;resize?.observe(canvas);
 function renderRecords(){const el=root.querySelector(".ep-records");el.replaceChildren();if(!pr.length){el.hidden=true;return;}el.hidden=false;const h=document.createElement("h4");h.textContent=recordsTitle;el.append(h);for(const [name,value] of pr){const row=document.createElement("div"),a=document.createElement("span"),b=document.createElement("strong");a.textContent=name;b.textContent=value;row.append(a,b);el.append(row);}}
 host.__exerciseViewport={key,root,getRange(){return range;},dispose(){disposed=true;controller.abort();resize?.disconnect();if(frame)cancelAnimationFrame(frame);},update(next,records){const changed=JSON.stringify(next.map(p=>[p.time,p.value]))!==JSON.stringify(points.map(p=>[p.time,p.value]));points=next;pr=records;if(changed)reset(range??90);renderRecords();queue();}};
 renderRecords();reset(priorRange);draw();
}
