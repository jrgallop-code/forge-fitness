import { DETAILED_BODY_TEST, detailedBodyMarkup } from "../core/detailed-anatomy.js?v=body-test-2";
import { calculateWorkoutVolume } from "./volume-calculator.js?v=two-dumbbells-1";
import { getExerciseImpacts, formatSetCredits } from "./plan-muscle-volume.js?v=recap-muscle-credits-1";
import { getAnatomyConfig } from "../core/anatomy-profile.js?v=female-recovery-parity-1";
import { getSetBandColor, getSetBandIndex, setBandStyle, renderSetRangeLegend } from "../core/muscle-map-colors.js?v=set-spectrum-1";
import { formatMass, UNIT_KINDS } from "../core/unit-system.js?v=granular-units-1";

// ES modules loaded with different cache-busting URLs otherwise own separate
// WeakMaps. Keep ownership on the real DOM row so every caller shares it.
const LIVE_SUMMARY_STATE = Symbol.for("levelup.logger.live-summary.state");

function ownedSummary(header, sessionId) {
    const rows = [...header.querySelectorAll(".logger-live-summary")];
    const row = rows.find(candidate => {
        const state = candidate[LIVE_SUMMARY_STATE];
        return candidate.parentElement === header && state?.row === candidate &&
            state.sessionId === sessionId && candidate.contains(state.button);
    });
    return { rows, row, state: row?.[LIVE_SUMMARY_STATE] };
}

export function hasCurrentLiveWorkoutSummary(header, sessionId) {
    if (!header) return false;
    const { rows, row } = ownedSummary(header, sessionId);
    return rows.length === 1 && Boolean(row);
}
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// Exactly the completed working sets; warmups and unconfirmed planned
// values never contribute. The standard calculator handles drops and dumbbells.
export function completedWorkoutMetrics(session) {
    const exercises = (session?.exercises || []).filter(exercise => exercise.trackingType !== "notes").map(exercise => ({
        ...exercise,
        sets: (exercise.sets || []).filter(set => set.completed === true && !set.isWarmup && !set.warmup && set.type !== "warmup" &&
            (Number(set.durationSeconds)>0 || (Number(set.reps)>0 && set.weight!=null && Number(set.weight)>=0)))
    }));
    const sets = exercises.reduce((total,exercise)=>total+exercise.sets.length,0);
    const muscles = new Map();
    for (const exercise of exercises) {
        if (!exercise.sets.length || exercise.type === "cardio") continue;
        getExerciseImpacts(exercise).forEach((credit, muscle) => muscles.set(muscle,(muscles.get(muscle)||0)+credit*exercise.sets.length));
    }
    return {sets, volume:calculateWorkoutVolume({exercises}), muscles};
}
function anatomy(side) {
    const {sex,asset,regions,viewBox,imageX}=getAnatomyConfig(side);
    if(DETAILED_BODY_TEST) return detailedBodyMarkup(sex,side,"logger-live-detailed-body",`${side==="front"?"Front":"Back"} completed muscle sets`,muscle=>`data-live-muscle="${escapeHtml(muscle)}" fill-opacity="0"`);
    return `<svg viewBox="${viewBox}" aria-hidden="true" xmlns:xlink="http://www.w3.org/1999/xlink"><image href="${asset}" xlink:href="${asset}" x="${imageX}" y="0" width="960" height="1920" preserveAspectRatio="xMidYMid meet"/>${Object.entries(regions).flatMap(([group,ids])=>ids.map(id=>`<use href="${asset}#${id}" xlink:href="${asset}#${id}" data-live-muscle="${escapeHtml(group)}"/>`)).join("")}</svg>`;
}
function paintMap(root,muscles) {
    root.querySelectorAll("[data-live-muscle]").forEach(node=>{
        const sets=muscles.get(node.dataset.liveMuscle)||0;
        const color=getSetBandColor(sets);
        const detailed=node.hasAttribute("data-detailed-mask");
        // The CSS band variable tracks the theme even while the workout is open.
        const fill=detailed?`var(--set-band-${getSetBandIndex(sets)},${color})`:color;
        if(node.dataset.liveColor!==fill) {
            node.dataset.liveColor=fill;
            node.style.setProperty("fill",fill,"important");
            node.style.setProperty("stroke",detailed?"none":color,"important");
        }
        if(detailed){
            // Untrained regions retain their natural artwork. A confirmed set
            // uses the existing band, through the shared translucent layer.
            const opacity=sets>0?"1":"0";
            if(node.dataset.liveFillOpacity!==opacity){
                node.dataset.liveFillOpacity=opacity;
                node.style.setProperty("fill-opacity",opacity,"important");
            }
        }
    });
}
function updateDialog(dialog,metrics) {
    paintMap(dialog,metrics.muscles);
    const rows=[...metrics.muscles].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
    const markup=rows.map(([muscle,sets])=>`<div class="logger-live-muscle-row"><strong>${escapeHtml(muscle)}</strong><span>${formatSetCredits(sets)}</span><i><b style="${setBandStyle(sets)};width:${Math.min(100,sets/13*100)}%"></b></i></div>`).join("") || '<p>No muscle sets completed yet.</p>';
    const list=dialog.querySelector(".logger-live-breakdown");
    if(list.__markup!==markup){list.__markup=markup;list.innerHTML=markup;}
}
function openBreakdown(state) {
    if(state.dialog?.open)return;
    const dialog=document.createElement("dialog");
    dialog.className="logger-live-muscle-dialog";
    dialog.setAttribute("aria-label","Sets per muscle group");
    dialog.innerHTML=`<header><h2>Sets per muscle group</h2><button type="button" class="logger-live-close" aria-label="Close">×</button></header><div class="logger-live-anatomy-pair">${anatomy("front")}${anatomy("back")}</div>${renderSetRangeLegend()}<div class="logger-live-breakdown"></div>`;
    document.body.append(dialog);
    state.dialog=dialog;
    updateDialog(dialog,state.metrics);
    dialog.querySelector(".logger-live-close").addEventListener("click",()=>dialog.close());
    dialog.addEventListener("close",()=>{dialog.remove();state.dialog=null;state.button.focus();},{once:true});
    dialog.showModal();
}

