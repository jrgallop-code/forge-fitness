import { getAnatomyConfig } from "../core/anatomy-profile.js?v=female-recovery-parity-1";
import { renderFormGuideMuscleSvg, getFormGuideMuscleViewBox } from "./form-guide-anatomy.js?v=female-centered-crops-3";

if (typeof document !== "undefined" && !document.querySelector('link[data-exercise-browser-styles]')) {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "css/exercise-browser.css?v=isolated-carousel-1";
  link.dataset.exerciseBrowserStyles = "";
  document.head.appendChild(link);
}

export const MUSCLE_FILTERS = [
  { id: "", label: "All", facing: "front" },
  { id: "Chest", label: "Chest", facing: "front" },
  { id: "Back", label: "Back", facing: "back" },
  { id: "Shoulders", label: "Shoulders", facing: "front" },
  { id: "Biceps", label: "Biceps", facing: "front" },
  { id: "Triceps", label: "Triceps", facing: "back" },
  { id: "Forearms", label: "Forearms", facing: "front" },
  { id: "Quads", label: "Quadriceps", facing: "front" },
  { id: "Hamstrings", label: "Hamstrings", facing: "back" },
  { id: "Glutes", label: "Glutes", facing: "back" },
  { id: "Calves", label: "Calves", facing: "back" },
  { id: "Core", label: "Abs/Core", facing: "front" },
  { id: "Rear Delts", label: "Rear Delts", facing: "back" }
];

const escapeHtml = value => String(value ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&#039;");

export function renderMuscleCarousel(selected = "", attribute = "data-muscle-filter") {
  return `<div class="exercise-muscle-carousel" role="listbox" aria-label="Filter exercises by muscle">${MUSCLE_FILTERS.map(item => {
    const active = item.id === selected;
    return `<button class="exercise-filter-card${active ? " selected" : ""}" type="button" role="option" aria-selected="${active}" ${attribute}="${escapeHtml(item.id)}">${renderMuscleFigure(item)}<span>${escapeHtml(item.label)}</span></button>`;
  }).join("")}<button class="exercise-filter-card exercise-filter-custom-card" type="button" data-exercise-browser-custom><span class="exercise-filter-custom-icon" aria-hidden="true">+</span><span>Custom</span></button></div>`;
}

export function renderCustomExerciseFields(exercise = {}) {
  const options = (values,current) => [...new Set([...values, ...(current&&!values.includes(current)?[current]:[])])].map(v=>`<option value="${escapeHtml(v)}" ${v===current?"selected":""}>${escapeHtml(v)}</option>`).join("");
  return `<div class="exercise-browser-custom-fields">
    <label>Exercise Name<input name="custom-name" type="text" maxlength="80" required placeholder="Example: Landmine Row" value="${escapeHtml(exercise.name||"")}"></label>
    <label>Primary Muscle<select name="custom-muscle">${options(["Other","Chest","Back","Shoulders","Rear Delts","Biceps","Triceps","Forearms","Quads","Hamstrings","Glutes","Calves","Core","Cardio"],exercise.muscleGroup||"Other")}</select></label>
    <label>Equipment<select name="custom-equipment">${options(["Barbell","Dumbbells","Cable","Machine","Bodyweight","Other"],exercise.equipment||"Other")}</select></label>
    <label>Exercise Type<select name="custom-type">${options(["compound","isolation","cardio"],exercise.type||"compound")}</select></label>
    <label data-custom-tracking-label>Tracking<select name="custom-tracking"><option value="reps" ${exercise.trackingType!=="duration"?"selected":""}>Repetitions</option><option value="duration" ${exercise.trackingType==="duration"?"selected":""}>Time (seconds)</option></select></label>
    <label><span data-custom-target-label>Recommended reps</span><input name="custom-reps" type="text" maxlength="20" value="${escapeHtml(exercise.type==="cardio"?String(exercise.defaultDurationMinutes||20):exercise.recommendedReps||"8-12")}"></label>
    <label data-custom-sets-label>Default Sets<input name="custom-sets" type="number" inputmode="numeric" min="1" max="20" value="${escapeHtml(exercise.defaultSets||3)}"></label>
  </div>`;
}

export function bindCustomExerciseFields(host) {
  const field = name => host.querySelector('[name="'+name+'"]');
  const type=field("custom-type"),tracking=field("custom-tracking"),target=field("custom-reps"),sets=field("custom-sets");
  if(!type||!tracking||!target||!sets)return;
  let previous=null;
  const sync=()=>{
    const mode=type.value==="cardio"?"cardio":tracking.value==="duration"?"duration":"reps";
    const label=host.querySelector("[data-custom-target-label]");
    label.textContent=mode==="cardio"?"Target duration (minutes)":mode==="duration"?"Hold time (seconds)":"Recommended reps";
    host.querySelector("[data-custom-tracking-label]").hidden=mode==="cardio";
    host.querySelector("[data-custom-sets-label]").hidden=mode==="cardio";
    tracking.disabled=mode==="cardio";sets.disabled=mode==="cardio";
    if(previous!==mode){
      if(previous!==null||!target.value||mode==="cardio"&&target.value==="8-12")target.value=mode==="cardio"?"20":mode==="duration"?"30":"8-12";
      previous=mode;
    }
    if(mode==="cardio")field("custom-muscle").value="Cardio";
    target.placeholder=mode==="cardio"?"20":mode==="duration"?"30":"8-12";
  };
  type.addEventListener("change",sync);tracking.addEventListener("change",sync);sync();
}

export function readCustomExerciseFields(host) {
  const v=name=>host.querySelector('[name="'+name+'"]')?.value;
  const cardio=v("custom-type")==="cardio";
  return {name:v("custom-name"),muscleGroup:cardio?"Cardio":v("custom-muscle"),equipment:v("custom-equipment"),type:v("custom-type"),trackingType:cardio?"notes":v("custom-tracking"),recommendedReps:cardio?"":v("custom-reps"),defaultSets:cardio?1:v("custom-sets"),defaultDurationMinutes:cardio?Number(v("custom-reps"))||20:undefined};
}

function renderMuscleFigure(item) {
  const config = getAnatomyConfig(item.facing);
  const label = item.id ? `${item.label} highlighted on ${config.sex} anatomy` : `${config.sex} anatomy`;
  const figure = item.id ? renderFormGuideMuscleSvg(item.id) : `<svg class="form-guide-muscle-svg" viewBox="${getFormGuideMuscleViewBox({ view: item.facing, anatomy: config })}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escapeHtml(label)}" focusable="false" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><image class="form-guide-anatomy-base" href="${config.asset}" xlink:href="${config.asset}" x="${config.imageX}" y="0" width="960" height="1920" preserveAspectRatio="xMidYMid meet"/></svg>`;
  return `<span class="exercise-filter-figure" aria-hidden="true">${figure}</span>`;
}

export function matchesExerciseBrowser(exercise, { muscle = "", query = "", equipment = "" } = {}) {
  const term = String(query).trim().toLowerCase();
  return (!muscle || exercise?.muscleGroup === muscle) &&
    (!equipment || exercise?.equipment === equipment) &&
    (!term || [exercise?.name, exercise?.muscleGroup, exercise?.equipment]
      .filter(Boolean).some(value => String(value).toLowerCase().includes(term)));
}
