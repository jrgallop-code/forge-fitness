import { setBandStyle } from "../core/muscle-map-colors.js?v=set-spectrum-1";
import { calculateSelectedVolume, formatSets } from "./muscle-breakdown-metrics.js?v=app-metric-authority-1";
const SESSION_STORAGE_KEY = "forge_workout_sessions";
const RANGE_STORAGE_KEY = "level_up_training_analytics_range";
let syncTimer = null;

function renderRow(muscle, sets, maximum) {
    const width = maximum > 0 ? Math.max(4, Math.min(100, sets / maximum * 100)) : 0;
    return `
        <div class="seven-day-volume-row" data-range-synced-breakdown-row="true">
            <div class="seven-day-volume-row-top">
                <strong>${escapeHtml(muscle)}</strong>
                <span>${escapeHtml(formatSets(sets))} sets</span>
            </div>
            <div class="seven-day-volume-track" aria-hidden="true">
                <div class="seven-day-volume-fill" style="${setBandStyle(sets)};width:${width.toFixed(1)}%"></div>
            </div>
        </div>
    `;
}

function syncBreakdownToSelectedRange() {
    const breakdown = document.querySelector(".seven-day-volume-breakdown");
    if (!breakdown || breakdown.closest("[hidden]")) return;

    const { window, entries } = calculateSelectedVolume();

    const signature = JSON.stringify([window.option.label, entries]);
    if (breakdown.__rangeBreakdownSignature === signature) return;
    breakdown.__rangeBreakdownSignature = signature;
    const headingMeta = breakdown.querySelector(".seven-day-volume-breakdown-heading span");
    if (headingMeta && headingMeta.textContent !== `${window.option.label} · Primary 1.0 · Secondary 0.5`) {
        headingMeta.textContent = `${window.option.label} · Primary 1.0 · Secondary 0.5`;
    }

    breakdown
        .querySelectorAll(".seven-day-volume-row, .empty-state")
        .forEach(node => node.remove());

    if (!entries.length) {
        breakdown.insertAdjacentHTML(
            "beforeend",
            `<p class="empty-state">No muscle volume in the selected ${escapeHtml(window.option.label)} timeframe.</p>`
        );
        return;
    }

    const maximum = Math.max(...entries.map(([, sets]) => sets));
    breakdown.insertAdjacentHTML(
        "beforeend",
        entries.map(([muscle, sets]) => renderRow(muscle, sets, maximum)).join("")
    );
}

function scheduleSync(delay = 80) {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => requestAnimationFrame(syncBreakdownToSelectedRange), delay);
}

document.addEventListener("click", event => {
    if (
        event.target.closest?.("[data-training-analytics-range]") ||
        event.target.closest?.('.training-progress-tab[data-view="training"]') ||
        event.target.closest?.("#lifting-tab") ||
        event.target.closest?.("#load-training-demo") ||
        event.target.closest?.("#remove-training-demo") ||
        event.target.closest?.('[data-muscle-overview-mode="volume"]')
    ) {
        scheduleSync(120);
    }
});

document.addEventListener("change", event => {
    if (event.target?.id === "progress-range") scheduleSync(100);
});

window.addEventListener("storage", event => {
    if (event.key === RANGE_STORAGE_KEY || event.key === SESSION_STORAGE_KEY) {
        scheduleSync(100);
    }
});

window.addEventListener("pageshow", () => scheduleSync(120));

const content = document.getElementById("content");
if (content) {
    new MutationObserver(mutations => {
        const breakdownWasRebuilt = mutations.some(mutation =>
            [...mutation.addedNodes].some(node =>
                node.nodeType === Node.ELEMENT_NODE &&
                (node.matches?.(".seven-day-volume-breakdown") || node.querySelector?.(".seven-day-volume-breakdown"))
            )
        );
        if (breakdownWasRebuilt) scheduleSync(40);
    }).observe(content, { childList: true, subtree: true });
}

window.setTimeout(() => scheduleSync(160), 0);

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
