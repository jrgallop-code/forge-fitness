import { DETAILED_BODY_TEST, detailedImagePath, detailedExportSvg } from "../core/detailed-anatomy.js?v=body-test-1";
import { SHARE_IMAGE_SIZE,shareFormat,workoutCalendar,shareCardModels,drawWorkoutShareArt,drawShareExport } from "./workout-share-art.js?v=2";
import { evaluateLiveWorkoutPrs } from "./workout-pr-badges.js";
import { renderSessionBadges } from '../goals/lifting-goals-ui.js';
import "./exercise-library-expansion.js?v=exercise-library-expansion-1";
import { calculateWorkoutVolume } from "./volume-calculator.js?v=two-dumbbells-1";
import { repairWorkoutSessionList, resolveSessionExerciseIdentity } from "./session-exercise-identity.js?v=repair-generic-exercise-1";
import { UNIT_KINDS, formatMass as formatUnitMass } from "../core/unit-system.js?v=granular-units-1";
import { getAnatomyConfig } from "../core/anatomy-profile.js?v=female-recovery-parity-1";
import { getNutritionProfile } from "../nutrition/nutrition-storage.js?v=profile-appearance-1";
import { APPEARANCE_THEMES, getAppearanceTheme, resolveAppearanceTheme } from "../core/appearance-theme.js?v=appearance-themes-3";
import { formatSetCredits, getExerciseImpacts } from "./plan-muscle-volume.js?v=recap-muscle-credits-1";

