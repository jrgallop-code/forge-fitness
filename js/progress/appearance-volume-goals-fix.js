import { getSetBandColor, getSetBandIndex, SET_RANGE_LABELS } from "../core/muscle-map-colors.js?v=set-spectrum-1";
const STYLE_ID = "appearance-volume-goals-fix-styles";
const STYLE_HREF = "css/appearance-volume-goals-fix.css?v=appearance-volume-goals-3";
const NO_TRAINER_STYLE_ID = "smart-build-no-trainers";
const BAND_CLASSES = [
    "volume-band-none",
    "volume-band-very-low",
    "volume-band-below-target",
    "volume-band-target",
    "volume-band-high",
    "volume-band-very-high"
];
const BAND_STYLE_TOKENS = {
    "volume-band-none": ["--volume-band-none-bg", "--volume-band-none-border"],
    "volume-band-very-low": ["--volume-band-very-low-bg", "--volume-band-very-low-border"],
    "volume-band-below-target": ["--volume-band-below-bg", "--volume-band-below-border"],
    "volume-band-target": ["--volume-band-target-bg", "--volume-band-target-border"],
    "volume-band-high": ["--volume-band-high-bg", "--volume-band-high-border"],
    "volume-band-very-high": ["--volume-band-very-high-bg", "--volume-band-very-high-border"]
};

function ensureStyles() {
    const existing = document.getElementById(STYLE_ID);
    if (existing) {
        if (!existing.href.includes("appearance-volume-goals-3")) existing.href = STYLE_HREF;
        return;
    }
    const link = document.createElement("link");
    link.id = STYLE_ID;
    link.rel = "stylesheet";
    link.href = STYLE_HREF;
    document.head.appendChild(link);
}

