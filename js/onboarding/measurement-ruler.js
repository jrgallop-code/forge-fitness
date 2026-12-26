// Local-only onboarding ruler: no storage or nutrition calculations in the control.
const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function rulerValue(raw,min,max,initial){
 const n=String(raw??"").trim()===""?NaN:Number(raw);
 return Math.min(max,Math.max(min,Number.isFinite(n)?n:initial));
}
export function measurementRuler({id,label,unit,min,max,initial,step=1,precision=1,value=""}){
 const initialValue=rulerValue(value,min,max,initial),isWeight=/weight/i.test(id);
 return `<div class="ob-measurement" data-ob-ruler data-min="${min}" data-max="${max}" data-initial="${initialValue}" data-step="${step}" data-precision="${precision}" data-unit="${safe(unit)}"><label class="ob-measurement-value" for="ob-measure-${id}"><span class="ob-measurement-label">${safe(label)}</span><span class="ob-measurement-number"><input id="ob-measure-${id}" data-unit-input-ignore data-answer="${id}" type="number" inputmode="${precision?"decimal":"numeric"}" min="${min}" ${isWeight?"":'max="'+max+'"'} step="${precision?".1":"1"}" value="${safe(value)}" placeholder="${initialValue}" aria-label="${safe(label)}, ${safe(unit)}"><span>${safe(unit)}</span></span></label><div class="ob-ruler-controls"><button type="button" data-ob-ruler-adjust="-1" aria-label="Decrease ${safe(label)}">−</button><div class="ob-ruler-track" role="slider" tabindex="0" aria-label="${safe(label)} ruler" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${initialValue}"><div class="ob-ruler-ticks" aria-hidden="true"></div><span class="ob-ruler-marker" aria-hidden="true"></span></div><button type="button" data-ob-ruler-adjust="1" aria-label="Increase ${safe(label)}">+</button></div><p class="ob-ruler-hint">Swipe the ruler or tap the number to type.</p></div>`;
}
export function bindMeasurementRulers(host){
 for(const root of host?.querySelectorAll("[data-ob-ruler]")||[]){
  const field=root.querySelector("input"),track=root.querySelector(".ob-ruler-track"),ticks=root.querySelector(".ob-ruler-ticks");
  const {min,max,initial,step,precision,unit}=root.dataset,lo=Number(min),hi=Number(max),start=Number(initial),increment=Number(step),digits=Number(precision);
  let drag=null;
  const current=()=>rulerValue(field.value,lo,hi,start);
  function paint(){
   const v=current(),center=Math.round(v/increment)*increment;
   track.setAttribute("aria-valuenow",String(v));
   track.setAttribute("aria-valuetext",field.value===""?"Not selected; "+v+" "+unit:v+" "+unit);
   const nodes=[];
   for(let i=-10;i<=10;i++){
    const n=Number((center+i*increment).toFixed(digits)),major=(Math.round(n/increment)%5===0)||hi-lo<=12;
    nodes.push('<span class="ob-ruler-tick '+(major?'major':'')+(n<lo||n>hi?' outside':'')+'" style="--tick:'+i+'"><i></i>'+(major?'<b>'+n+'</b>':'')+'</span>');
   }
   ticks.innerHTML=nodes.join("");
   ticks.style.setProperty("--fraction",String((v-center)/increment));
   root.classList.toggle("ob-ruler-unset",field.value==="");
  }
  function choose(value,commit=true){const next=String(Number(rulerValue(value,lo,hi,start).toFixed(digits)));if(field.value!==next){field.value=next;paint();if(commit)field.dispatchEvent(new Event("input",{bubbles:true}));}else paint();}
  field.addEventListener("input",paint);
  root.querySelectorAll("[data-ob-ruler-adjust]").forEach(b=>b.addEventListener("click",()=>choose(current()+Number(b.dataset.obRulerAdjust)*increment)));
  track.addEventListener("keydown",e=>{const delta={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1,PageDown:-5,PageUp:5}[e.key];if(delta!==undefined){e.preventDefault();choose(current()+delta*increment);}else if(e.key==="Home"||e.key==="End"||e.key==="Enter"||e.key===" "){e.preventDefault();choose(e.key==="Home"?lo:e.key==="End"?hi:current());}});
  track.addEventListener("pointerdown",e=>{if(!e.isPrimary||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,value:current(),prior:field.value,moved:false};track.setPointerCapture?.(e.pointerId);});
  track.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.abs(dx)<6)return;if(!drag.moved&&Math.abs(dy)>Math.abs(dx))return;drag.moved=true;choose(drag.value-Math.round(dx/23)*increment,false);});
  track.addEventListener("pointerup",e=>{if(!drag||drag.id!==e.pointerId)return;if(!drag.moved){const bounds=track.getBoundingClientRect();choose(drag.value+Math.round((e.clientX-bounds.left-bounds.width/2)/23)*increment,false);}const changed=field.value!==drag.prior;drag=null;if(changed)field.dispatchEvent(new Event("input",{bubbles:true}));});
  track.addEventListener("pointercancel",()=>{if(drag){field.value=drag.prior;drag=null;paint();}});
  paint();
 }
}
