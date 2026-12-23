import { getActiveGoalTimeline } from "../core/goal-timeline.js?v=actual-projection-1";
import { displayMass, massUnit } from "../core/unit-system.js?v=granular-units-1";

const SCREEN_ID = "goal-timeline-screen";

let returnFocus = null;

export function getGoalTimelineViewModel() {
    return getActiveGoalTimeline();
}

export function goalTimelinePreviewMarkup(model = getGoalTimelineViewModel()) {
    if (!model.configured) return "";
    const headline = timelineHeadline(model, true);
    const supporting = timelineSupportingCopy(model);
    const percent = Number(model.percent || 0).toFixed(1);
    return `<button type="button" class="dashboard-preview-card dashboard-preview-goal" data-goal-timeline-open aria-label="Open goal timeline details"><span class="dashboard-preview-goal-head"><span><h3>Goal Timeline</h3><span class="sub">${escapeHtml(model.phaseLabel)}</span></span><span class="dashboard-preview-chevron dashboard-preview-goal-chevron">›</span></span><div class="dashboard-preview-goal-date"><small>Trend-based estimate</small><strong>${escapeHtml(headline)}</strong></div><div class="dashboard-preview-goal-visual"><div class="dashboard-preview-goal-track" aria-label="${Math.round(model.percent || 0)} percent of the way to goal"><span style="width:${percent}%"></span></div></div><div class="dashboard-preview-goal-foot"><span>${model.ready ? `${formatWeight(model.currentWeight)} → ${formatWeight(model.goalWeight)}` : supporting}</span><strong>${model.status === "scheduled" ? `~${model.weeks} wk` : "Details"}</strong></div></button>`;
}

export function openGoalTimeline(trigger = document.activeElement) {
    const model = getGoalTimelineViewModel();
    if (!model.configured) return;
    returnFocus = trigger instanceof HTMLElement ? trigger : null;
    document.getElementById(SCREEN_ID)?.remove();
    const screen = document.createElement("section");
    screen.id = SCREEN_ID;
    screen.className = "goal-timeline-screen";
    screen.setAttribute("role", "dialog");
    screen.setAttribute("aria-modal", "true");
    screen.setAttribute("aria-labelledby", "goal-timeline-title");
    screen.innerHTML = detailMarkup(model);
    document.body.appendChild(screen);
    document.body.classList.add("goal-timeline-open");
    screen.querySelector("[data-goal-timeline-close]")?.focus();
}

export function closeGoalTimeline({ restoreFocus = true } = {}) {
    document.getElementById(SCREEN_ID)?.remove();
    document.body.classList.remove("goal-timeline-open");
    if (restoreFocus && returnFocus?.isConnected) returnFocus.focus();
    returnFocus = null;
}

function detailMarkup(model) {
    const date = timelineHeadline(model, false);
    const progress = Number(model.percent || 0).toFixed(1);
    const currentPosition = Math.min(100, Math.max(0, Number(model.percent || 0)));
    const actual = Number.isFinite(model.actualRateLbPerWeek)
        ? `${model.actualRateStatus === "preliminary" ? "Preliminary · " : ""}${formatRate(model.actualRateLbPerWeek)}`
        : "Calibrating";
    const weeks = model.status === "scheduled" ? `About ${model.weeks} week${model.weeks === 1 ? "" : "s"}` : timelineSupportingCopy(model);

    return `<header class="goal-timeline-header"><button type="button" data-goal-timeline-close aria-label="Close goal timeline">‹</button><div><small>${escapeHtml(model.phaseLabel)}</small><h2 id="goal-timeline-title">Goal Timeline</h2></div></header><main class="goal-timeline-body"><section class="goal-timeline-hero"><span>Estimated goal date</span><strong>${escapeHtml(date)}</strong><p>${escapeHtml(weeks)}</p><div class="goal-timeline-optimistic"><span aria-hidden="true">ⓘ</span><p><strong>Trend-based estimate</strong>This projection assumes your current smoothed weight-change rate continues. Plateaus, water-weight changes, missed targets, and future phase changes can move the date.</p></div></section><section class="goal-timeline-progress-card"><div class="goal-timeline-progress-head"><span>Progress to goal</span><strong>${Math.round(model.percent || 0)}%</strong></div><div class="goal-timeline-route" aria-label="${Math.round(model.percent || 0)} percent of the way from start weight to goal weight"><span class="goal-timeline-route-fill" style="width:${progress}%"></span><i class="goal-timeline-current-marker" style="left:${currentPosition}%"></i></div><div class="goal-timeline-route-labels"><span><small>Start</small><strong>${formatWeight(model.startWeight)}</strong></span><span class="current"><small>Current</small><strong>${formatWeight(model.currentWeight)}</strong></span><span><small>Goal</small><strong>${formatWeight(model.goalWeight)}</strong></span></div><div class="goal-timeline-remaining"><span>Remaining</span><strong>${formatWeight(model.remainingLb)}</strong></div></section><section class="goal-timeline-pace-card"><div><span>Original target pace</span><strong>${formatRate(model.selectedRateLbPerWeek)}</strong><small>Original plan</small></div><div><span>Current trend</span><strong>${escapeHtml(actual)}</strong><small>${model.actualRateStatus === "actual" ? "Used for this estimate" : "Updates as weigh-ins build"}</small></div></section><button type="button" class="goal-timeline-edit" data-goal-timeline-edit>Edit goal &amp; pace</button></main>`;
}

