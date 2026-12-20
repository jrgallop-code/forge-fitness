import { getAppearanceTheme, resolveAppearanceTheme } from "./appearance-theme.js?v=appearance-themes-3";

export const MUSCLE_MAP_COLOR_STORAGE_KEY = "level_up_muscle_map_colors_v1";

export const MUSCLE_COLOR_PRESETS = [
    { id: "level-up-red", name: "Level Up Red", color: "#FF315F" },
    { id: "level-up-green", name: "Level Up Green", color: "#45CB75" },
    { id: "electric-blue", name: "Electric Blue", color: "#2F80FF" },
    { id: "cyber-cyan", name: "Cyber Cyan", color: "#00CFE8" },
    { id: "neon-lime", name: "Neon Lime", color: "#55D85A" },
    { id: "hot-pink", name: "Hot Pink", color: "#FF3EB5" },
    { id: "ultra-violet", name: "Ultra Violet", color: "#8B5CFF" },
    { id: "tangerine", name: "Tangerine", color: "#FF8A32" },
    { id: "gold", name: "Gold", color: "#F5B942" },
    { id: "teal", name: "Teal", color: "#17BFA6" },
    { id: "ice-blue", name: "Ice Blue", color: "#72C7FF" },
    { id: "graphite", name: "Graphite", color: "#34343A" }
];

export const THEME_MUSCLE_MAP_DEFAULTS = {
    "level-up": { recovery: "#FF315F", sets: "#45CB75" },
    arctic: { recovery: "#2F80FF", sets: "#17BFA6" },
    pure: { recovery: "#FF3347", sets: "#2F80FF" },
    ocean: { recovery: "#00CFE8", sets: "#2F80FF" },
    midnight: { recovery: "#00CFE8", sets: "#8B5CFF" },
    slate: { recovery: "#17BFA6", sets: "#72C7FF" },
    elevate: { recovery: "#3788FA", sets: "#35B978" },
    "elevate-dark": { recovery: "#3788FA", sets: "#35B978" },
    "elevate-light": { recovery: "#3788FA", sets: "#35B978" },
    pulse: { recovery: "#FF3EB5", sets: "#8B5CFF" }
};

// Shared by male/female anatomy, summaries and exported cards. Position retains
// each view's existing normalization; only its visual colour encoding changes.
export const SET_DISTRIBUTION_PALETTES = {
    arctic: ['#6558A6','#427BC4','#23A7BE','#62B86C','#E6CC55','#E99A43','#DC655D'],
    'level-up': ['#8170C9','#5598EC','#35C3D3','#83CF70','#F1D65A','#F3A24B','#F27768'],
    midnight: ['#8B80D6','#68A9F2','#48CAD8','#8ED481','#F4DB70','#FFB366','#FF8A7D'],
    elevate: ['#8170C9','#5598EC','#35C3D3','#83CF70','#F1D65A','#F3A24B','#F27768'],
    pulse: ['#7862B7','#5688C9','#36AABD','#75BA82','#D8C65C','#E79B61','#D96B86']
};
export function getSetDistributionPalette(theme = getAppearanceTheme()) {
    const effective = resolveAppearanceTheme(theme);
    const key = ['pure', 'ocean', 'elevate-light'].includes(effective) ? 'arctic' : effective === 'slate' ? 'midnight' : effective;
    return SET_DISTRIBUTION_PALETTES[key] || SET_DISTRIBUTION_PALETTES['level-up'];
}
export function getSetDistributionColor(intensity, theme = getAppearanceTheme()) {
    const palette = getSetDistributionPalette(theme);
    const amount = Math.max(0, Math.min(1, Number(intensity) || 0));
    if (!amount) return ['arctic','pure','ocean','elevate-light'].includes(resolveAppearanceTheme(theme)) ? '#E2E8F0' : '#353D49';
    const position = amount * (palette.length - 1);
    const index = Math.min(palette.length - 2, Math.floor(position));
    return mix(palette[index], palette[index + 1], position - index);
}

