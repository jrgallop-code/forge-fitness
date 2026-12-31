import { DETAILED_BODY_TEST, detailedBodyMarkup } from "../core/detailed-anatomy.js?v=body-test-1";
import { isSimulatedLocked, renderLockedFeature, openProPreview, applyGlassLock, mountInlineProOverlay } from "../core/membership-simulator.js";
import { installProgressExercisePicker } from "./exercise-progress-v2.js?v=weight-reps-progress-1";
import { measureProgress, perfStart, perfEnd } from "./progress-diagnostics.js";
import { collectMuscleStrength, muscleStrengthRange } from "./muscle-strength-model.js?v=muscle-strength-3";
import { drawStrengthIndexChart } from "./strength-index-chart-renderer.js?v=analytics-summary-polish-1";
import { isStaticHold } from "../workouts/static-holds.js";
import { renderSetRangeLegend, setBandStyle, getSetBandColor } from "../core/muscle-map-colors.js?v=set-spectrum-1";
import { getExerciseById } from "../workouts/exercise-library.js";
import { createGeneratedExerciseGuide } from "../workouts/exercise-guide-generator.js?v=full-library-guides-1";
import { getAnatomyConfig } from "../core/anatomy-profile.js?v=female-recovery-parity-1";

const SESSION_STORAGE_KEY = "forge_workout_sessions";
const TARGET_GREEN = "#45cb75";
const NORMALIZATION_SETS = 12;
const SECONDARY_SET_CREDIT = 0.5;
const FRONT_ASSET = "assets/recovery/front-view.svg?v=recovery-front-vector-2";
const BACK_ASSET = "assets/recovery/back-view.svg?v=recovery-back-vector-1";

const FRONT_REGIONS = {
    Shoulders: ["muscle_front_009", "muscle_front_010"],
    Chest: ["muscle_front_011", "muscle_front_012"],
    Biceps: ["muscle_front_015", "muscle_front_016"],
    Triceps: ["muscle_front_013", "muscle_front_014"],
    Forearms: [
        "muscle_front_033", "muscle_front_034", "muscle_front_037",
        "muscle_front_038", "muscle_front_041", "muscle_front_042"
    ],
    Back: ["muscle_front_007", "muscle_front_008"],
    Core: [
        "muscle_front_017", "muscle_front_018", "muscle_front_019", "muscle_front_020",
        "muscle_front_021", "muscle_front_022", "muscle_front_023", "muscle_front_024",
        "muscle_front_025", "muscle_front_026", "muscle_front_027", "muscle_front_028",
        "muscle_front_029", "muscle_front_030", "muscle_front_031", "muscle_front_032",
        "muscle_front_035", "muscle_front_036", "muscle_front_039", "muscle_front_040",
        "muscle_front_043", "muscle_front_044", "muscle_front_045", "muscle_front_046"
    ],
    Adductors: [
        "muscle_front_047", "muscle_front_048", "muscle_front_065", "muscle_front_066"
    ],
    Quads: [
        "muscle_front_049", "muscle_front_050", "muscle_front_051", "muscle_front_052",
        "muscle_front_067", "muscle_front_068", "muscle_front_069", "muscle_front_070"
    ],
    Calves: [
        "muscle_front_073", "muscle_front_074", "muscle_front_075", "muscle_front_076",
        "muscle_front_077", "muscle_front_078", "muscle_front_079", "muscle_front_080"
    ]
};

const BACK_REGIONS = {
    "Rear Delts": ["muscle_back_016", "muscle_back_017"],
    Back: [
        "muscle_back_003", "muscle_back_004",
        "muscle_back_012", "muscle_back_013", "muscle_back_020", "muscle_back_021",
        "muscle_back_022", "muscle_back_023", "muscle_back_028", "muscle_back_029",
        "muscle_back_050", "muscle_back_051", "muscle_back_074", "muscle_back_075"
    ],
    Triceps: [
        "muscle_back_024", "muscle_back_025", "muscle_back_034",
        "muscle_back_035", "muscle_back_040", "muscle_back_041"
    ],
    Forearms: [
        "muscle_back_056", "muscle_back_057", "muscle_back_064", "muscle_back_065",
        "muscle_back_068", "muscle_back_069", "muscle_back_070", "muscle_back_071"
    ],
    Glutes: ["muscle_back_078", "muscle_back_079", "muscle_back_080", "muscle_back_081"],
    Hamstrings: [
        "muscle_back_096", "muscle_back_097", "muscle_back_113", "muscle_back_114",
        "muscle_back_118", "muscle_back_119", "muscle_back_120", "muscle_back_121",
        "muscle_back_126", "muscle_back_127"
    ],
    Calves: [
        "muscle_back_134", "muscle_back_135", "muscle_back_136", "muscle_back_137",
        "muscle_back_140", "muscle_back_141", "muscle_back_142", "muscle_back_143",
        "muscle_back_148", "muscle_back_149"
    ]
};

