const WEIGHT_STORAGE_KEY = "forge_weight_entries";
const NUTRITION_PHASES_STORAGE_KEY = "level_up_nutrition_phases";
const RANGE_STORAGE_KEY = "level_up_weight_chart_range";
const DEFAULT_MIGRATION_KEY = "level_up_weight_chart_default_week_v1";
const DAY_MS = 86400000;

const RANGE_RULES = {
    "1w": { available: true },
    "1m": { minSpanDays: 14, minEntries: 4, description: "about 2 weeks" },
    "3m": { minSpanDays: 45, minEntries: 6, description: "about 6 weeks" },
    "6m": { minSpanDays: 90, minEntries: 8, description: "about 3 months" },
    "1y": { minSpanDays: 180, minEntries: 12, description: "about 6 months" },
    "all": { available: true }
};

let queued = false;

function readWeightEntries() {
    try {
        const entries = JSON.parse(localStorage.getItem(WEIGHT_STORAGE_KEY) || "[]");
        if (!Array.isArray(entries)) return [];
        return entries
            .map(entry => ({ date: String(entry?.date || ""), weight: Number(entry?.weight) }))
            .filter(entry => entry.date && Number.isFinite(entry.weight) && entry.weight > 0)
            .sort((a, b) => dateMs(a.date) - dateMs(b.date));
    }
    catch {
        return [];
    }
}

function readActivePhase() {
    try {
        const phases = JSON.parse(localStorage.getItem(NUTRITION_PHASES_STORAGE_KEY) || "[]");
        if (!Array.isArray(phases)) return null;
        return [...phases].reverse().find(phase => phase?.startDate && !phase?.endDate) || null;
    }
    catch {
        return null;
    }
}

function dateMs(date) {
    return new Date(`${date}T12:00:00`).getTime();
}

function historySpanDays(entries) {
    if (entries.length < 2) return entries.length ? 1 : 0;
    return Math.floor((dateMs(entries.at(-1).date) - dateMs(entries[0].date)) / DAY_MS) + 1;
}

function getAvailability(range, entries, activePhase) {
    if (range === "phase") {
        if (!activePhase?.startDate) {
            return { available: false, reason: "Start a nutrition phase to use this timeframe." };
        }
        const phaseEntries = entries.filter(entry => entry.date >= String(activePhase.startDate));
        if (phaseEntries.length < 2) {
            return { available: false, reason: "Add at least two weigh-ins in this phase first." };
        }
        return { available: true, reason: "" };
    }

    const rule = RANGE_RULES[range];
    if (!rule) return { available: false, reason: "This timeframe is not available." };
    if (rule.available) return { available: true, reason: "" };

    const spanDays = historySpanDays(entries);
    const enoughSpan = spanDays >= rule.minSpanDays;
    const enoughEntries = entries.length >= rule.minEntries;
    if (enoughSpan && enoughEntries) return { available: true, reason: "" };

    return {
        available: false,
        reason: `Available after ${rule.description} of weight history and ${rule.minEntries} weigh-ins.`
    };
}

function migrateDefaultToWeek() {
    if (localStorage.getItem(DEFAULT_MIGRATION_KEY) === "1") return false;
    localStorage.setItem(RANGE_STORAGE_KEY, "1w");
    localStorage.setItem(DEFAULT_MIGRATION_KEY, "1");
    return true;
}

function requestChartRefresh() {
    window.dispatchEvent(new Event("resize"));
}

function applyAvailability() {
    const controls = document.querySelector(".weight-chart-range-control");
    if (!controls || controls.closest("#weight-progress")?.hidden) return;

    const entries = readWeightEntries();
    const activePhase = readActivePhase();
    const selected = String(localStorage.getItem(RANGE_STORAGE_KEY) || "1w").toLowerCase();
    const selectedAvailability = getAvailability(selected, entries, activePhase);

    if (!selectedAvailability.available) {
        localStorage.setItem(RANGE_STORAGE_KEY, "1w");
        const weekButton = controls.querySelector('button[data-weight-chart-range="1w"]');
        weekButton?.click();
        return;
    }

    controls.querySelectorAll("button[data-weight-chart-range]").forEach(button => {
        const range = button.dataset.weightChartRange;
        const availability = getAvailability(range, entries, activePhase);
        if (button.disabled !== !availability.available) button.disabled = !availability.available;
        if (button.getAttribute("aria-disabled") !== String(!availability.available)) button.setAttribute("aria-disabled", String(!availability.available));
        if (button.title !== availability.reason) button.title = availability.reason;
    });
}

function queueApply() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
        queued = false;
        applyAvailability();
    });
}

const migrated = migrateDefaultToWeek();
if (migrated) requestAnimationFrame(requestChartRefresh);

document.addEventListener("click", event => {
    const button = event.target.closest?.("button[data-weight-chart-range]");
    if (!button) return;

    const availability = getAvailability(
        button.dataset.weightChartRange,
        readWeightEntries(),
        readActivePhase()
    );

    if (!availability.available) {
        event.preventDefault();
        event.stopImmediatePropagation();
        queueApply();
    }
}, true);

const content = document.getElementById("content");
if (content) {
    new MutationObserver(records => { if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1 && (node.matches?.(".weight-chart-range-control") || node.querySelector?.(".weight-chart-range-control"))))) queueApply(); }).observe(content, { childList: true, subtree: true });
}

document.addEventListener("click", event => {
    if (event.target.closest?.("#weight-tab, #save-weight-btn, .remove-weight-entry")) {
        setTimeout(queueApply, 0);
    }
});

window.addEventListener("levelup:nutrition-phase-updated", queueApply);
window.addEventListener("resize", queueApply);
queueApply();