function ensureNoTrainerStyles() {
    if (document.getElementById(NO_TRAINER_STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = NO_TRAINER_STYLE_ID;
    style.textContent = `
        .smart-build-wizard .smart-coach-context,
        [data-smart-build-wizard] .smart-coach-context,
        .smart-build-wizard [class*="virtual-coach"][class*="context"],
        [data-smart-build-wizard] [class*="virtual-coach"][class*="context"],
        .smart-build-wizard [class*="coach"][class*="avatar"],
        [data-smart-build-wizard] [class*="coach"][class*="avatar"],
        .smart-build-wizard [class*="coach"][class*="portrait"],
        [data-smart-build-wizard] [class*="coach"][class*="portrait"],
        .smart-build-wizard [class*="trainer"][class*="avatar"],
        [data-smart-build-wizard] [class*="trainer"][class*="avatar"] {
            display:none !important;
        }
    `;
    document.head.appendChild(style);
}

function volumeBand(value) {
    if (!(value > 0)) return ["volume-band-none", "No volume"];
    if (value < 5) return ["volume-band-very-low", "Very low"];
    if (value < 10) return ["volume-band-below-target", "Below target"];
    if (value <= 20) return ["volume-band-target", "Target range"];
    if (value < 25) return ["volume-band-high", "High"];
    return ["volume-band-very-high", "Very high"];
}

function applyBandStyles(cell, bandClass) {
    const tokens = BAND_STYLE_TOKENS[bandClass];
    if (!tokens) return;
    cell.style.setProperty("background", `var(${tokens[0]})`, "important");
    cell.style.setProperty("border-color", `var(${tokens[1]})`, "important");
    cell.style.setProperty("color", "var(--text)", "important");
}

function enhanceHeatmap() {
    const container = document.getElementById("weekly-muscle-volume");
    if (!container || container.closest("[hidden]")) return;
    container.querySelectorAll(".volume-cell").forEach(cell => {
        const sets = Number.parseFloat(cell.textContent || "0") || 0;
        const background = `color-mix(in srgb,${getSetBandColor(sets)} 30%,var(--card))`;
        const key = `${sets}|${background}`;
        if (cell.__levelUpHeatmapKey === key && !BAND_CLASSES.some(name => cell.classList.contains(name))) return;
        cell.__levelUpHeatmapKey = key;
        const stale = BAND_CLASSES.filter(name => cell.classList.contains(name));
        if (stale.length) cell.classList.remove(...stale);
        cell.style.setProperty("background", background, "important");
        cell.style.setProperty("color", "var(--text)", "important");
        cell.dataset.volumeStatus = `${SET_RANGE_LABELS[getSetBandIndex(sets)]} sets`;
        cell.setAttribute("aria-label", `${cell.title || "Weekly muscle sets"}. ${cell.dataset.volumeStatus}.`);
    });
}

function enhanceWeeklySetsChart() {
    const card = document.getElementById("overall-weekly-sets-card");
    const container = document.getElementById("overall-weekly-sets");
    if (!card || !container) return;

    const title = card.querySelector("h4");
    if (title && title.textContent.trim() !== "Sets Completed Per Week") {
        title.textContent = "Sets Completed Per Week";
    }

    const note = container.querySelector(".weekly-volume-note");
    if (note && note.dataset.weeklySetsCopy !== "true") {
        note.dataset.weeklySetsCopy = "true";
        note.innerHTML = `<strong>Completed working sets per week.</strong> Each bar is the raw number of completed working sets in that Monday–Sunday week; this chart does not use fractional muscle credit.`;
    }

    container.querySelectorAll(".overall-week-column").forEach(column => {
        const value = column.querySelector(".overall-week-value")?.textContent?.trim();
        const week = column.querySelector("small")?.textContent?.trim();
        if (!value || !week) return;
        column.setAttribute("aria-label", `${week}: ${value} completed working sets`);
        column.title = `${week}: ${value} completed working sets`;
    });
}

function sanitizeStoredTrainerMetadata() {
    try {
        const key = "forge_workout_plans";
        const plans = JSON.parse(localStorage.getItem(key) || "[]");
        if (!Array.isArray(plans)) return;
        let changed = false;
        plans.forEach(plan => {
            if (!plan || typeof plan !== "object") return;
            if (plan.smartBuild && typeof plan.smartBuild === "object") {
                if (Object.prototype.hasOwnProperty.call(plan.smartBuild, "coachId")) {
                    delete plan.smartBuild.coachId;
                    changed = true;
                }
                if (Object.prototype.hasOwnProperty.call(plan.smartBuild, "coach")) {
                    delete plan.smartBuild.coach;
                    changed = true;
                }
            }
        });
        if (changed) localStorage.setItem(key, JSON.stringify(plans));
    } catch {}
}

function removeTrainerUiFromSmartBuild() {
    ensureNoTrainerStyles();

    const roots = document.querySelectorAll(".smart-build-wizard, [data-smart-build-wizard]");
    roots.forEach(root => {
        root.querySelectorAll("[data-smart-heading], h2, h3, h4").forEach(heading => {
            const text = heading.textContent?.trim() || "";
            if (/\bcoach\b|\btrainer\b|\bMaya\b|\bMarcus\b|\bElena\b|\bOwen\b/i.test(text) && /building|program|plan/i.test(text)) {
                heading.textContent = "Building your program";
            }
        });

        root.querySelectorAll(".smart-coach-build-card").forEach(card => {
            const title = card.querySelector("h4");
            if (title) title.textContent = "Building your program";
            const kicker = card.querySelector(".smart-coach-kicker");
            if (kicker) kicker.textContent = "PROGRAM DESIGN";
        });

        root.querySelectorAll(".smart-review-meta span").forEach(chip => {
            const text = chip.textContent?.trim() || "";
            if (/^(?:coach|trainer)\b/i.test(text) || /\b(?:Maya|Marcus|Elena|Owen)\b/i.test(text)) chip.remove();
        });

        root.querySelectorAll("img").forEach(image => {
            const alt = image.getAttribute("alt") || "";
            const identityParent = image.closest(".smart-coach-context, [class*='virtual-coach'][class*='context'], [class*='coach'][class*='avatar'], [class*='coach'][class*='portrait'], [class*='trainer'][class*='avatar']");
            if (/\b(?:coach|trainer|Maya|Marcus|Elena|Owen)\b/i.test(alt) && identityParent) {
                identityParent.style.setProperty("display", "none", "important");
            }
        });

        root.querySelectorAll("small, strong, span, p").forEach(label => {
            const text = label.textContent?.trim() || "";
            if (/^(?:YOUR\s+)?VIRTUAL\s+COACH$/i.test(text) || /^(?:coach|trainer)\s+(?:Maya|Marcus|Elena|Owen)\b/i.test(text)) {
                const identity = label.closest(".smart-coach-context, [class*='virtual-coach'][class*='context'], [class*='coach'][class*='identity'], [class*='trainer'][class*='identity']");
                if (identity) identity.style.setProperty("display", "none", "important");
                else label.remove();
            }
        });
    });

    sanitizeStoredTrainerMetadata();
}

function enhanceSmartBuildTheme() {
    document.querySelectorAll(".smart-build-wizard button, .smart-question-card button, .smart-picker-panel button").forEach(button => {
        if (button.textContent?.trim().toLowerCase() === "avoid") {
            button.classList.add("levelup-avoid-action");
        }
    });
    removeTrainerUiFromSmartBuild();
}

function applyEnhancements() {
    ensureStyles();
    ensureNoTrainerStyles();
    enhanceHeatmap();
    enhanceWeeklySetsChart();
    enhanceSmartBuildTheme();
}

let scheduled = false;
function scheduleEnhancements() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
        scheduled = false;
        applyEnhancements();

    });
}

const relevant = "#weekly-muscle-volume, #overall-weekly-sets, #overall-weekly-sets-card, .smart-build-wizard, [data-smart-build-wizard], .smart-question-card, .smart-picker-panel";
const observer = new MutationObserver(records => {
    if (records.some(record => record.target.closest?.(relevant) || [...record.addedNodes].some(node => node.nodeType === 1 && (node.matches(relevant) || node.querySelector(relevant))))) scheduleEnhancements();
});
observer.observe(document.documentElement, { childList: true, subtree: true });

document.addEventListener("click", event => {
    if (event.target.closest?.("#lifting-tab, .training-progress-tab, .training-analytics-range, .smart-build-wizard, [data-smart-build-wizard], [data-smart-save]")) {
        setTimeout(scheduleEnhancements, 0);
        if (event.target.closest?.("[data-smart-save]")) setTimeout(sanitizeStoredTrainerMetadata, 60);
    }
});

window.addEventListener("levelup:muscle-map-colors-changed", scheduleEnhancements);
window.addEventListener("levelup:appearance-change", scheduleEnhancements);
window.addEventListener("resize", scheduleEnhancements);

scheduleEnhancements();