export function refreshLiveWorkoutSummary(logger,session=logger?.__levelUpSession) {
    if(!logger||!session||logger.dataset.editingSessionId)return;
    const header=logger.querySelector(".logger-compact-workout-header");
    if(!header)return;
    const existing=ownedSummary(header, session.id);
    let state=existing.state;
    // Remove orphaned/cloned or duplicate summaries, even when the set
    // fingerprint has not changed. A DOM clone carries markup but not state.
    for(const row of existing.rows){
        if(row===existing.row)continue;
        const stale=row[LIVE_SUMMARY_STATE];
        if(stale?.dialog?.open)stale.dialog.close();
        row.remove();
    }
    if(!state){
        const row=document.createElement("div");
        row.className="logger-live-summary";
        row.innerHTML=`<div class="logger-live-metric"><small>Volume</small><strong data-live-volume>0</strong></div><div class="logger-live-metric"><small>Sets completed</small><strong data-live-sets>0</strong></div><button type="button" class="logger-live-map-button" aria-label="Show sets per muscle group">${anatomy("front")}${anatomy("back")}</button>`;
        header.append(row);
        state={row,button:row.querySelector("button"),sessionId:session.id,metrics:null,key:null,dialog:null};
        state.button.addEventListener("click",()=>openBreakdown(state));
        row[LIVE_SUMMARY_STATE]=state;
    }
    // Fingerprint the logged values only, so clock/rest updates do not repaint.
    const key=JSON.stringify([session.id, ...((session.exercises||[]).map(e=>[e.exerciseId,e.trackingType,e.type,e.muscleGroup,(e.sets||[]).filter(s=>s.completed===true).map(s=>[s.weight,s.reps,s.durationSeconds,s.isWarmup,s.warmup,s.type,s.dropSets])]))]);
    if(key===state.key)return;
    state.key=key;
    const metrics=completedWorkoutMetrics(session);
    state.metrics=metrics;
    const volume=state.row.querySelector("[data-live-volume]"),sets=state.row.querySelector("[data-live-sets]");
    const value=formatMass(metrics.volume,0,UNIT_KINDS.LIFTING_WEIGHT);
    if(volume.textContent!==value)volume.textContent=value;
    if(sets.textContent!==String(metrics.sets))sets.textContent=String(metrics.sets);
    paintMap(state.row,metrics.muscles);
    if(state.dialog?.open)updateDialog(state.dialog,metrics);
}