function normalizeMuscle(value) {
    const text = String(value || "").trim();
    if (!text || /cardio|other/i.test(text)) return "";

    const aliases = {
        Quadriceps: "Quads",
        Hamstring: "Hamstrings",
        Shoulder: "Shoulders",
        Glute: "Glutes",
        Calf: "Calves",
        Forearm: "Forearms",
        "Front Delts": "Shoulders",
        "Side Delts": "Shoulders",
        Lats: "Back",
        "Upper Back": "Back",
        "Spinal Erectors": "Back",
        "Rectus Abdominis": "Core",
        Obliques: "Core",
        "Deep Core": "Core",
        Abs: "Core",
        Abdominals: "Core"
    };

    return aliases[text] || text;
}

function getExerciseImpacts(exercise) {
    const definition = getExerciseById(exercise?.exerciseId || exercise?.id);
    let primary = [];
    let secondary = [];

    try {
        const guide = definition ? createGeneratedExerciseGuide(definition) : null;
        primary = Array.isArray(guide?.primary) ? guide.primary : [];
        secondary = Array.isArray(guide?.secondary) ? guide.secondary : [];
    }
    catch {
        primary = [];
        secondary = [];
    }

    if (!primary.length && !secondary.length) {
        const fallback = normalizeMuscle(definition?.muscleGroup || exercise?.muscleGroup);
        return fallback ? new Map([[fallback, 1]]) : new Map();
    }

    const impacts = new Map();
    secondary.forEach(muscle => {
        const group = normalizeMuscle(muscle);
        if (group) impacts.set(group, SECONDARY_SET_CREDIT);
    });
    primary.forEach(muscle => {
        const group = normalizeMuscle(muscle);
        if (group) impacts.set(group, 1);
    });
    return impacts;
}

function completedSetCount(exercise) {
    if (!Array.isArray(exercise?.sets)) return 0;
    return exercise.sets.filter(set => Number(set?.reps) > 0 || set?.completed === true).length;
}

function getSessions() {
    try {
        const parsed = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || "[]");
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}

