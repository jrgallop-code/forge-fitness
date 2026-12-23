const CUSTOM_WEEKLY_RATE_KEY = "level_up_custom_weekly_rate";

export function initializeManualGoalSync() {
    refreshManualGoalDisplays();
    window.addEventListener("levelup:nutrition-updated", refreshManualGoalDisplays);
}

function refreshManualGoalDisplays() {
    syncWeightGoalRate();
}

function syncWeightGoalRate() {
    const custom = getCustomRate();
    if (custom === null) return;
    const element = document.getElementById("goal-weekly-weight-change");
    if (element) element.textContent = formatRate(custom);
}

function getCustomRate() {
    const raw = localStorage.getItem(CUSTOM_WEEKLY_RATE_KEY);
    if (raw === null || raw === "") return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
}

function formatRate(value) {
    return `${value > 0 ? "+" : ""}${Number(value).toFixed(2)} lb/wk`;
}