const SESSION_STORAGE_KEY = "forge_workout_sessions";
const ARM_HERO_URL = "assets/workout-complete-arm.webp?v=2";
const BRAND_MARK_URL = "assets/home-icons/elevate-gradient.png";
const APP_URL = "https://leveluphypertrophy.com";
const SHARE_PALETTES = {
  "elevate-light": { bg:"#ffffff", card:"#f7f8fa", text:"#16181c", muted:"#5e6673", line:"#dce1e8", accent:"#175bb5", onAccent:"#ffffff" },
  "elevate-dark": { bg:"#0b0b0d", card:"#19191d", text:"#f5f5f7", muted:"#a5a7b0", line:"#303038", accent:"#79b3ff", onAccent:"#0b1422" }
};
const INSTAGRAM_ICON = `<svg viewBox="0 0 44 44" aria-hidden="true"><defs><radialGradient id="recap-instagram-gradient" cx="13" cy="39" r="43" gradientUnits="userSpaceOnUse"><stop stop-color="#FFD600"/><stop offset=".45" stop-color="#FF3A6D"/><stop offset="1" stop-color="#833AB4"/></radialGradient></defs><rect x="3" y="3" width="38" height="38" rx="11" fill="url(#recap-instagram-gradient)"/><rect x="10.5" y="10.5" width="23" height="23" rx="7" fill="none" stroke="#fff" stroke-width="3"/><circle cx="22" cy="22" r="5.8" fill="none" stroke="#fff" stroke-width="3"/><circle cx="30.4" cy="13.8" r="1.8" fill="#fff"/></svg>`;
const SHARE_ICON = `<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M22 27V7m0 0-7 7m7-7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 19h-3a3 3 0 0 0-3 3v13a3 3 0 0 0 3 3h22a3 3 0 0 0 3-3V22a3 3 0 0 0-3-3h-3" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export function showCompletedWorkoutRecap(session, history = readSessions(), { resumeWorkout } = {}) {
  renderRecap(session, history.filter(item => item.id !== session.id), resumeWorkout);
}

function renderRecap(session, history, resumeWorkout) {
  const existing = document.querySelector("[data-workout-complete-recap]");
  if (existing?.dataset.recapSessionId === session.id) return;
  existing?.remove();
  const stats = summarizeSession(session);
  const wins = findWins(session, history, stats);
  const muscleStats = getMuscleSetStats(session);
  const trained = muscleStats.map(item => item.muscle);
  const topSets = getTopSets(session);
  const dayName = session.trainingDayName || session.planName || "Workout";
  const workoutNumber = history.filter(item => item?.completedAt).length + 1;
  const profileName = String(getNutritionProfile()?.displayName || "").trim();
  const payload = { session, history, stats, wins, muscleStats, trained, topSets, dayName, workoutNumber, profileName, shareTheme: resolveAppearanceTheme(getAppearanceTheme()) };
  payload.calendar=workoutCalendar(session,history);
  payload.duration=formatDurationShort(session.durationMs);
  payload.volume=formatUnitMass(stats.volume, 0, UNIT_KINDS.LIFTING_WEIGHT);
  payload.muscleRows=muscleStats.map(item=>({muscle:item.muscle,sets:formatSetCreditValue(item.sets)}));
  payload.prCount=wins.filter(win=>/PR/.test(win.type)).length;
  payload.topSets=topSets.map(item=>({...item,load:`${formatUnitMass(item.weight,1,UNIT_KINDS.LIFTING_WEIGHT)} × ${item.reps} reps`,e1rm:`${formatUnitMass(item.estimatedOneRepMax,0,UNIT_KINDS.LIFTING_WEIGHT)} e1RM`}));
  payload.cards=shareCardModels(completedExerciseRows(session,history));
  payload.assets={};
  const overlay = document.createElement("section");
  overlay.className = "workout-complete-recap";
  overlay.dataset.workoutCompleteRecap = "true";
  overlay.dataset.recapSessionId = session.id;
  overlay.innerHTML = `
    <div class="workout-complete-recap__confetti" aria-hidden="true">${renderConfetti()}</div>
    <div class="workout-complete-recap__sheet" role="dialog" aria-modal="true" aria-label="Workout complete celebration">
      <header class="workout-complete-recap__header">
        <button type="button" class="workout-complete-recap__close" data-recap-done aria-label="Close">×</button>
        <div class="workout-complete-recap__title-wrap"><h2>Workout complete</h2><p>${escapeHtml(dayName)} · ${formatDurationShort(session.durationMs)}</p></div>
      </header>
      ${renderSessionBadges(session.id)}
      <div class="workout-complete-recap__carousel" data-recap-carousel>
        ${payload.cards.map((card,index)=>renderShareSlide(card,index,payload)).join("")}
      </div>
      <div class="workout-complete-recap__dots" role="tablist" aria-label="Workout recap cards">${payload.cards.map(({label},index) => `<button type="button" class="${index === 0 ? "is-active" : ""}" data-recap-dot="${index}" aria-label="Show ${label} card" aria-selected="${index === 0}"></button>`).join("")}</div>
      <p class="workout-complete-recap__swipe-hint">Swipe for more workout highlights</p>
      <section class="workout-complete-recap__share-panel">
        <div><strong>SHARE YOUR WORKOUT</strong><small>Share the card on screen · Tag @leveluphypertrophy</small></div>
        <div class="workout-complete-recap__backgrounds" role="radiogroup" aria-label="Card background">
          <small>BACKGROUND</small><div>${renderBackgroundChoices(payload.shareTheme)}</div>
        </div>
        <div class="workout-complete-recap__share-actions">
          <button type="button" data-recap-share="instagram"><span class="workout-complete-recap__instagram-icon">${INSTAGRAM_ICON}</span><small>Instagram Stories</small></button>
          <button type="button" data-recap-share="share"><span class="workout-complete-recap__share-icon">${SHARE_ICON}</span><small>Share</small></button>
          <button type="button" data-recap-share="download"><span>↓</span><small>Download</small></button>
        </div><p class="workout-complete-recap__share-status" data-recap-share-status role="status" aria-live="polite"></p>
      </section>
      <button type="button" class="secondary-btn" data-recap-undo style="width:100%;margin-bottom:8px">Undo finish · Resume workout</button>
      <button type="button" class="primary-btn workout-complete-recap__done" data-recap-done>DONE</button>
    </div>`;
  document.body.appendChild(overlay);
  document.body.classList.add("workout-recap-open");
  overlay.querySelectorAll("[data-recap-done]").forEach(button => button.addEventListener("click", closeRecap));
  overlay.querySelector("[data-recap-undo]")?.addEventListener("click", () => {
    closeRecap({ resumed: true });
    if (resumeWorkout) resumeWorkout(session.id);
    else import("./workout-session.js?v=history-rir-edit-1").then(module => module.resumeCompletedWorkout(session.id));
  });
  initializeBackgroundChoices(overlay, payload);
  initializeCarousel(overlay,payload);
  initializeShareActions(overlay, payload);
}

function renderShareSlide(card,index,data){
  const description=card.kind==="calendar"?`${data.calendar.total} workouts in ${data.calendar.monthLabel}. Completed dates: ${data.calendar.cells.filter(c=>c?.count).map(c=>c.day).join(", ")}`:
    card.kind==="exercises"?card.rows.map(row=>`${row.name}: ${row.sets} sets. ${row.lines.map(line=>line.text).join("; ")}`).join(". "):
    card.kind==="muscles"?data.muscleRows.map(row=>`${row.muscle}: ${row.sets}`).join(", "):
    card.kind==="achievements"?data.wins.map(win=>`${win.type}: ${win.title} ${win.value}`).join(". "):
    card.kind==="top-sets"?data.topSets.map(item=>`${item.name} ${item.load}; ${item.e1rm}`).join(". "):
    `${data.dayName}. ${data.stats.workingSets} sets, ${data.stats.totalReps} reps, ${data.volume} total volume, ${data.duration}.`;
  return `<article class="workout-complete-recap__slide is-${card.kind}" data-recap-slide="${card.kind}"><canvas data-recap-art="${index}" width="${SHARE_IMAGE_SIZE}" height="${SHARE_IMAGE_SIZE}" role="img" aria-label="${escapeHtml(card.label+": "+description)}"></canvas></article>`;
}

export function completedExerciseRows(session, history = []) {
  return (session.exercises || []).flatMap((exercise, index) => {
    const sets = (exercise.sets || []).filter(set => isWorkingSet(set));
    if (!sets.length) return [];
    const planned = session.planSnapshot?.days?.[session.trainingDayIndex || 0]?.exercises?.[index];
    const identity = resolveSessionExerciseIdentity(exercise, planned);
    const cleanHistory = history.filter(old => old.id !== session.id && new Date(old.completedAt || old.date).getTime() < new Date(session.completedAt || session.date).getTime()).map(old => ({...old, exercises:(old.exercises||[]).map(item=>({...item, sets:(item.sets||[]).filter(set=>isWorkingSet(set))}))}));
    const pr = evaluateLiveWorkoutPrs({...session, exercises:[{...exercise, sets}]}, cleanHistory).details.get(exercise.exerciseId || exercise.id);
    const previousSets = cleanHistory.flatMap(old=>(old.exercises||[]).filter(item=>(item.exerciseId||item.id)===(exercise.exerciseId||exercise.id)&&(item.equipmentProfileId||"default")===(exercise.equipmentProfileId||"default")).flatMap(item=>item.sets||[]));
    const types = pr ? (pr.types || ["reps"]) : [];
    const labels = types.map(type=>type==="weight"?"Weight PR":type==="estimated1rm"?"Est. 1RM PR":"Rep PR");
    const details = [];
    if (types.includes("weight")) details.push(`New best weight: ${formatUnitMass(Math.max(...sets.map(set=>Number(set.weight)||0)),1,UNIT_KINDS.LIFTING_WEIGHT)}`);
    if (pr?.mode === "reps") details.push(`${pr.previousScore} → ${pr.score} reps`);
    // A same-load rep improvement also explains an estimated-1RM record.
    if (types.includes("estimated1rm")) {
      const load = Number(pr.bestSet?.weight);
      const previous = previousSets.filter(set=>Math.abs(Number(set.weight)-load)<0.01);
      const best = previous.length ? Math.max(...previous.map(set=>Number(set.reps)||0)) : null;
      if (best !== null && Number(pr.bestSet.reps)>best) {labels[labels.indexOf("Est. 1RM PR")]="Rep PR"; details.push(`At ${formatUnitMass(load,1,UNIT_KINDS.LIFTING_WEIGHT)}: ${best} → ${pr.bestSet.reps} reps`);}
      else details.push(`Estimated 1RM: ${formatUnitMass(pr.previousScore,1,UNIT_KINDS.LIFTING_WEIGHT)} → ${formatUnitMass(pr.score,1,UNIT_KINDS.LIFTING_WEIGHT)}`);
    }
    const groups=[];
    sets.forEach(set=>{
      const weight=Number(set.weight)||0;
      const reps=Number(set.reps)||0;
      const key=weight+"|"+(reps>0?"reps":"other");
      let group=groups.at(-1);
      if (!group || group.key!==key) {group={key,weight,reps:[],other:[]};groups.push(group);}
      if(reps>0)group.reps.push(reps);
      else group.other.push(Number(set.durationSeconds)>0?`${set.durationSeconds}s`:"Completed");
    });
    const each=/dumbbell/i.test(identity.equipment||"")?" each":"";
    const lines=groups.map(group=>group.reps.length?`${group.weight>0?formatUnitMass(group.weight,1,UNIT_KINDS.LIFTING_WEIGHT)+each:"Bodyweight"} × ${group.reps.join(", ")} reps`:group.other.join(" · "));
    return [{ name: identity.name, sets:sets.length, lines, prLabels:[...new Set(labels)], prDetails:details }];
  });
}
function renderBackgroundChoices(selected) { return APPEARANCE_THEMES.filter(theme=>Object.hasOwn(SHARE_PALETTES,theme.id)).map(theme=>{const palette=getSharePalette(theme.id);return `<button type="button" data-recap-background="${theme.id}" class="${theme.id===selected?"is-active":""}" style="--choice-bg:${palette.bg};--choice-card:${palette.card};--choice-accent:${palette.accent}" role="radio" aria-checked="${theme.id===selected}" aria-label="${escapeHtml(theme.name)} background" title="${escapeHtml(theme.name)}"><i></i><span>${escapeHtml(theme.name)}</span></button>`;}).join(""); }
function getSharePalette(theme) { return SHARE_PALETTES[resolveAppearanceTheme(theme)] || SHARE_PALETTES["elevate-dark"]; }
function applySharePalette(overlay, theme) { const palette=getSharePalette(theme);overlay.dataset.recapShareTheme=resolveAppearanceTheme(theme);overlay.style.setProperty("--share-bg",palette.bg);overlay.style.setProperty("--share-card",palette.card);overlay.style.setProperty("--share-text",palette.text);overlay.style.setProperty("--share-muted",palette.muted);overlay.style.setProperty("--share-line",palette.line);overlay.style.setProperty("--share-accent",palette.accent); }
function initializeBackgroundChoices(overlay,payload) {
  applySharePalette(overlay,payload.shareTheme);
  overlay.querySelectorAll("[data-recap-background]").forEach(button=>button.addEventListener("click",()=>{
    if(payload.shareInProgress)return;
    payload.shareTheme=button.dataset.recapBackground;
    applySharePalette(overlay,payload.shareTheme);
    overlay.querySelectorAll("[data-recap-background]").forEach(choice=>{const active=choice===button;choice.classList.toggle("is-active",active);choice.setAttribute("aria-checked",String(active));});
    paintNearby(overlay,payload,Number(overlay.dataset.activeRecapSlide||0));
  }));
}
function activeSlideIndex(carousel,slides){
  const center=carousel.getBoundingClientRect().left+carousel.clientWidth/2;
  return slides.reduce((best,slide,i)=>Math.abs(slide.getBoundingClientRect().left+slide.offsetWidth/2-center)<best.distance?{index:i,distance:Math.abs(slide.getBoundingClientRect().left+slide.offsetWidth/2-center)}:best,{index:0,distance:Infinity}).index;
}
function initializeCarousel(overlay,payload) {
  const carousel=overlay.querySelector("[data-recap-carousel]"),slides=[...carousel.children],dots=[...overlay.querySelectorAll("[data-recap-dot]")];let frame=0;
  const update=()=>{frame=0;const index=activeSlideIndex(carousel,slides);overlay.dataset.activeRecapSlide=String(index);dots.forEach((dot,i)=>{dot.classList.toggle("is-active",i===index);dot.setAttribute("aria-selected",String(i===index));});paintNearby(overlay,payload,index);};
  carousel.addEventListener("scroll",()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update);},{passive:true});
  dots.forEach((dot,index)=>dot.addEventListener("click",()=>{const slide=slides[index],box=slide.getBoundingClientRect(),view=carousel.getBoundingClientRect();carousel.scrollTo({left:carousel.scrollLeft+box.left-view.left+(box.width-carousel.clientWidth)/2,behavior:"smooth"});}));
  overlay.dataset.activeRecapSlide="0";
  paintNearby(overlay,payload,0);
}
function assetFor(data,key,loader) {
  if(!data.assets[key])data.assets[key]=Promise.resolve().then(loader).catch(()=>null);
  return data.assets[key];
}
function previewCanvas(overlay,index){return overlay.querySelector(`[data-recap-art="${index}"]`);}
function paintPreview(overlay,data,index){
  const card=data.cards[index],canvas=previewCanvas(overlay,index);
  if(!card||!canvas)return Promise.resolve(null);
  const theme=data.shareTheme;
  if(canvas.__artTheme===theme&&canvas.__artReady)return canvas.__artReady;
  canvas.__artTheme=theme;
  const p=getSharePalette(theme),ctx=canvas.getContext("2d");
  if(!ctx)return Promise.reject(new Error("Canvas unavailable"));
  drawWorkoutShareArt(ctx,card,data,p);
  const logo=assetFor(data,"logo",()=>loadImage(BRAND_MARK_URL));
  const hero=card.kind==="celebration"?assetFor(data,"hero",()=>loadImage(ARM_HERO_URL)):null;
  const front=card.kind==="muscles"?assetFor(data,theme+"-front",()=>makeAnatomyImage("front",data.muscleStats,p.accent,theme)):null;
  const back=card.kind==="muscles"?assetFor(data,theme+"-back",()=>makeAnatomyImage("back",data.muscleStats,p.accent,theme)):null;
  canvas.__artReady=Promise.all([logo,hero,front,back]).then(([logo,hero,front,back])=>{
    if(canvas.__artTheme===theme)drawWorkoutShareArt(ctx,card,data,p,{logo,hero,front,back});
    return canvas;
  });
  return canvas.__artReady;
}
function paintNearby(overlay,data,index){for(const i of [index,index+1,index-1])if(i>=0&&i<data.cards.length)void paintPreview(overlay,data,i).catch(error=>console.warn("Workout share preview unavailable",error));}
async function createShareImage(data,index,overlay,format){
  const preview=await paintPreview(overlay,data,index);
  if(!preview)throw new Error("Workout card unavailable");
  const {width,height}=shareFormat(format);
  let canvas=preview;
  if(format!=="square"){
    canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext("2d");
    if(!ctx||!drawShareExport(ctx,preview,format,getSharePalette(data.shareTheme)))throw new Error("Image export failed");
  }
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Image export failed")),"image/png"));
}
function initializeShareActions(overlay,payload) { overlay.querySelectorAll("[data-recap-share]").forEach(button=>button.addEventListener("click",async()=>{
  if(payload.shareInProgress)return;
  payload.shareInProgress=true;
  const action=button.dataset.recapShare,status=overlay.querySelector("[data-recap-share-status]");
  overlay.querySelectorAll("[data-recap-share]").forEach(b=>b.disabled=true);
  status.textContent="Preparing your workout card…";
  try{
    const carousel=overlay.querySelector("[data-recap-carousel]"),index=activeSlideIndex(carousel,[...carousel.children]);
    const format=action==="instagram"?"story":"square",blob=await createShareImage(payload,index,overlay,format),file=new File([blob],`level-up-${slug(payload.dayName)}-${payload.cards[index].kind}${payload.cards[index].kind==="exercises"?"-"+(payload.cards[index].page+1):""}-${format}.png`,{type:"image/png"});
    if(action==="instagram"){
      const plugin=window.Capacitor?.Plugins?.LevelUpInstagramShare;
      if(!window.Capacitor?.isNativePlatform?.()||!plugin?.openInstagramStories){
        downloadBlob(blob,file.name);
        status.textContent="Story image downloaded. Open it in Instagram Stories.";
        return;
      }
      try {
        const result=await plugin.openInstagramStories({imageData:await blobToBase64(blob)});
        status.textContent=result?.opened?"Instagram Stories opened.":"Instagram Stories is unavailable. Use Download to save your card.";
      } catch {
        status.textContent="Couldn't open Instagram Stories. Check that Instagram is installed and up to date.";
      }
      return;
    }
    if(action==="download"){
      if(await saveImageToPhotos(blob))status.textContent="Workout card saved to Photos.";
      else{downloadBlob(blob,file.name);status.textContent="Workout card downloaded.";}
      return;
    }
    if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){
      status.textContent="Opening share options…";
      await navigator.share({title:`${payload.dayName} · Level Up`,text:shareText(payload),files:[file]});status.textContent="Workout shared.";
    }else{downloadBlob(blob,file.name);status.textContent="Image saved for sharing.";}
  }catch(error){status.textContent=error?.name==="AbortError"?"Sharing cancelled.":"Couldn't prepare that workout card. Please try again.";}
  finally{payload.shareInProgress=false;overlay.querySelectorAll("[data-recap-share]").forEach(b=>b.disabled=false);}
})); }
async function saveImageToPhotos(blob) { const plugin=window.Capacitor?.Plugins?.LevelUpInstagramShare;if(!window.Capacitor?.isNativePlatform?.()||!plugin?.saveImage)return false;const imageData=await blobToBase64(blob);const result=await plugin.saveImage({imageData});return result?.saved===true; }
function blobToBase64(blob) { return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||"").split(",")[1]||"");reader.onerror=()=>reject(reader.error||new Error("Image conversion failed"));reader.readAsDataURL(blob);}); }

async function makeAnatomyImage(side,muscleStats,accent,theme){
 if(DETAILED_BODY_TEST){
  try{
   const sex=getAnatomyConfig(side).sex;
   const response=await fetch(detailedImagePath(sex,side,resolveAppearanceTheme(theme)==="elevate-light"?"light":"dark"));
   if(!response.ok)throw new Error("Detailed anatomy unavailable");
   const imageData=await blobToBase64(await response.blob());
   const roles=new Map(muscleStats.map(item=>[normalizeMuscle(item.muscle),item.primarySets>0?"primary":"secondary"]));
   const svg=detailedExportSvg(sex,side,`data:image/webp;base64,${imageData}`,muscle=>{
    const role=roles.get(normalizeMuscle(muscle));return role?`fill="${accent}" fill-opacity="${role==="primary"?1:.38}" stroke="none"`:null;
   });
   const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));
   try{return await loadImage(url);}finally{URL.revokeObjectURL(url);}
  }catch{/* Preserve the existing share card if the detailed asset cannot render. */}
 }
const config=getAnatomyConfig(side),response=await fetch(config.asset);if(!response.ok)throw new Error("Anatomy unavailable");const source=await response.text(),doc=new DOMParser().parseFromString(source,"image/svg+xml"),roles=new Map(muscleStats.map(item=>[normalizeMuscle(item.muscle),item.primarySets>0?"primary":"secondary"])),uses=Object.entries(config.regions).flatMap(([muscle,ids])=>{const role=roles.get(normalizeMuscle(muscle));if(!role)return[];const opacity=role==="primary"?1:.38,glow=role==="primary"?`filter:drop-shadow(0 0 10px ${accent});`:"";return ids.map(id=>`<use href="#${id}" style="fill:${accent}!important;stroke:${accent}!important;opacity:${opacity};${glow}"/>`);}).join(""),svg=`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="1920" viewBox="${config.viewBox}">${doc.documentElement.innerHTML}<g>${uses}</g></svg>`,blob=new Blob([svg],{type:"image/svg+xml"}),url=URL.createObjectURL(blob);try{return await loadImage(url);}finally{URL.revokeObjectURL(url);}}
function loadImage(src){return new Promise((resolve,reject)=>{const image=new Image();const timer=setTimeout(()=>{image.onload=image.onerror=null;reject(new Error("Share image timed out"));},5000);image.onload=()=>{clearTimeout(timer);resolve(image);};image.onerror=()=>{clearTimeout(timer);reject(new Error("Share image unavailable"));};image.src=src;});}

function renderConfetti(){return Array.from({length:18},(_,i)=>`<i style="--i:${i};--x:${(i*37)%96}%;--d:${(i%7)*.12}s"></i>`).join("");}
function isCompletedSet(set){return Boolean(set && (Number(set.durationSeconds)>0 || (Number(set.reps)>0 && set.weight!=null && Number(set.weight)>=0)));}
function isWorkingSet(set){return isCompletedSet(set)&&!set?.isWarmup&&!set?.warmup&&set?.type!=="warmup";}
function summarizeSession(session){let workingSets=0,exerciseCount=0,totalReps=0;(session.exercises||[]).forEach(item=>{if(item.trackingType==="notes"){if(Number(item.durationMinutes)>0)exerciseCount+=1;return;}const sets=(item.sets||[]).filter(isWorkingSet);if(sets.length)exerciseCount+=1;workingSets+=sets.length;totalReps+=sets.reduce((sum,set)=>sum+(Number(set.reps)||0),0);});return{workingSets,totalReps,volume:calculateWorkoutVolume(session),exerciseCount};}
function getMuscleSetStats(session){const totals=new Map();(session.exercises||[]).forEach(item=>{const count=item.trackingType==="notes"?0:(item.sets||[]).filter(isWorkingSet).length;if(!count)return;getExerciseImpacts(item).forEach((credit,muscle)=>{const current=totals.get(muscle)||{muscle,sets:0,primarySets:0,secondarySets:0};const credited=count*credit;current.sets+=credited;if(credit>=1)current.primarySets+=credited;else current.secondarySets+=credited;totals.set(muscle,current);});});return[...totals.values()].sort((a,b)=>b.sets-a.sets||b.primarySets-a.primarySets||a.muscle.localeCompare(b.muscle));}
function getTopSets(session){const best=new Map();(session.exercises||[]).forEach(item=>{if(item.trackingType==="notes")return;const name=resolveSessionExerciseIdentity(item).name;(item.sets||[]).filter(isWorkingSet).forEach(set=>{const weight=Number(set.weight)||0,reps=Number(set.reps)||0;if(!weight||!reps)return;const estimatedOneRepMax=weight*(1+reps/30);if(!best.has(name)||estimatedOneRepMax>best.get(name).estimatedOneRepMax)best.set(name,{name,weight,reps,estimatedOneRepMax});});});return[...best.values()].sort((a,b)=>b.estimatedOneRepMax-a.estimatedOneRepMax);}
function findWins(session,history,stats){const wins=[],priorByExercise=new Map();history.forEach(old=>(old.exercises||[]).forEach(item=>{if(!priorByExercise.has(item.exerciseId))priorByExercise.set(item.exerciseId,[]);priorByExercise.get(item.exerciseId).push(item);}));(session.exercises||[]).forEach(item=>{if(item.trackingType==="notes")return;const current=(item.sets||[]).filter(isWorkingSet),prior=(priorByExercise.get(item.exerciseId)||[]).flatMap(old=>old.sets||[]).filter(isWorkingSet);if(!current.length||!prior.length)return;const currentWeight=Math.max(...current.map(s=>Number(s.weight)||0)),priorWeight=Math.max(...prior.map(s=>Number(s.weight)||0)),exerciseName=resolveSessionExerciseIdentity(item).name;if(currentWeight>priorWeight)wins.push({type:"WEIGHT PR",icon:"🏆",title:exerciseName,value:formatUnitMass(currentWeight,1,UNIT_KINDS.LIFTING_WEIGHT),detail:"NEW RECORD!",isNew:true});const e1rm=sets=>Math.max(...sets.filter(set=>Number(set.weight)>0&&Number(set.reps)>0).map(set=>Number(set.weight)*(1+Number(set.reps)/30)),0);const currentE1rm=e1rm(current),priorE1rm=e1rm(prior);if(priorE1rm>0&&currentE1rm>priorE1rm+0.01)wins.push({type:"ESTIMATED 1RM PR",icon:"🏆",title:exerciseName,value:formatUnitMass(currentE1rm,1,UNIT_KINDS.LIFTING_WEIGHT),detail:"NEW RECORD!",isNew:true});const currentReps=Math.max(...current.map(s=>Number(s.reps)||0)),priorReps=Math.max(...prior.map(s=>Number(s.reps)||0));if(currentReps>priorReps)wins.push({type:"REPS PR",icon:"★",title:exerciseName,value:`${currentReps} REPS`,detail:"NEW RECORD!",isNew:true});});const priorVolumes=history.map(s=>summarizeSession(s).volume).filter(v=>v>0),bestPrior=priorVolumes.length?Math.max(...priorVolumes):0;if(stats.volume>bestPrior&&bestPrior>0)wins.unshift({type:"VOLUME PR",icon:"🏆",title:"Total Workout Volume",value:formatUnitMass(stats.volume, 0, UNIT_KINDS.LIFTING_WEIGHT),detail:"NEW RECORD!",isNew:true});const sevenDayCount=countWorkoutsLast7Days(session,history);if(sevenDayCount>=2)wins.push({type:"CONSISTENCY",icon:"🔥",title:`${sevenDayCount} workouts in the last 7 days`,value:sevenDayCount>=4?"STRONG RUN":"KEEP ROLLING",detail:"Momentum matters."});const unique=wins.filter((win,index,array)=>array.findIndex(x=>`${x.type}|${x.title}`===`${win.type}|${win.title}`)===index).slice(0,5);return unique.length?unique:[{type:"SESSION WIN",icon:"⚡",title:"Workout completed",value:`${stats.workingSets} SETS`,detail:"YOU SHOWED UP."}];}
function countWorkoutsLast7Days(session,history){const anchorValue=session?.date?`${String(session.date).slice(0,10)}T12:00:00`:(session?.completedAt||Date.now()),anchor=new Date(anchorValue);if(!Number.isFinite(anchor.getTime()))return 1;const start=new Date(anchor);start.setHours(0,0,0,0);start.setDate(start.getDate()-6);const end=new Date(anchor);end.setHours(0,0,0,0);end.setDate(end.getDate()+1);return[session,...history].filter(s=>{const value=s?.date?`${String(s.date).slice(0,10)}T12:00:00`:(s?.completedAt||0),d=new Date(value);return Number.isFinite(d.getTime())&&d>=start&&d<end;}).length;}
function formatSetCreditValue(value){return formatSetCredits(value).replace(/ sets?$/i,"");}
function shareText(data){return`${data.dayName} complete: ${data.stats.workingSets} working sets, ${data.stats.totalReps} reps, ${formatUnitMass(data.stats.volume,0,UNIT_KINDS.LIFTING_WEIGHT)} total volume. ${APP_URL}`;}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=name;link.style.display="none";document.body.appendChild(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1500);}
function slug(value){return String(value||"workout").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"workout";}
function normalizeMuscle(value){const key=String(value||"").trim().toLowerCase();if(["abs","abdominals","obliques"].includes(key))return"core";if(["lats","upper back","lower back","traps"].includes(key))return"back";if(["delts","deltoids"].includes(key))return"shoulders";if(key==="rear deltoids")return"rear delts";if(key==="quadriceps")return"quads";return key;}
function closeRecap(options = {}){const sessionId = document.querySelector("[data-workout-complete-recap]")?.dataset.recapSessionId; document.querySelector("[data-workout-complete-recap]")?.remove();document.body.classList.remove("workout-recap-open");document.querySelector("#workout-session-logger")?.remove();document.querySelector('.nav-btn[data-page="workout"]')?.click(); window.dispatchEvent(new CustomEvent("levelup:workout-recap-dismissed", {detail:{sessionId, resumed:options.resumed === true}}));}
function readSessions(){try{const parsed=JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)||"[]");if(!Array.isArray(parsed))return[];const repaired=repairWorkoutSessionList(parsed);if(repaired.changed){try{localStorage.setItem(SESSION_STORAGE_KEY,JSON.stringify(repaired.sessions));}catch{ /* Repairs remain usable even when persistence is unavailable. */ }}return repaired.sessions;}catch{return[];}}
function formatDurationShort(ms){const total=Math.max(0,Math.round((Number(ms)||0)/60000));return`${total} min`;}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));}