// Fixed set bands for Progress and plan overviews only. Completion/export
// cards retain getSetDistributionColor's existing continuous scale.
export const SET_RANGE_LABELS = ["0", "0.5–2", "2.5–4", "4.5–6", "6.5–8", "8.5–10", "10.5–12", "12.5+"];
export function getSetBandIndex(value) {
    const sets = Number(value);
    return !Number.isFinite(sets) || sets <= 0 ? 0 : Math.min(7, Math.ceil(sets / 2));
}
export function getSetBandColor(value, theme = getAppearanceTheme()) {
    const index = getSetBandIndex(value);
    return index ? getSetDistributionPalette(theme)[index - 1] : getSetDistributionColor(0, theme);
}
export function setBandStyle(value) {
    return `--set-band-color:var(--set-band-${getSetBandIndex(value)})`;
}
export function renderSetRangeLegend() {
    return `<div class="set-range-legend" aria-label="Sets per muscle group colour ranges"><strong>Sets</strong><div>${SET_RANGE_LABELS.map((label, index) => `<span><b aria-hidden="true" style="background:var(--set-band-${index})"></b>${label}</span>`).join("")}</div><small>Primary muscles count as 1 set; secondary muscles as 0.5.</small></div>`;
}

export const DEFAULT_MUSCLE_MAP_COLORS = { ...THEME_MUSCLE_MAP_DEFAULTS["level-up"] };

const LEGACY_DEFAULTS = { recovery: "#55D85A", sets: "#2F80FF" };
const STYLE_ID = "level-up-muscle-map-color-styles";
const NEUTRAL = "#858793";
let syncQueued = false;
let observer = null;

export function getThemeDefaultMuscleMapColors(theme = getAppearanceTheme()) {
    const effective = resolveAppearanceTheme(theme);
    return { ...(THEME_MUSCLE_MAP_DEFAULTS[effective] || THEME_MUSCLE_MAP_DEFAULTS["level-up"]), theme: effective };
}

export function getMuscleMapColors() {
    const defaults = getThemeDefaultMuscleMapColors();
    const state = readSettings();
    return {
        recovery: state.recoveryMode === "custom" ? normalizeColor(state.recovery, defaults.recovery) : defaults.recovery,
        sets: state.setsMode === "custom" ? normalizeColor(state.sets, defaults.sets) : defaults.sets,
        recoveryMode: state.recoveryMode,
        setsMode: state.setsMode,
        theme: defaults.theme
    };
}

export function getMuscleMapColor(kind) {
    const key = kind === "sets" ? "sets" : "recovery";
    return getMuscleMapColors()[key];
}

export function setMuscleMapColor(kind, color, { announce = true } = {}) {
    const key = kind === "sets" ? "sets" : "recovery";
    const defaults = getThemeDefaultMuscleMapColors();
    const state = readSettings();
    state[key] = normalizeColor(color, defaults[key]);
    state[`${key}Mode`] = "custom";
    saveSettings(state);
    applyMuscleMapColors({ announce });
    return getMuscleMapColors();
}

export function resetMuscleMapColors({ announce = true } = {}) {
    saveSettings({ recoveryMode: "theme", setsMode: "theme" });
    applyMuscleMapColors({ announce });
    return getMuscleMapColors();
}

export function applyMuscleMapColors({ announce = false } = {}) {
    ensureStyles();
    const settings = getMuscleMapColors();
    const root = document.documentElement;
    root.style.setProperty("--muscle-recovery-accent", settings.recovery);
    root.style.setProperty("--muscle-set-accent", settings.sets);
    root.style.setProperty("--muscle-recovery-scale", recoveryScale(settings.recovery));
    root.style.setProperty("--muscle-set-scale", setScale(settings.sets));
    root.style.setProperty('--muscle-set-low', getSetDistributionPalette()[0]);
    root.style.setProperty('--muscle-set-high', getSetDistributionPalette().at(-1));
    root.style.setProperty('--muscle-set-mid', getSetDistributionColor(.5));
    root.style.setProperty('--set-band-0', getSetDistributionColor(0));
    getSetDistributionPalette().forEach((color, index) => root.style.setProperty(`--set-band-${index + 1}`, color));
    queueRenderedSync();
    if (announce) {
        window.dispatchEvent(new CustomEvent("levelup:muscle-map-colors-changed", { detail: settings }));
        requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
    }
    return settings;
}