function timelineHeadline(model, compact) {
    if (model.status === "scheduled") return formatDate(model.estimatedDate, compact);
    if (model.status === "reached") return "Goal reached";
    if (model.status === "rate_missing") return compact ? "Calibrating" : "Collecting trend data";
    if (model.status === "maintenance") return compact ? "No target date" : "No date at maintenance";
    if (model.status === "wrong_direction") return compact ? "Trend moving away" : "Trend moving away from goal";
    return compact ? "Add a weigh-in" : "More weight data needed";
}

function timelineSupportingCopy(model) {
    if (model.status === "reached") return "Your current trend weight has reached this goal.";
    if (model.status === "rate_missing") return "More weigh-ins are needed to estimate a date.";
    if (model.status === "maintenance") return "Your current trend is flat; a date is not yet available.";
    if (model.status === "wrong_direction") return "Your current weight trend is moving away from this goal.";
    return "A current and starting weight are needed to calculate a date.";
}

function refreshOpenTimeline() {
    const open = document.getElementById(SCREEN_ID);
    if (open) open.innerHTML = detailMarkup(getGoalTimelineViewModel());
}

function openGoalSettings() {
    closeGoalTimeline({ restoreFocus: false });
    document.getElementById("dashboard-insights-analytics-screen")?.remove();
    document.body.classList.remove("dashboard-insights-open");
    document.querySelector('.nav-btn[data-page="energy"]')?.click();
    revealGoalSettings();
}

function revealGoalSettings(attempt = 0) {
    document.querySelector('[data-calories-tab="plan"]')?.click();
    document.querySelector('[data-nutrition-view="goals"]')?.click();
    const panel = document.querySelector('[data-calories-panel="plan"], [data-planner-view="goals"]');
    if (panel && !panel.hidden) {
        panel.scrollIntoView({ block: "start", behavior: "smooth" });
        window.setTimeout(() => document.getElementById("nutrition-phase-goal-weight")?.focus(), 350);
        return;
    }
    if (attempt < 30) window.setTimeout(() => revealGoalSettings(attempt + 1), 75);
}

function formatWeight(value) {
    if (value === null || value === undefined || value === "" || !Number.isFinite(Number(value))) return "—";
    const shown = displayMass(value, 1);
    return Number.isFinite(shown) ? `${shown.toFixed(1)} ${massUnit()}` : "—";
}

function formatRate(value) {
    if (value === null || value === undefined || value === "") return "Not set";
    const number = Number(value);
    if (!Number.isFinite(number)) return "Not set";
    const shown = displayMass(Math.abs(number), 2);
    const formatted = Number(shown).toFixed(2).replace(/0$/, "").replace(/\.0$/, "");
    return `${number > 0 ? "+" : number < 0 ? "−" : ""}${formatted} ${massUnit()}/week`;
}

function formatDate(key, compact = false) {
    if (!key) return "—";
    const date = new Date(`${key}T12:00:00`);
    return new Intl.DateTimeFormat(undefined, compact
        ? { month: "short", day: "numeric", year: "numeric" }
        : { month: "long", day: "numeric", year: "numeric" }).format(date);
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-goal-timeline-open]");
    if (trigger) {
        openGoalTimeline(trigger);
        return;
    }
    if (event.target.closest("[data-goal-timeline-close]")) {
        closeGoalTimeline();
        return;
    }
    if (event.target.closest("[data-goal-timeline-edit]")) openGoalSettings();
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && document.getElementById(SCREEN_ID)) {
        event.stopImmediatePropagation();
        closeGoalTimeline();
    }
});

[
    "pageshow",
    "levelup:weight-updated",
    "levelup:nutrition-updated",
    "levelup:nutrition-phase-updated",
    "levelup:current-goal-updated",
    "levelup:units-changed",
    "levelup:app-features-updated"
].forEach(name => window.addEventListener(name, refreshOpenTimeline));
