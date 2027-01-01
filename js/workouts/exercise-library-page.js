import {mountEquipmentPicker,syncEquipmentPicker} from "./equipment-visual-picker.js?v=round-1";
import {getSelectableExercises,getCustomExercises,addCustomExercise,updateCustomExercise,deleteCustomExercise} from "./exercise-library.js?v=exercise-library-catalogue-2";
import {renderMuscleCarousel,matchesExerciseBrowser,renderCustomExerciseFields,bindCustomExerciseFields,readCustomExerciseFields} from "./exercise-browser.js?v=isolated-carousel-1";
import {exerciseThumbnail} from "./exercise-thumbnails.js";
import {exerciseKind} from "./routine-builder-model.js";
const esc=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const styles=`
#standalone-exercise-library{position:fixed!important;inset:0!important;z-index:2000;width:100%!important;max-width:100%!important;min-width:0!important;height:100dvh;box-sizing:border-box;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;align-items:stretch;padding:max(16px,env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom));background:var(--bg,var(--body-background,var(--surface)));color:var(--text);font-size:16px};gap:14px}
/* Scope navigation suppression to the mounted library (including its form guide).
   Removing the library restores navigation automatically, even on route changes. */
body:has(#standalone-exercise-library) :is(.bottom-nav,.app-bottom-nav,.ios-quick-log-nav-enabled){display:none!important}
#standalone-exercise-library{padding-bottom:calc(40px + env(safe-area-inset-bottom))!important;scroll-padding-bottom:calc(40px + env(safe-area-inset-bottom));}
#standalone-exercise-library>*{flex-shrink:0}
#standalone-exercise-library [data-library-more]{display:block;width:100%;min-height:48px;margin:12px 0 8px}
#standalone-exercise-library .exercise-library-actions{padding:8px 0 12px}
#standalone-exercise-library .exercise-library-actions button{min-height:48px}
#standalone-exercise-library[hidden]{display:none!important}
#standalone-exercise-library *{box-sizing:border-box}
#standalone-exercise-library [data-library-browse]{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-width:0;width:100%}
#standalone-exercise-library header h2{font-size:26px;line-height:1.2}
#standalone-exercise-library header p{font-size:14px;line-height:1.4;margin-top:6px}
#standalone-exercise-library [data-library-back]{align-self:flex-start;min-height:44px}
#standalone-exercise-library .exercise-library-tabs{display:flex;flex-wrap:nowrap;overflow-x:auto;min-width:0;gap:8px;scrollbar-width:none}
#standalone-exercise-library .exercise-library-tabs button{flex:0 0 auto;min-height:44px;font-size:14px;padding:8px 12px}
#standalone-exercise-library .exercise-muscle-carousel{width:100%;min-width:0;max-width:100%;overflow-x:auto}
#standalone-exercise-library .exercise-filter-card{flex:0 0 76px;min-height:94px;font-size:12px;background:var(--surface-raised,var(--card));color:var(--muted);border-color:var(--line)}
#standalone-exercise-library .exercise-filter-card.selected{border-color:var(--accent);background:var(--accent-soft);color:var(--heading)}
#standalone-exercise-library .exercise-library-row{grid-template-columns:minmax(0,1fr) auto;min-height:78px;padding:10px;gap:8px}
#standalone-exercise-library .exercise-library-guide{grid-column:auto;min-height:56px;gap:12px}
#standalone-exercise-library .exercise-library-guide strong{font-size:16px;line-height:1.35;color:var(--heading)}
#standalone-exercise-library .exercise-library-guide small{font-size:13px;line-height:1.35}
#standalone-exercise-library .exercise-library-guide .routine-thumbnail{width:54px;height:54px;min-width:54px}
#standalone-exercise-library .exercise-library-row [data-library-edit]{display:flex;align-items:center;gap:5px;font-size:13px;min-width:60px;min-height:44px;padding:8px;color:var(--accent-text,var(--heading))}
#standalone-exercise-library .exercise-library-row [data-library-edit] svg{width:16px;height:16px;flex:none}
#standalone-exercise-library .exercise-library-row-actions{display:flex;flex-direction:column;gap:5px;align-items:stretch}
#standalone-exercise-library [data-library-delete]{display:grid;place-items:center;min-height:44px;min-width:60px;color:var(--danger,#e04c54)}
#standalone-exercise-library [data-library-delete] svg{width:19px;height:19px}
#standalone-exercise-library .exercise-library-create{min-width:0}
#standalone-exercise-library .exercise-browser-custom-fields{grid-template-columns:minmax(0,1fr)}
#standalone-exercise-library .exercise-browser-custom-fields label{font-size:14px;color:var(--text)}
#standalone-exercise-library .exercise-browser-custom-fields input,#standalone-exercise-library .exercise-browser-custom-fields select{font-size:16px;min-height:48px}
#standalone-exercise-library [data-library-create]{min-height:48px;font-size:15px}

.exercise-library-page{display:grid;gap:12px;padding-bottom:24px;color:var(--text)}
.exercise-library-page[hidden],.exercise-library-page [hidden]{display:none!important}
.exercise-library-page h2,.exercise-library-page p{margin:0}.exercise-library-page p{color:var(--muted)}
.exercise-library-page input,.exercise-library-page select{min-height:44px;width:100%;box-sizing:border-box;background:var(--input-bg,var(--surface));color:var(--text);border:1px solid var(--line);border-radius:12px;padding:8px 12px;font-size:16px}
.exercise-library-tabs{display:flex;gap:8px;flex-wrap:wrap}.exercise-library-tabs button[aria-pressed=true]{border-color:var(--accent);color:var(--accent-text,var(--accent))}
.exercise-library-row{display:grid;grid-template-columns:48px minmax(0,1fr) auto;align-items:center;gap:10px;border:1px solid var(--line);background:var(--surface-raised,var(--surface));border-radius:14px;padding:10px;margin-bottom:8px}
.exercise-library-guide{display:flex;align-items:center;gap:10px;grid-column:1/3;text-align:left;background:none;border:0;color:inherit;min-width:0;padding:0}.exercise-library-guide>span:last-child{display:grid;gap:4px;min-width:0}.exercise-library-guide strong{overflow-wrap:anywhere}.exercise-library-guide small{color:var(--muted);font-size:12px}.exercise-library-guide .routine-thumbnail{flex:none;width:48px;height:48px;display:grid;place-items:center;border-radius:10px;overflow:hidden}.exercise-library-guide img{width:100%;height:100%;object-fit:cover}.exercise-library-guide svg{width:26px;height:26px}
.exercise-library-row .secondary-btn{min-height:44px;padding:8px 12px}.exercise-library-create{display:grid;gap:12px}.exercise-library-create .exercise-browser-custom-fields{display:grid;gap:12px}
.exercise-library-create label[hidden]{display:none!important}.exercise-library-actions{display:flex;gap:8px}.exercise-library-actions button{flex:1}
.workout-live-library-link{display:flex;align-items:center;gap:12px;text-align:left;width:100%;margin:4px 0 16px;padding:14px;border:1px solid var(--line);border-radius:14px;background:var(--surface-raised,var(--surface));color:var(--text)}.workout-live-library-link svg{width:26px;height:26px;color:var(--accent);flex:none}.workout-live-library-link span{display:grid;gap:3px;flex:1}.workout-live-library-link small{color:var(--muted);font-size:12px}
/* Match the rest of Elevate: one canvas, a compact filter toolbar and flat exercise rows. */
html:is([data-theme="elevate-dark"],[data-theme="elevate-light"]) #standalone-exercise-library {
    background:var(--bg,var(--body-background))!important;color:var(--text);gap:12px
}
#standalone-exercise-library header h2 {font-size:28px;letter-spacing:-.04em;font-weight:750}
#standalone-exercise-library [data-library-back] {background:transparent;border:0;color:var(--accent-text,var(--accent));padding-inline:0}
#standalone-exercise-library [data-library-browse] {gap:10px}
#standalone-exercise-library [data-library-search] {background:var(--input-bg,var(--surface));border-color:var(--line);border-radius:12px}
#standalone-exercise-library .exercise-library-tabs {border-bottom:1px solid var(--line);gap:14px}
#standalone-exercise-library .exercise-library-tabs button {background:none!important;border:0!important;border-bottom:2px solid transparent!important;border-radius:0!important;color:var(--muted);padding:8px 3px;box-shadow:none!important}
#standalone-exercise-library .exercise-library-tabs button[aria-pressed="true"] {color:var(--accent-text,var(--accent));border-bottom-color:var(--accent)!important;font-weight:750}
#standalone-exercise-library [data-library-count] {font-size:13px;margin:4px 0 0;padding:4px 0 10px;border-bottom:3px solid var(--line)}
#standalone-exercise-library .exercise-library-row {background:transparent!important;border:0!important;border-bottom:1px solid var(--line)!important;border-radius:0!important;box-shadow:none!important;margin:0;padding:12px 0;min-height:78px}
#standalone-exercise-library .exercise-library-guide strong {color:var(--heading);font-size:16px;font-weight:700}
#standalone-exercise-library .exercise-library-guide small {color:var(--muted);font-size:13px}
#standalone-exercise-library .exercise-library-guide .routine-thumbnail {
    width:54px!important;height:54px!important;min-width:54px;min-height:54px;
    padding:0!important;box-sizing:border-box;border-radius:10px;overflow:hidden
}
#standalone-exercise-library .exercise-library-guide .routine-thumbnail img {
    inset:0!important;width:100%!important;height:100%!important;
    padding:0!important;border:0!important;object-fit:cover!important;object-position:center
}
`;
export function installExerciseLibraryStyles(){if(document.getElementById("exercise-library-page-style"))return;const s=document.createElement("style");s.id="exercise-library-page-style";s.textContent=styles;document.head.append(s);}
export function openExerciseLibrary({page,landing,onClose}){
 installExerciseLibraryStyles();if(page.querySelector("#standalone-exercise-library"))return;
 const scroll=window.scrollY;const state={q:"",muscle:"",category:"all",equipment:"",limit:60};
 const section=document.createElement("section");section.id="standalone-exercise-library";section.className="exercise-library-page";
 const equipment=[...new Set(getSelectableExercises().map(x=>x.equipment).filter(Boolean))].sort();
 section.innerHTML=`<button class="secondary-btn" type="button" data-library-back>← Workout</button><header><span class="eyebrow">TRAINING</span><h2>Exercise Library</h2><p>Browse movements, view form guides and manage your custom exercises.</p></header><button class="primary-btn" type="button" data-library-create>+ Create custom exercise</button><div data-library-browse><input type="search" data-library-search placeholder="Search exercises" aria-label="Search exercises"><div class="exercise-library-tabs">${[["all","All"],["custom","My Exercises ("+getCustomExercises().filter(x=>!x.archivedAt).length+")"],["strength","Strength"],["cardio","Cardio"]].map(([id,label])=>`<button class="secondary-btn" type="button" data-library-category="${id}" aria-pressed="${id==="all"}">${label}</button>`).join("")}</div>${renderMuscleCarousel("","data-library-muscle")}<select data-library-equipment aria-label="Filter equipment"><option value="">All equipment</option>${equipment.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join("")}</select><p data-library-count aria-live="polite"></p><div data-library-results></div></div><form class="exercise-library-create" data-library-editor hidden></form>`;
 landing.hidden=true;page.insertBefore(section,landing);window.scrollTo(0,0);
 const browse=section.querySelector("[data-library-browse]"),editor=section.querySelector("[data-library-editor]"),results=section.querySelector("[data-library-results]");
 const render=()=>{syncEquipmentPicker(section.querySelector("[data-library-equipment]"));const custom=new Set(getCustomExercises().filter(x=>!x.archivedAt&&x.isCustom!==false).map(x=>x.id));section.querySelector('[data-library-category="custom"]').textContent="My Exercises ("+custom.size+")";const matches=getSelectableExercises().filter(x=>state.category==="all"||state.category==="custom"&&custom.has(x.id)||state.category==="cardio"&&exerciseKind(x)==="cardio"||state.category==="strength"&&exerciseKind(x)!=="cardio").filter(x=>matchesExerciseBrowser(x,{query:state.q,muscle:state.muscle,equipment:state.equipment})).sort((a,b)=>a.name.localeCompare(b.name));section.querySelector("[data-library-count]").textContent=matches.length+" exercises";results.innerHTML=matches.slice(0,state.limit).map(x=>`<div class="exercise-library-row"><button class="exercise-library-guide" type="button" data-library-guide="${esc(x.id)}">${exerciseThumbnail(x)}<span><strong>${esc(x.name)}</strong><small>${esc(x.muscleGroup)} · ${esc(x.equipment)} · Form guide</small></span></button>${custom.has(x.id)?`<div class="exercise-library-row-actions"><button class="secondary-btn" type="button" data-library-edit="${esc(x.id)}" aria-label="Edit ${esc(x.name)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m4 20 4-1L20 7l-3-3L5 16Z"/><path d="m14 7 3 3"/></svg>Edit</button><button type="button" class="secondary-btn" data-library-delete="${esc(x.id)}" aria-label="Delete ${esc(x.name)}" title="Delete custom exercise"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg></button></div>`:'<span aria-hidden="true">›</span>'}</div>`).join("")||"<p>No matching exercises.</p>";if(matches.length>state.limit)results.insertAdjacentHTML("beforeend",'<button class="secondary-btn" type="button" data-library-more>Show more</button>');};
 const closeEditor=()=>{editor.hidden=true;editor.replaceChildren();browse.hidden=false;section.querySelector("[data-library-create]").hidden=false;render();};
 const edit=(exercise)=>{browse.hidden=true;section.querySelector("[data-library-create]").hidden=true;editor.hidden=false;editor.innerHTML=`<h3>${exercise?"Edit":"Create"} custom exercise</h3>${renderCustomExerciseFields(exercise||{})}<p>Changes affect the exercise definition, not recorded workout sets.</p><p data-library-error role="alert"></p><div class="exercise-library-actions"><button class="secondary-btn" type="button" data-library-cancel>Cancel</button><button class="primary-btn" type="submit">Save exercise</button></div>`;bindCustomExerciseFields(editor);editor.querySelector("[data-library-cancel]").onclick=closeEditor;editor.onsubmit=e=>{e.preventDefault();const fields=readCustomExerciseFields(editor);try{const saved=exercise?updateCustomExercise(exercise.id,fields):addCustomExercise(fields);if(!saved)throw Error("Enter a valid exercise name.");state.category="custom";state.q="";state.muscle="";state.equipment="";section.querySelector("[data-library-search]").value="";section.querySelector("[data-library-equipment]").value="";section.querySelectorAll("[data-library-category]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.libraryCategory==="custom")));section.querySelectorAll("[data-library-muscle]").forEach(b=>{const active=!b.dataset.libraryMuscle;b.classList.toggle("selected",active);b.setAttribute("aria-selected",String(active));});closeEditor();}catch(err){editor.querySelector("[data-library-error]").textContent=err.message||"Unable to save exercise.";}};section.scrollTop=0;};
 section.querySelector("[data-library-search]").oninput=e=>{state.q=e.target.value;state.limit=60;render();};
 section.querySelector("[data-library-equipment]").onchange=e=>{state.equipment=e.target.value;state.limit=60;render();};
 mountEquipmentPicker(section.querySelector("[data-library-equipment]"));
 section.onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.hasAttribute("data-library-back")){if(!editor.hidden){closeEditor();return;}section.remove();landing.hidden=false;onClose?.();window.scrollTo(0,scroll);return;}if(b.hasAttribute("data-library-create")||b.hasAttribute("data-exercise-browser-custom"))return edit();if(b.hasAttribute("data-library-category")){state.category=b.dataset.libraryCategory;state.limit=60;section.querySelectorAll("[data-library-category]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));render();}if(b.hasAttribute("data-library-muscle")){state.muscle=b.dataset.libraryMuscle;state.limit=60;section.querySelectorAll("[data-library-muscle]").forEach(x=>{x.classList.toggle("selected",x===b);x.setAttribute("aria-selected",String(x===b));});render();}if(b.hasAttribute("data-library-more")){state.limit+=60;render();}if(b.dataset.libraryDelete){const item=getCustomExercises().find(x=>x.id===b.dataset.libraryDelete&&!x.archivedAt);if(item&&window.confirm("Remove "+item.name+" from your exercise library? Existing routines and workout history will be preserved.")){try{if(deleteCustomExercise(item.id))render();else window.alert("This exercise could not be removed.");}catch{window.alert("Unable to remove exercise. Please try again.");}}return;}if(b.dataset.libraryEdit){const exercise=getCustomExercises().find(x=>x.id===b.dataset.libraryEdit);if(exercise)edit(exercise);}if(b.dataset.libraryGuide)document.dispatchEvent(new CustomEvent("levelup:open-exercise-guide",{detail:{exerciseId:b.dataset.libraryGuide,sourceSelector:"#standalone-exercise-library",backLabel:"← Exercise Library",focusGuideStart:true}}));};
 render();
}