function readSettings() {
    try {
        const saved = JSON.parse(localStorage.getItem(MUSCLE_MAP_COLOR_STORAGE_KEY) || "null") || {};
        const recoveryMode = saved.recoveryMode === "custom" || saved.recoveryMode === "theme"
            ? saved.recoveryMode
            : inferLegacyMode("recovery", saved.recovery);
        const setsMode = saved.setsMode === "custom" || saved.setsMode === "theme"
            ? saved.setsMode
            : inferLegacyMode("sets", saved.sets);
        return { recovery: saved.recovery, sets: saved.sets, recoveryMode, setsMode };
    }
    catch {
        return { recoveryMode: "theme", setsMode: "theme" };
    }
}

function inferLegacyMode(kind, value) {
    if (!value) return "theme";
    const normalized = normalizeColor(value, LEGACY_DEFAULTS[kind]);
    return normalized === LEGACY_DEFAULTS[kind] ? "theme" : "custom";
}

function saveSettings(settings) {
    try {
        const payload = {
            recoveryMode: settings.recoveryMode === "custom" ? "custom" : "theme",
            setsMode: settings.setsMode === "custom" ? "custom" : "theme"
        };
        if (payload.recoveryMode === "custom") payload.recovery = normalizeColor(settings.recovery, DEFAULT_MUSCLE_MAP_COLORS.recovery);
        if (payload.setsMode === "custom") payload.sets = normalizeColor(settings.sets, DEFAULT_MUSCLE_MAP_COLORS.sets);
        localStorage.setItem(MUSCLE_MAP_COLOR_STORAGE_KEY, JSON.stringify(payload));
    }
    catch {
        // Keep the current visual state usable if storage is unavailable.
    }
}

function normalizeColor(value, fallback) {
    const text = String(value || "").trim().toUpperCase();
    return /^#[0-9A-F]{6}$/.test(text) ? text : fallback;
}

function rgb(hex) {
    const normalized = normalizeColor(hex, "#000000").slice(1);
    return [0, 2, 4].map(index => parseInt(normalized.slice(index, index + 2), 16));
}