function localDateValue(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function shiftDate(dateValue, days) {
    const date = new Date(`${dateValue}T12:00:00`);
    date.setDate(date.getDate() + days);
    return localDateValue(date);
}

function getLastSevenDayVolume() {
    const endDate = localDateValue();
    const startDate = shiftDate(endDate, -6);
    const volume = new Map();

    getSessions().forEach(session => {
        const date = String(session?.date || "");
        if (!date || date < startDate || date > endDate) return;

        (session.exercises || []).forEach(exercise => {
            const sets = completedSetCount(exercise);
            if (!sets) return;

            getExerciseImpacts(exercise).forEach((credit, muscle) => {
                volume.set(muscle, (volume.get(muscle) || 0) + sets * credit);
            });
        });
    });

    return { startDate, endDate, volume };
}

function anatomyMarkup(side) {
    const front = side === "front";
    if (DETAILED_BODY_TEST) {
        const label = front ? "Front" : "Back";
        return `<figure class="seven-day-volume-figure">${detailedBodyMarkup(getAnatomyConfig(side).sex,side,"seven-day-volume-anatomy",label+" muscle volume",(muscle)=>`data-seven-day-muscle="${escapeHtml(muscle)}" class="seven-day-volume-muscle" fill-opacity="0"`)}<figcaption>${label}</figcaption></figure>`;
    }
    const { asset, regions, viewBox, imageX } = getAnatomyConfig(side);

    const overlays = Object.entries(regions).flatMap(([muscle, ids]) =>
        ids.map(id => {
            const href = `${asset}#${id}`;
            return `<use href="${href}" xlink:href="${href}" data-seven-day-muscle="${escapeHtml(muscle)}" class="seven-day-volume-muscle"/>`;
        })
    ).join("");

    return `
        <figure class="seven-day-volume-figure">
            <svg class="seven-day-volume-anatomy" viewBox="${viewBox}" role="img" aria-label="${front ? "Front" : "Back"} muscle volume in the last seven days" xmlns:xlink="http://www.w3.org/1999/xlink">
                <image href="${asset}" xlink:href="${asset}" x="${imageX}" y="0" width="960" height="1920" preserveAspectRatio="xMidYMid meet"/>
                ${overlays}
            </svg>
            <figcaption>${front ? "Front" : "Back"}</figcaption>
        </figure>
    `;
}

function renderSevenDayVolume() {
    return measureProgress("renderSevenDayVolume", () => renderSevenDayVolumeMeasured());
}

function renderSevenDayVolumeMeasured() {
    const root = document.querySelector("[data-seven-day-volume-root]");
    if (!root || root.closest?.("[hidden]")) return;

    const key = `${localDateValue()}|${getAnatomyConfig("front").sex}|${localStorage.getItem(SESSION_STORAGE_KEY) || "[]"}`;
    if (root.__sevenDayVolumeKey === key) return;
    const { startDate, endDate, volume } = getLastSevenDayVolume();
    const entries = [...volume.entries()]
        .filter(([, sets]) => sets > 0)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

    root.innerHTML = `
        <div class="seven-day-volume-heading">
            <div>
                <h4>Sets per Muscle Group</h4>
                <p>Last 7 days</p>
            </div>
            <strong class="seven-day-volume-window">${escapeHtml(formatDateWindow(startDate, endDate))}</strong>
        </div>

        <div class="seven-day-volume-map-card">
            <div class="seven-day-volume-bodies">
                ${anatomyMarkup("front")}
                ${anatomyMarkup("back")}
            </div>
            ${renderSetRangeLegend()}
            
        </div>

        <div class="seven-day-volume-breakdown">
            <div class="seven-day-volume-breakdown-heading">
                <h4>Sets by Muscle</h4>
                <span>Primary 1.0 · Secondary 0.5</span>
            </div>
            ${entries.length ? entries.map(([muscle, sets]) => renderVolumeRow(muscle, sets)).join("") : '<p class="empty-state">Complete working sets to populate your 7-day muscle map.</p>'}
        </div>
    `;

    root.querySelectorAll("[data-seven-day-muscle]").forEach(node => {
        const sets = volume.get(node.dataset.sevenDayMuscle) || 0;
        const intensity = Math.max(0, Math.min(1, sets / NORMALIZATION_SETS));
        node.style.setProperty("--seven-day-volume-fill", TARGET_GREEN);
        node.style.setProperty("--seven-day-volume-intensity", String(intensity));
        node.dataset.completedSets = formatSets(sets);
        node.style.setProperty("fill", getSetBandColor(sets), "important");
        node.style.setProperty("fill-opacity", sets > 0 ? "1" : "0", "important");
        node.style.setProperty("stroke-opacity", sets > 0 ? "1" : "0", "important");
    });
    if (isSimulatedLocked()) applyGlassLock(root,"Sets per week");
    root.__sevenDayVolumeKey = key;
}

function renderVolumeRow(muscle, sets) {
    const intensity = Math.max(0, Math.min(1, sets / NORMALIZATION_SETS));
    return `
        <div class="seven-day-volume-row">
            <div class="seven-day-volume-row-top">
                <strong>${escapeHtml(muscle)}</strong>
                <span>${escapeHtml(formatSets(sets))} sets</span>
            </div>
            <div class="seven-day-volume-track" aria-hidden="true">
                <div class="seven-day-volume-fill" style="${setBandStyle(sets)};width:${(intensity * 100).toFixed(1)}%"></div>
            </div>
        </div>
    `;
}

function formatSets(value) {
    const rounded = Math.round(Number(value) * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function formatDateWindow(startDate, endDate) {
    const start = new Date(`${startDate}T12:00:00`);
    const end = new Date(`${endDate}T12:00:00`);
    const startMonth = start.toLocaleDateString(undefined, { month: "short" });
    const endMonth = end.toLocaleDateString(undefined, { month: "short" });
    if (startMonth === endMonth) return `${startMonth} ${start.getDate()}–${end.getDate()}`;
    return `${startMonth} ${start.getDate()}–${endMonth} ${end.getDate()}`;
}

function createSharedNav() {
    const nav = document.createElement("div");
    nav.className = "muscle-overview-shell";
    nav.dataset.muscleOverviewReady = "true";
    nav.dataset.muscleMode = "volume";
    nav.hidden = true;
    nav.innerHTML = `
        <div class="muscle-overview-toggle" role="tablist" aria-label="Muscle overview mode">
            <button class="active" type="button" role="tab" aria-selected="true" data-muscle-overview-mode="volume">7-Day Volume</button>
            <button type="button" role="tab" aria-selected="false" data-muscle-overview-mode="recovery">Recovery</button>
            <button type="button" role="tab" aria-selected="false" data-muscle-overview-mode="strength">Strength</button>
        </div>
    `;
    return nav;
}

function createVolumeContent() {
    const content = document.createElement("div");
    content.className = "muscle-overview-volume-content";
    content.dataset.muscleOverviewVolumeContent = "true";
    content.innerHTML = `
        <div class="muscle-volume-range-toolbar">
            <span>Timeframe</span>
            <div data-volume-range-slot></div>
        </div>
        <div data-seven-day-volume-root></div>
        <div class="muscle-overview-more-heading">
            <h4>More Volume Analytics</h4>
        </div>
    `;
    return content;
}

function ensureVolumeContentFirst(trainingView, volumeContent) {
    if (!trainingView?.isConnected || !volumeContent?.isConnected) return;
    if (trainingView.firstElementChild !== volumeContent) trainingView.prepend(volumeContent);
}

function refreshRecoveryEnhancers() {
    window.dispatchEvent(new Event("focus"));
    window.dispatchEvent(new Event("resize"));
}

function setMode(nav, trainingView, recoveryView, volumeContent, mode) {
    if (!nav || !trainingView || !recoveryView) return;
    const nextMode = mode === "strength" ? "strength" : mode === "recovery" ? "recovery" : "volume";
    nav.dataset.muscleMode = nextMode;
    nav.hidden = false;

    nav.querySelectorAll("[data-muscle-overview-mode]").forEach(button => {
        const active = button.dataset.muscleOverviewMode === nextMode;
        button.classList.toggle("active", active);
        button.setAttribute("aria-selected", active ? "true" : "false");
    });

    trainingView.hidden = nextMode !== "volume";
    recoveryView.hidden = nextMode !== "recovery";
    let strength = nav.parentElement.querySelector(":scope > [data-muscle-strength-panel]");
    if (!strength) { strength=document.createElement("section");strength.dataset.muscleStrengthPanel="true";nav.insertAdjacentElement("afterend",strength); }
    strength.hidden=nextMode!=="strength";
    if(nextMode==="strength") { renderMuscleStrength(strength); if ((typeof isSimulatedLocked === "function" && isSimulatedLocked())) mountInlineProOverlay(strength.querySelector("[data-strength-anatomy-overview]"),"Muscle strength details"); }

    if (nextMode === "volume") {
        ensureVolumeContentFirst(trainingView, volumeContent);
        renderSevenDayVolume();
    }
    else if(nextMode==="recovery") {
        refreshRecoveryEnhancers();
        if ((typeof isSimulatedLocked === "function" && isSimulatedLocked())) { mountInlineProOverlay(recoveryView,"Muscle recovery"); requestAnimationFrame(()=>{if(recoveryView.isConnected&&!recoveryView.hidden&&isSimulatedLocked())mountInlineProOverlay(recoveryView,"Muscle recovery");}); }
    }
}

function hideSharedNav(nav) {
    if (nav) { nav.hidden = true; const panel=nav.parentElement.querySelector(":scope > [data-muscle-strength-panel]");if(panel)panel.hidden=true; }
}

function enhanceMuscleOverview(requestedMode) {
    return measureProgress("enhanceMuscleOverview", () => enhanceMuscleOverviewMeasured(requestedMode));
}

function enhanceMuscleOverviewMeasured(requestedMode) {
    const lifting = document.getElementById("lifting-progress");
    const tabs = lifting?.querySelector(".training-progress-tabs");
    const trainingView = lifting?.querySelector('.training-progress-view[data-view="training"]');
    const trainingTab = tabs?.querySelector('.training-progress-tab[data-view="training"]');
    const recoveryView = lifting?.querySelector('.training-progress-view[data-view="recovery"]');
    const recoveryTab = tabs?.querySelector('.training-progress-tab[data-view="recovery"]');
    if (!lifting || lifting.hidden || !tabs || !trainingView || !trainingTab || !recoveryView) return;

    trainingTab.textContent = "Muscles";
    recoveryTab?.remove();

    let nav = lifting.querySelector(":scope > .muscle-overview-shell");
    if (!nav) {
        nav = createSharedNav();
        tabs.insertAdjacentElement("afterend", nav);
    }

    let volumeContent = trainingView.querySelector(":scope > [data-muscle-overview-volume-content]");
    if (!volumeContent) {
        volumeContent = createVolumeContent();
        trainingView.prepend(volumeContent);

        new MutationObserver(() => ensureVolumeContentFirst(trainingView, volumeContent))
            .observe(trainingView, { childList: true });
    }

    if (nav.dataset.muscleOverviewBound !== "true") {
        nav.dataset.muscleOverviewBound = "true";
        nav.querySelectorAll("[data-muscle-overview-mode]").forEach(button => {
            button.addEventListener("click", () => {
                setMode(nav, trainingView, recoveryView, volumeContent, button.dataset.muscleOverviewMode);
            });
        });
    }

    const activeTab = tabs.querySelector(".training-progress-tab.active")?.dataset.view;
    if (activeTab === "training") {
        setMode(nav, trainingView, recoveryView, volumeContent, typeof requestedMode === "string" ? requestedMode : nav.dataset.muscleMode || "volume");
    }
    else {
        hideSharedNav(nav);
    }

    // setMode already renders the selected volume map.
}

let enhancementQueued = false;
function queueEnhancement() {
    if (enhancementQueued) return;
    enhancementQueued = true;
    requestAnimationFrame(() => {
        enhancementQueued = false;
        enhanceMuscleOverview();
    });
}

// The router calls this before revealing a dashboard muscle destination.
export function initializeMuscleOverviewDestination(mode) {
    document.querySelectorAll(".progress-tab").forEach(button => button.classList.toggle("active", button.id === "lifting-tab"));
    for (const id of ["weight-progress", "calorie-progress", "cardio-progress", "photo-log-progress"]) {
        const panel = document.getElementById(id);
        if (panel) panel.hidden = true;
    }
    const lifting = document.getElementById("lifting-progress");
    if (!lifting) return null;
    lifting.hidden = false;
    lifting.querySelectorAll(".training-progress-tab").forEach(button => button.classList.toggle("active", button.dataset.view === "training"));
    lifting.querySelectorAll(".training-progress-view").forEach(panel => panel.hidden = panel.dataset.view !== "training");
    enhanceMuscleOverview(mode === "recovery" ? "recovery" : "volume");
    return lifting.querySelector(":scope > .muscle-overview-shell");
}

document.addEventListener("click", event => {
    const tab = event.target.closest?.(".training-progress-tab");
    if (tab) {
        window.setTimeout(() => {
            enhanceMuscleOverview();
            const lifting = document.getElementById("lifting-progress");
            const nav = lifting?.querySelector(":scope > .muscle-overview-shell");
            const trainingView = lifting?.querySelector('.training-progress-view[data-view="training"]');
            const recoveryView = lifting?.querySelector('.training-progress-view[data-view="recovery"]');
            const volumeContent = trainingView?.querySelector(":scope > [data-muscle-overview-volume-content]");

            if (tab.dataset.view === "training" && nav && trainingView && recoveryView && volumeContent) {
                setMode(nav, trainingView, recoveryView, volumeContent, nav.dataset.muscleMode || "volume");
                requestAnimationFrame(() => requestAnimationFrame(() => ensureVolumeContentFirst(trainingView, volumeContent)));
            }
            else {
                hideSharedNav(nav);
            }
        }, 0);
        return;
    }

    if (event.target.closest?.("#lifting-tab")) {
        window.setTimeout(enhanceMuscleOverview, 0);
        return;
    }

    if (event.target.closest?.("#load-training-demo, #remove-training-demo")) {
        window.setTimeout(renderSevenDayVolume, 0);
    }
});

const contentRoot = document.getElementById("content");
if (contentRoot) {
    // Progress routing replaces #content's direct child. Observe only that level so
    // the muscle map's own DOM updates cannot retrigger setup in a loop.
    new MutationObserver(queueEnhancement).observe(contentRoot, { childList: true });
}

window.addEventListener("levelup:workout-completed", renderSevenDayVolume);
window.addEventListener("levelup:profile-updated", renderSevenDayVolume);
window.addEventListener("storage", event => {
    if (event.key === SESSION_STORAGE_KEY) renderSevenDayVolume();
});

queueEnhancement();

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

const strengthSvgCache=new Map();
function loadStrengthSvg(asset) {
 if (!strengthSvgCache.has(asset)) {
  const pending = fetch(asset).then(r => {
   if (!r.ok) throw Error("anatomy unavailable");
   return r.text();
  }).then(markup => new DOMParser().parseFromString(markup, "image/svg+xml"));
  strengthSvgCache.set(asset, pending);
  pending.catch(() => { if (strengthSvgCache.get(asset) === pending) strengthSvgCache.delete(asset); });
 }
 return strengthSvgCache.get(asset);
}
function warmStrengthAssets() {
 if (DETAILED_BODY_TEST) return;
 for (const side of ["front", "back"]) void loadStrengthSvg(getAnatomyConfig(side).asset).catch(() => {});
}
function scheduleStrengthWarmup() {
 if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(warmStrengthAssets, { timeout: 3000 });
 else window.setTimeout(warmStrengthAssets, 1000);
}

const strengthRasterCache = new Map();
// WKWebView must not repaint thousands of anatomy paths on each scroll frame.
// Preserve the vector source, but flatten the finished, noninteractive map.
async function flattenStrengthAnatomy(host, doc, root, key, side) {
 const started=perfStart();
 try { return await flattenStrengthAnatomyMeasured(host, doc, root, key, side); } finally { perfEnd("flattenStrengthAnatomy (elapsed)",started); }
}
async function flattenStrengthAnatomyMeasured(host, doc, root, key, side) {
 if (!document.documentElement.classList.contains("levelup-native-ios")) return;
 const cacheKey = key + "|" + side;
 let pending = strengthRasterCache.get(cacheKey);
 if (!pending) {
  const clone = host.cloneNode(true);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const base = clone.querySelector("image");
  if (!base) return;
  const source = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(doc.documentElement));
  base.setAttribute("href", source);
  base.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", source);
  // Unresolved external references cannot be safely rasterized.
  if (clone.querySelector("use")) return;
  const vb = host.viewBox.baseVal;
  const width = 600, height = Math.round(width * vb.height / vb.width);
  if (!Number.isFinite(height) || height < 1 || height > 2400) return;
  clone.setAttribute("width", String(width)); clone.setAttribute("height", String(height));
  const serialized = new XMLSerializer().serializeToString(clone);
  pending = (async () => {
   const image = new Image();
   image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(serialized);
   await image.decode();
   const canvas = document.createElement("canvas");
   canvas.width = width; canvas.height = height;
   canvas.getContext("2d").drawImage(image, 0, 0, width, height);
   return canvas.toDataURL("image/png");
  })();
  strengthRasterCache.set(cacheKey, pending);
  while (strengthRasterCache.size > 6) strengthRasterCache.delete(strengthRasterCache.keys().next().value);
 }
 try {
  const src = await pending;
  if (!host.isConnected || root.__strengthMapKey !== key) return;
  const img = new Image();
  img.className = host.getAttribute("class");
  img.alt = host.getAttribute("aria-label") || "Muscle strength change";
  img.src = src;
  await img.decode();
  if (host.isConnected && root.__strengthMapKey === key) host.replaceWith(img);
 } catch { strengthRasterCache.delete(cacheKey); }
}

async function paintStrengthAnatomy(root, groups, key) {
 const started=perfStart();
 try { return await paintStrengthAnatomyMeasured(root, groups, key); } finally { perfEnd("paintStrengthAnatomy (elapsed)",started); }
}
async function paintStrengthAnatomyMeasured(root, groups, key) {
 const theme=getComputedStyle(document.documentElement);
 const color=(token,fallback)=>theme.getPropertyValue(token).trim()||fallback;
 const palette={up:color("--success","#22c55e"),down:color("--danger","#ef4444"),stable:color("--accent","#909962"),old:color("--muted","#858793")};
 if (DETAILED_BODY_TEST) {
  // Inline bitmap + a few dozen masks: no external SVG parsing/rasterization.
  if(root.__strengthMapKey!==key)return;
  for(const node of root.querySelectorAll(".levelup-detailed-anatomy [data-seven-day-muscle]")){
   const name=node.dataset.sevenDayMuscle,group=groups.find(g=>g.name===name);
   node.removeAttribute("data-seven-day-muscle");
   node.setAttribute("data-strength-muscle",name);
   const fill=group?.change==null||group.stale?palette.old:group.change>3?palette.up:group.change< -3?palette.down:palette.stable;
   node.style.setProperty("fill",fill,"important");
   node.style.setProperty("fill-opacity",group?.change==null?"0":group.stale?".8":"1","important");
   node.style.setProperty("stroke","none","important");
  }
  return;
 }
 await Promise.all(["front","back"].map(async side=>{
  const config=getAnatomyConfig(side);
  try {
   const doc=await loadStrengthSvg(config.asset);
   if(root.__strengthMapKey!==key)return;
   const host=root.querySelectorAll(".seven-day-volume-anatomy")[side==="front"?0:1];
   if(!host)return;
   for(const node of host.querySelectorAll("[data-seven-day-muscle]")){
    const group=groups.find(g=>g.name===node.dataset.sevenDayMuscle);
    if(!group||group.change==null){node.remove();continue;}
    const id=(node.getAttribute("href")||"").split("#").at(-1);
    const source=doc.getElementById(id);
    if(!source)continue;
    const shape=document.importNode(source,true);
    shape.removeAttribute("id");
    const fill=group.stale?palette.old:group.change>3?palette.up:group.change< -3?palette.down:palette.stable;
    for(const item of [shape,...shape.querySelectorAll("*")]){
     item.removeAttribute("id");item.style.setProperty("fill",fill,"important");
     item.style.setProperty("fill-opacity","1","important");
     item.style.setProperty("stroke","none","important");
    }
    shape.setAttribute("data-strength-muscle",group.name);
    shape.style.setProperty("opacity",group.stale?".55":".9","important");
    node.replaceWith(shape);
   }
   void flattenStrengthAnatomy(host, doc, root, key, side);
  } catch { /* Keep the original anatomy visible if enhancement fails. */ }
 }));
}
let strengthCacheRaw, strengthTracks=[], strengthRange="all", strengthSelected="";
try {
 const saved=JSON.parse(localStorage.getItem("level_up_strength_selection_v1")||"null");
 if(["30","90","180","365","all"].includes(saved?.range))strengthRange=saved.range;
 if(typeof saved?.muscle==="string")strengthSelected=saved.muscle;
} catch {}
function saveStrengthSelection(){
 try{localStorage.setItem("level_up_strength_selection_v1",JSON.stringify({range:strengthRange,muscle:strengthSelected}));}catch{}
}
const strengthRangeCache = new Map();
const STRENGTH_CACHE_VERSION = "strength-derived-v2";
async function strengthHistoryDigest(raw) {
 if(!globalThis.crypto?.subtle) return null;
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(raw));
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
}
let strengthWarmupPending = false;
let strengthCacheWrite = Promise.resolve();
function strengthCacheRequest() {
 return new URL("./__local_strength_analytics_cache__", document.baseURI).href;
}
function ensureStrengthTracks(raw) {
 if(raw === strengthCacheRaw) return;
 strengthTracks=collectMuscleStrength(getSessions(),ex=>{
   const definition=getExerciseById(ex.exerciseId);
   if(/bodyweight|assisted/i.test(String(definition?.equipment||ex.equipment||"")) || isStaticHold(ex))return null;
   const groups=[...getExerciseImpacts(ex)].filter(([,credit])=>credit===1).map(([name])=>name);
   return {name:definition?.name||ex.name||ex.exerciseName||ex.exerciseId,groups};
 });
 strengthCacheRaw=raw;
 strengthRangeCache.clear();
}
function cachedStrengthRange(start,end) {
 const key=start+"|"+end;
 if(!strengthRangeCache.has(key)) {
  strengthRangeCache.set(key,muscleStrengthRange(strengthTracks,start,end));
  while(strengthRangeCache.size>5) strengthRangeCache.delete(strengthRangeCache.keys().next().value);
 }
 return strengthRangeCache.get(key);
}
async function warmStrengthAnalytics() {
 const raw=localStorage.getItem(SESSION_STORAGE_KEY)||"[]";
 if(raw===strengthCacheRaw && strengthRangeCache.size) return;
 const end=localDateValue(), rangeKey="0000-01-01|"+end;
 let digest=null;
 // Only derived analytics are persisted; never duplicate raw workout records.
 try {
  if(globalThis.caches) {
   digest=await strengthHistoryDigest(raw);
   if(digest && strengthCacheRaw!==raw) {
    const cache=await caches.open(STRENGTH_CACHE_VERSION);
    const response=await cache.match(strengthCacheRequest());
    if(response) {
     const saved=await response.json();
     if(saved.version===STRENGTH_CACHE_VERSION && saved.digest===digest &&
        raw===(localStorage.getItem(SESSION_STORAGE_KEY)||"[]") &&
        Array.isArray(saved.tracks) && saved.tracks.every(t=>Array.isArray(t.records)&&Array.isArray(t.groups))) {
      strengthTracks=saved.tracks;
      strengthCacheRaw=raw;
      strengthRangeCache.clear();
      if(saved.end===end && Array.isArray(saved.groups)) strengthRangeCache.set(rangeKey,saved.groups);
      if(strengthRangeCache.has(rangeKey)) return;
     }
    }
   }
  }
 } catch {}
 if(raw!==(localStorage.getItem(SESSION_STORAGE_KEY)||"[]")) return;
 ensureStrengthTracks(raw);
 const groups=cachedStrengthRange("0000-01-01",end);
 const tracks=strengthTracks;
 strengthCacheWrite=strengthCacheWrite.catch(()=>{}).then(async()=>{
  try {
   if(!digest || !globalThis.caches || raw!==(localStorage.getItem(SESSION_STORAGE_KEY)||"[]")) return;
   const cache=await caches.open(STRENGTH_CACHE_VERSION);
   if(raw!==(localStorage.getItem(SESSION_STORAGE_KEY)||"[]")) return;
   await cache.put(strengthCacheRequest(),new Response(JSON.stringify({version:STRENGTH_CACHE_VERSION,digest,tracks,end,groups}),{headers:{"Content-Type":"application/json"}}));
  } catch {}
 });
}
function queueStrengthAnalyticsWarmup() {
 if(strengthWarmupPending)return;
 strengthWarmupPending=true;
 const run=()=>{strengthWarmupPending=false;void warmStrengthAnalytics().catch(()=>{});};
 if(typeof window.requestIdleCallback==="function")window.requestIdleCallback(run,{timeout:4000});
 else window.setTimeout(run,1200);
}
function renderMuscleStrength(root) {
    return measureProgress("renderMuscleStrength", () => renderMuscleStrengthMeasured(root));
}

function renderMuscleStrengthMeasured(root) {
 const raw=localStorage.getItem(SESSION_STORAGE_KEY)||"[]";
 ensureStrengthTracks(raw);
 const end=localDateValue(),start=strengthRange==="all"?"0000-01-01":shiftDate(end,1-Number(strengthRange));
 const mapKey=[raw,strengthRange,getAnatomyConfig("front").sex,document.documentElement.getAttribute("data-theme"),end].join("|");
 const groups=cachedStrengthRange(start,end);
 const valid=groups.filter(g=>g.change!==null);
 const names=[...new Set([...Object.keys(getAnatomyConfig("front").regions),...Object.keys(getAnatomyConfig("back").regions),...groups.map(g=>g.name)])].sort();
 if(!names.includes(strengthSelected)) strengthSelected=valid[0]?.name||names[0]||"";
 const signed=v=>v==null?"—":(v>0?"+":"")+v.toFixed(1)+"%";
 const tone=v=>v==null?"var(--muted)":v>3?"var(--success-text)":v< -3?"var(--danger-text)":"var(--text)";
 const configKey=mapKey+"|"+strengthSelected;
 if(root.__strengthKey===configKey && root.querySelector("[data-strength-detail]"))return;
 if(root.__strengthMapKey!==mapKey || !root.querySelector("[data-strength-detail]")){
  root.innerHTML=`<div class="analytics-card muscle-strength-card muscle-strength-controls"><div class="muscle-strength-toolbar"><h4>Muscle Strength</h4>
  <div><select aria-label="Muscle strength timeframe" data-strength-range>${[["30","1 month"],["90","3 months"],["180","6 months"],["365","1 year"],["all","All time"]].map(([v,l])=>`<option value="${v}" ${v===strengthRange?"selected":""}>${l}</option>`).join("")}</select></div></div>
  <div class="muscle-strength-picker"><select id="muscle-strength-group-select" aria-label="Muscle group" data-strength-group-picker>${names.map(name=>{const g=groups.find(x=>x.name===name);return `<option value="${escapeHtml(name)}" ${name===strengthSelected?"selected":""}>${escapeHtml(name)} · ${signed(g?.change)}${g?.stale?" · older":""}</option>`;}).join("")}</select></div>
  </div><div class="analytics-card muscle-strength-card" data-strength-detail></div>
  <div class="analytics-card muscle-strength-card muscle-strength-map-card" data-strength-anatomy-overview>
  <div class="muscle-strength-summary"><div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 17 6-6 4 4 8-9m-6 0h6v6"/></svg><span><strong>${valid.filter(g=>g.change>3&&!g.stale).length}/${valid.filter(g=>!g.stale).length}</strong> recent muscle groups improving</span></div><div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/></svg><span><strong>${strengthTracks.length}</strong> historical exercise &amp; machine tracks analyzed</span></div></div>
  <div data-strength-anatomy-host></div><p class="analytics-note">Green: improving · Blue: stable · Red: declining · Grey: older or insufficient data</p></div>`;
  root.__strengthMapKey=mapKey;
  root.__strengthGroups=groups;
  const select=root.querySelector("[data-strength-group-picker]");
  select.onchange=()=>{strengthSelected=select.value;saveStrengthSelection();renderMuscleStrength(root);};
  installProgressExercisePicker(select,{muscleGroups:true});
  root.querySelector("[data-strength-range]").onchange=e=>{strengthRange=e.target.value;saveStrengthSelection();renderMuscleStrength(root);};
  const overview=root.querySelector("[data-strength-anatomy-overview]");
  const mount=()=>{
   const host=overview.querySelector("[data-strength-anatomy-host]");
   if(host.firstElementChild||root.__strengthMapKey!==mapKey)return;
   host.innerHTML=`<div class="seven-day-volume-bodies">${anatomyMarkup("front")}${anatomyMarkup("back")}</div>`;
   host.querySelectorAll("[data-seven-day-muscle]").forEach(node=>{
    const match=groups.find(g=>g.name===node.dataset.sevenDayMuscle),v=match?.change;
    node.style.setProperty("fill",match?.stale?"var(--muted)":v>3?"var(--success)":v< -3?"var(--danger)":"var(--accent)","important");
    node.style.setProperty("fill-opacity",v==null?"0":DETAILED_BODY_TEST?"1":"0.85","important");
    node.style.setProperty("stroke-opacity","0","important");
   });
   host.querySelectorAll("svg.seven-day-volume-anatomy").forEach(node=>node.setAttribute("aria-label","Muscle strength change"));
   void paintStrengthAnatomy(root,groups,mapKey);
  };
  mount();
 }
 const active=groups.find(g=>g.name===strengthSelected);
 const detail=root.querySelector("[data-strength-detail]");

 detail.innerHTML=`<h4>${escapeHtml(strengthSelected||"Muscle")} strength</h4>
 ${active?.change!=null?`<strong style="font-size:28px;color:${tone(active.change)}">${signed(active.change)}</strong><p class="analytics-note">Index ${(100+active.change).toFixed(1)} · ${active.count} comparable exercises · ${active.confidence} confidence${active.stale?" · older data":""}</p><canvas class="training-chart" data-muscle-strength-chart aria-label="Muscle strength index over time"></canvas>`:"<p class='analytics-note'>More data needed: two comparable workout dates for at least one exercise in this timeframe. Try All time.</p>"}
 ${active?.tracks?.length?`<details class="muscle-strength-contributions"><summary>Exercise contributions</summary>${active.tracks.map(t=>`<div class="muscle-strength-contribution"><span>${escapeHtml(t.name)}${t.machine?" · "+escapeHtml(t.machine):""}</span><strong style="color:${tone(t.change)}">${signed(t.change)}</strong></div>`).join("")}</details>`:""}
 <details class="muscle-strength-method"><summary>How this works</summary><p class="analytics-note">Estimated strength change across comparable exercises is not a direct measure of muscle growth. The group index starts at its earliest comparable exercise history and links rolling median estimated 1RM changes. New exercises enter without resetting the index. Two dates establish a preliminary trend. Sets of 1–15 reps are accepted; higher-rep estimates are less precise. Established exercises share equal weight in each index update; machine variants are normalized separately. Exercise breakdowns compare the first and latest qualifying samples. Warm-ups, drop sets, recorded supersets and bodyweight exercises are excluded. Older data is labeled, not erased. Changes within ±3% are shown as stable; this is a display threshold, not a validated clinical cutoff.</p></details>`;
 const canvas=detail.querySelector("[data-muscle-strength-chart]");
 if(canvas&&active)drawStrengthIndexChart(canvas,active.points);
 if ((typeof isSimulatedLocked === "function" && isSimulatedLocked())) mountInlineProOverlay(root.querySelector("[data-strength-anatomy-overview]"),"Muscle strength details");
 if ((typeof isSimulatedLocked === "function" && isSimulatedLocked())) { const picker=root.querySelector("[data-strength-group-picker]"); if(picker)picker.disabled=true; detail.hidden=true; }
 root.__strengthKey=configKey;
}

window.addEventListener("levelup:workout-completed",()=>{queueStrengthAnalyticsWarmup();const p=document.querySelector("[data-muscle-strength-panel]:not([hidden])");if(p&&!p.closest("[hidden]"))renderMuscleStrength(p);});

for(const event of ["focus","storage","levelup:profile-updated","levelup:appearance-change"]){window.addEventListener(event,()=>{const p=document.querySelector("[data-muscle-strength-panel]:not([hidden])");if(p&&!p.closest("[hidden]"))renderMuscleStrength(p);});}

// Warm the local vector assets after startup, not on the first Strength tap.
scheduleStrengthWarmup();
window.addEventListener("levelup:profile-updated", scheduleStrengthWarmup);

queueStrengthAnalyticsWarmup();
for(const event of ["storage","focus","levelup:cloud-sync-complete","levelup:workout-library-changed"])window.addEventListener(event,queueStrengthAnalyticsWarmup);