function mix(colorA, colorB, amount) {
    const a = rgb(colorA);
    const b = rgb(colorB);
    const weight = Math.max(0, Math.min(1, Number(amount) || 0));
    const values = a.map((value, index) => Math.round(value + (b[index] - value) * weight));
    return `#${values.map(value => value.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

function rgba(hex, alpha) {
    const values = rgb(hex);
    return `rgba(${values.join(",")},${Math.max(0, Math.min(1, Number(alpha) || 0)).toFixed(3)})`;
}

function recoveryColor(percent, base) {
    return mix(base, NEUTRAL, Math.max(0, Math.min(100, Number(percent) || 0)) / 100);
}

function recoveryScale(base) {
    return `linear-gradient(90deg,${base} 0%,${mix(base, NEUTRAL, .25)} 25%,${mix(base, NEUTRAL, .5)} 50%,${mix(base, NEUTRAL, .75)} 75%,${NEUTRAL} 100%)`;
}

function setScale(base) {
    return `linear-gradient(90deg,${getSetDistributionPalette().join(",")})`;
}

function percentFromRecoveryNode(node) {
    const direct = Number(node?.dataset?.recoveryPercent);
    if (Number.isFinite(direct)) return Math.max(0, Math.min(100, direct));
    const opacity = Number.parseFloat(node?.style?.getPropertyValue("--recovery-opacity"));
    if (Number.isFinite(opacity)) return Math.max(0, Math.min(100, (1 - Math.max(.04, opacity) / .96) * 100));
    return 100;
}

function setStableStyle(node, property, value, priority = "") {
    const key = `${value}|${priority}`;
    const memo = node.__muscleStyleValues || (node.__muscleStyleValues = {});
    if (memo[property] === key) return;
    node.style.setProperty(property, value, priority);
    memo[property] = key;
}

function syncRenderedMaps() {
    const settings = getMuscleMapColors();

    document.querySelectorAll("[data-recovery-muscle]").forEach(node => {
        setStableStyle(node, "--recovery-fill", recoveryColor(percentFromRecoveryNode(node), settings.recovery), "important");
    });

    document.querySelectorAll(".dashboard-muscle-card.is-recovery .dashboard-muscle-region").forEach(node => {
        setStableStyle(node, "--dashboard-muscle-fill", settings.recovery, "important");
    });

    const layers = [
        ['[data-seven-day-muscle]', '--seven-day-volume-intensity'],
        ['[data-plan-target-muscle]', '--plan-target-intensity'],
        ['.dashboard-muscle-card.is-volume .dashboard-muscle-region', '--dashboard-muscle-opacity']
    ];
    layers.forEach(([selector, property]) => document.querySelectorAll(selector).forEach(node => {
        if (node.closest?.("[data-muscle-strength-panel]")) return;
        const intensity = Number.parseFloat(node.style.getPropertyValue(property)) || 0;
        const recordedSets = node.dataset?.completedSets ?? node.dataset?.plannedSets;
        setStableStyle(node, 'fill', recordedSets !== undefined ? getSetBandColor(recordedSets) : getSetDistributionColor(intensity), 'important');
        setStableStyle(node, 'fill-opacity', intensity > 0 ? '1' : '0', 'important');
        setStableStyle(node, 'stroke-opacity', intensity > 0 ? '1' : '0', 'important');
    }));
    document.querySelectorAll('.volume-cell').forEach(cell => {
        const sets = Number.parseFloat(cell.textContent || '0') || 0;
        const color = getSetBandColor(sets);
        // Heatmap appearance module owns the background in Progress; avoid competing writes.
        if (!cell.closest?.('#weekly-muscle-volume')) setStableStyle(cell, 'background', rgba(color, sets > 0 ? .3 : .045), 'important');
        setStableStyle(cell, 'border-color', rgba(color, .55), 'important');
    });

    document.querySelectorAll(".recovery-map-note").forEach(note => {
        if (!/strongest red|red overlay/i.test(note.textContent || "")) return;
        note.textContent = "0% means recently trained and shows the strongest selected highlight. As recovery rises, the chosen colour fades toward the neutral body at 100%. Recovery timing still uses Level Up's current 72-hour model.";
    });
    document.querySelectorAll(".seven-day-volume-note").forEach(note => {
        if (!/green intensity|selected set-distribution colour/i.test(note.textContent || "")) return;
        note.textContent = "Same scale as Plan Target Maps: 0 sets stays neutral grey; the colour scale runs from lower to higher set volume, reaching its warmest colour at 12+ set credits.";
    });
}

function queueRenderedSync() {
    if (syncQueued) return;
    syncQueued = true;
    requestAnimationFrame(() => {
        syncQueued = false;
        syncRenderedMaps();
    });
}

function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
        .recovery-facing-toggle button.active,
        .muscle-overview-shell[data-muscle-mode="recovery"] .muscle-overview-toggle [data-muscle-overview-mode="recovery"].active {
            background:var(--muscle-recovery-accent)!important;
            color:#fff!important;
            box-shadow:0 0 22px color-mix(in srgb,var(--muscle-recovery-accent) 25%,transparent)!important;
        }
        .recovery-scale-bar {
            background:var(--muscle-recovery-scale)!important;
            box-shadow:0 0 12px color-mix(in srgb,var(--muscle-recovery-accent) 20%,transparent)!important;
        }
        .recovery-scale-points span:first-child small { color:var(--muscle-recovery-accent)!important; }
        .recovery-row-progress span { background:var(--muscle-recovery-accent)!important; }
        .recovery-detail-row { grid-template-columns:minmax(0,1fr) auto!important; }
        .recovery-detail-row > .recovery-mini { display:none!important; }
        .muscle-overview-shell[data-muscle-mode="volume"] .muscle-overview-toggle [data-muscle-overview-mode="volume"].active {
            background:var(--muscle-set-accent)!important;
            color:#fff!important;
            box-shadow:0 0 22px color-mix(in srgb,var(--muscle-set-accent) 24%,transparent)!important;
        }
        .seven-day-volume-window {
            border-color:color-mix(in srgb,var(--muscle-set-accent) 34%,transparent)!important;
            background:color-mix(in srgb,var(--muscle-set-accent) 12%,transparent)!important;
            color:color-mix(in srgb,var(--muscle-set-accent) 72%,var(--heading))!important;
        }
        .seven-day-volume-legend i,
        .plan-target-map-legend i { background:var(--muscle-set-scale)!important; }
        .seven-day-volume-fill,
        .plan-muscle-breakdown-row > i > b {
            background:var(--set-band-color,var(--muscle-set-accent))!important;
            box-shadow:none!important;
        }
        .set-range-legend { display:grid;gap:10px;width:100%;box-sizing:border-box;margin:16px 0 4px; }
        .set-range-legend > strong { font-size:12px;color:var(--text-secondary,var(--muted)); }
        .set-range-legend > div { display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 6px; }
        .set-range-legend > div > span { display:flex;align-items:center;gap:6px;white-space:nowrap;font-size:11px;color:var(--text-secondary,var(--muted)); }
        .set-range-legend b { display:inline-block;width:9px;height:9px;border-radius:50%;flex:0 0 9px; }
        .set-range-legend small { color:var(--text-secondary,var(--muted));font-size:11px;line-height:1.5; }
        @media(max-width:350px){.set-range-legend > div{grid-template-columns:repeat(3,minmax(0,1fr))}}
        .frequency-fill,
        .overall-week-bar {
            background:var(--muscle-set-accent)!important;
            box-shadow:0 0 12px color-mix(in srgb,var(--muscle-set-accent) 24%,transparent)!important;
        }
        .volume-intensity-legend .legend-some {
            background:var(--muscle-set-low)!important;
            border-color:color-mix(in srgb,var(--muscle-set-accent) 52%,transparent)!important;
        }
        .volume-intensity-legend .legend-more {
            background:var(--muscle-set-accent)!important;
            border-color:var(--muscle-set-accent)!important;
        }
        .monthly-graph-legend .is-muscle-low { background:var(--muscle-set-low)!important; }
        .monthly-graph-legend .is-muscle-high,
        .volume-intensity-legend .legend-more { background:var(--muscle-set-high)!important; }
        .appearance-muscle-color-card[data-muscle-color-card="sets"] .appearance-anatomy-muscle { fill:var(--muscle-set-high)!important; opacity:1!important; }
        .appearance-muscle-color-card[data-muscle-color-card="sets"] .appearance-anatomy-muscle.is-mid { fill:${'var(--muscle-set-mid)'}!important; }
        .appearance-muscle-color-card[data-muscle-color-card="sets"] .appearance-anatomy-muscle.is-low { fill:var(--muscle-set-low)!important; }
        .appearance-muscle-colors {
            display:grid;
            gap:14px;
            margin-top:18px;
            padding:16px;
            border:1px solid var(--card-border,var(--line));
            border-radius:22px;
            background:var(--card);
            box-shadow:var(--shadow);
        }
        .appearance-muscle-colors > header { display:grid; gap:4px; }
        .appearance-muscle-colors > header small {
            color:var(--accent-text,var(--accent));
            font-size:9px;
            font-weight:900;
            letter-spacing:.12em;
            text-transform:uppercase;
        }
        .appearance-muscle-colors > header h3 { margin:0; font-size:18px; }
        .appearance-muscle-colors > header p { margin:0; font-size:11px; line-height:1.45; }
        .appearance-muscle-color-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
        .appearance-muscle-color-card {
            display:grid;
            gap:11px;
            min-width:0;
            padding:13px;
            border:1px solid var(--line);
            border-radius:18px;
            background:var(--surface-raised);
        }
        .appearance-muscle-color-card > header { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:3px 8px; align-items:start; }
        .appearance-muscle-color-card > header strong { font-size:14px; }
        .appearance-muscle-color-card > header small { grid-column:1 / -1; color:var(--muted); font-size:9px; line-height:1.35; }
        .appearance-muscle-mode {
            padding:3px 6px;
            border-radius:999px;
            background:var(--card);
            color:var(--muted);
            font-size:8px;
            font-weight:850;
            white-space:nowrap;
        }
        .appearance-muscle-preview {
            display:grid;
            grid-template-columns:118px minmax(0,1fr);
            align-items:center;
            gap:10px;
            min-height:132px;
            padding:10px;
            border:1px solid var(--line);
            border-radius:14px;
            background:var(--card);
        }
        .appearance-muscle-preview-bodies { display:grid; grid-template-columns:1fr 1fr; align-items:end; gap:2px; min-width:0; }
        .appearance-muscle-preview-bodies svg { display:block; width:100%; max-width:58px; height:112px; overflow:visible; }
        .appearance-muscle-preview-bodies image { transform:none!important; transform-origin:0 0!important; }
        .appearance-anatomy-muscle {
            fill:var(--preview-color)!important;
            fill-opacity:.92!important;
            stroke:color-mix(in srgb,var(--heading) 55%,transparent)!important;
            stroke-width:1!important;
        }
        .appearance-anatomy-muscle.is-mid { fill-opacity:.55!important; }
        .appearance-anatomy-muscle.is-low { fill-opacity:.24!important; }
        .appearance-muscle-preview-copy { display:grid; gap:6px; min-width:0; }
        .appearance-muscle-preview-copy strong { font-size:11px; }
        .appearance-muscle-preview-copy small { color:var(--muted); font-size:8px; line-height:1.35; }
        .appearance-muscle-preview-scale { height:7px; border-radius:999px; background:var(--preview-scale); }
        .appearance-muscle-swatch-grid { display:flex; flex-wrap:wrap; gap:7px; }
        .appearance-muscle-swatch {
            position:relative;
            width:30px;
            height:30px;
            padding:0;
            border:2px solid transparent;
            border-radius:999px;
            background:var(--swatch-color)!important;
            box-shadow:inset 0 0 0 1px rgba(255,255,255,.3);
        }
        .appearance-muscle-swatch.is-selected {
            border-color:var(--heading);
            box-shadow:0 0 0 2px var(--card),0 0 0 4px var(--swatch-color);
        }
        .appearance-muscle-swatch.is-selected::after {
            content:"✓";
            position:absolute;
            inset:0;
            display:grid;
            place-items:center;
            color:#fff;
            font-size:12px;
            font-weight:950;
            text-shadow:0 1px 3px rgba(0,0,0,.65);
        }
        .appearance-muscle-custom {
            display:flex;
            align-items:center;
            justify-content:space-between;
            gap:10px;
            color:var(--text-secondary,var(--muted));
            font-size:10px;
            font-weight:800;
        }
        .appearance-muscle-custom input[type="color"] {
            width:42px;
            height:32px;
            padding:2px!important;
            border:1px solid var(--line)!important;
            border-radius:10px;
            background:var(--card)!important;
        }
        .appearance-muscle-reset {
            justify-self:start;
            padding:8px 11px;
            border:1px solid var(--line);
            border-radius:999px;
            background:var(--surface-raised);
            color:var(--text);
            font-size:10px;
            font-weight:850;
        }
        @media(max-width:620px) {
            .appearance-muscle-color-grid { grid-template-columns:1fr; }
        }
        @media(max-width:380px) {
            .appearance-muscle-preview { grid-template-columns:104px minmax(0,1fr); }
            .appearance-muscle-preview-bodies svg { max-width:51px; height:104px; }
        }
    `;
    document.head.appendChild(style);
}

if (typeof document !== "undefined") {
    applyMuscleMapColors({ announce: false });
    const selector = "[data-recovery-muscle], .dashboard-muscle-region, [data-seven-day-muscle], [data-plan-target-muscle], .volume-cell, .recovery-map-note, .seven-day-volume-note";
    observer = new MutationObserver(records => {
        if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1 &&
            (node.matches?.(selector) || node.querySelector?.(selector))))) queueRenderedSync();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener("levelup:appearance-change", () => applyMuscleMapColors({ announce: false }));
    window.addEventListener("pageshow", () => applyMuscleMapColors({ announce: false }));
}
