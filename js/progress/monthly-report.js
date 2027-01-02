import { calculateWorkoutVolume } from "../workouts/volume-calculator.js?v=two-dumbbells-1";
import { isSimulatedLocked, openProPreview } from "../core/membership-simulator.js";
import { getAllExercises } from "../workouts/exercise-library.js?v=exercise-library-catalogue-2";
import { getExerciseImpacts } from "../workouts/plan-muscle-volume.js?v=plan-volume-shared-1";
import { calculatePrCounts } from "../workouts/workout-pr-badges.js?v=monthly-report-1";
import { readFoodLog, summarizeEntries } from "../nutrition/food-log-data.js?v=food-search-freeze-fix-1";
import { getNutritionMacroPreference, getNutritionPlan, getNutritionProfile } from "../nutrition/nutrition-storage.js?v=food-log-macro-bars-1";
import { calculateMacroTargets, poundsToKg } from "../nutrition/tdee-calculator.js?v=food-log-macro-bars-1";
import { isNutritionEnabled } from "../core/app-feature-preferences.js?v=nutrition-feature-choice-1";
import { calculateTrendWeightSeries, calculateVisibleWeightTrend, normalizeWeightEntries } from "../core/weight-trend.js?v=smoothed-visible-trend-1";
import { getEnergyBalanceState } from "../nutrition/energy-balance-state.js?v=energy-balance-range-1";
import { DETAILED_BODY_TEST } from "../core/detailed-anatomy.js?v=body-test-2";
import { monthlyVolumeAnatomyMarkup, monthlyVolumePdfData, encodePdfJpeg, PDF_LOGO_MAX_CHARS } from "./monthly-report-anatomy.js?v=pdf-size-1";
import { getAnatomyConfig } from "../core/anatomy-profile.js?v=female-recovery-parity-1";
import { drawSharedWeightTrendChart } from "./weight-trend-chart.js?v=progress-range-first-paint-1";
import { drawSharedCalorieExpenditureChart } from "../nutrition/tdee-calorie-expenditure-carousel.js?v=energy-balance-range-3";
import { shareNativePdfFile, shareNativeImageFile } from "../core/native-capabilities.js?v=monthly-pdf-report-2";


const SESSION_KEY = "forge_workout_sessions";
const WEIGHT_KEY = "forge_weight_entries";
const PHASES_KEY = "level_up_nutrition_phases";
const SNAPSHOT_KEY = "level_up_monthly_report_snapshots_v1";
const SEEN_KEY = "level_up_monthly_report_seen_v1";
const DISMISSED_KEY = "level_up_monthly_report_dismissed_v1";
const DAY_MS = 86400000;
const REPORT_VERSION = 1;
const STYLE_ID = "level-up-monthly-report-style";

// Mount Reports as its own destination. Never render or hide Progress beneath it.
export function initializeMonthlyReports(root, { monthKey = null, backLabel = "More", onBack, onAnnualReview } = {}) {
    ensureStyles();
    const options = { backLabel, onBack, onAnnualReview };
    const requested = availableMonths().includes(monthKey) ? monthKey : null;
    const preferred = requested || preferredMonthKey();
    const screen = document.createElement("section");
    screen.className = "monthly-report-screen";
    screen.dataset.monthlyReportScreen = "";
    screen.innerHTML = renderHub(preferred, backLabel);
    root.replaceChildren(screen);
    bindHub(screen, options, preferred);
    if (requested) renderReportView(screen, options, requested);
    scrollMonthlyReportToTop();
}

export function initializeMonthlyReportDashboardPrompt(root = document) {
    ensureStyles();
    const now = new Date();
    if (now.getDate() > 7) return;
    const previous = shiftMonth(monthKeyForDate(now), -1);
    if (!monthHasMeaningfulData(previous) || isReportDismissed(previous)) return;

    const host = root.querySelector ? (root.querySelector("#content") || root) : root;
    if (!host || host.querySelector("[data-monthly-report-dashboard]")) return;

    const report = buildMonthlyReport(previous);
    const card = document.createElement("section");
    card.className = "monthly-report-dashboard-card";
    card.dataset.monthlyReportDashboard = "";
    card.innerHTML =
        '<button class="monthly-report-prompt-close" type="button" data-monthly-prompt-close aria-label="Dismiss ' + escapeHtml(report.label) + ' report prompt">×</button>' +
        '<div><span class="eyebrow">MONTHLY REPORT</span>' +
        '<strong>Your ' + escapeHtml(report.label) + ' report is complete</strong>' +
        '<p>See what improved and what to focus on next.</p></div>' +
        '<button class="primary-btn" type="button" data-monthly-dashboard-view>View Report</button>';
    const first = host.firstElementChild;
    if (first) first.insertAdjacentElement("afterend", card);
    else host.prepend(card);

    const button = card.querySelector("[data-monthly-dashboard-view]");
    if (button) button.addEventListener("click", function () {
        document.dispatchEvent(new CustomEvent("levelup:navigate", {
            detail: { page: "monthly-reports", reportMonth: previous, reportOrigin: "home" }
        }));
    });
    const close = card.querySelector("[data-monthly-prompt-close]");
    if (close) close.addEventListener("click", function () {
        dismissReportPrompt(previous);
        showDismissedMessage(card);
    });
}

function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const link = document.createElement("link");
    link.id = STYLE_ID;
    link.rel = "stylesheet";
    link.href = "css/monthly-report.css?v=ios-monthly-report-2";
    document.head.appendChild(link);
}

function dismissedMonths() {
    return new Set(readArray(DISMISSED_KEY));
}

function isReportDismissed(monthKey) {
    return dismissedMonths().has(monthKey);
}

function dismissReportPrompt(monthKey) {
    const months = dismissedMonths();
    months.add(monthKey);
    localStorage.setItem(DISMISSED_KEY, JSON.stringify(Array.from(months).slice(-36)));
}

function showDismissedMessage(card) {
    if (!card) return;
    card.innerHTML = '<div class="monthly-report-dismissed-note"><strong>Report prompt hidden</strong><span>You can reopen Monthly Reports anytime in More → Health & records.</span></div>';
    window.setTimeout(function () {
        if (card && card.isConnected) card.remove();
    }, 3200);
}

function scrollMonthlyReportToTop() {
    // In native Elevate, #app is the scroll container, not the window.
    const app = document.getElementById("app");
    if (app) app.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: "auto" });
}

function renderHub(preferred, backLabel) {
    const months = availableMonths();
    const chosen = months.indexOf(preferred) >= 0 ? preferred : months[0];
    const report = buildMonthlyReport(chosen);
    const previous = months.filter(function (month) { return month !== chosen; });
    const hasAnnualReview = hasAnnualReviewActivity(2026);
    return '<header class="monthly-report-screen-head">' +
        '<button type="button" class="monthly-report-back" data-monthly-hub-back>← ' + escapeHtml(backLabel) + '</button>' +
        '<span class="eyebrow">LEVEL UP REPORTS</span><h2>Reports</h2>' +
        '<p>Your monthly performance reports' + (hasAnnualReview ? ' and annual recap.' : '.') + '</p></header>' +
        '<section class="monthly-report-featured"><div><span>' + (report.isCurrent ? "CURRENT MONTH" : "LATEST REPORT") + '</span>' +
        '<h3>' + escapeHtml(report.label) + '</h3><p>' + escapeHtml(hubSummary(report)) + '</p></div>' +
        '<button class="primary-btn" type="button" data-monthly-view="' + chosen + '">View Report</button></section>' +
        (hasAnnualReview ? '<button type="button" class="monthly-report-history-row annual-report-entry" data-annual-review-reopen><span><strong>2026 Year in Review</strong><small>Revisit your animated annual recap</small></span><b aria-hidden="true">›</b></button>' : '') +
        '<div class="monthly-report-history-head"><h3>Previous Reports</h3><small>Rebuilt from your saved Level Up history</small></div>' +
        '<div class="monthly-report-history">' +
        (previous.length ? previous.map(function (month) { return renderHistoryRowForMonth(month); }).join("") :
        '<p class="monthly-report-empty">Previous months will appear here as you build history.</p>') +
        '</div>';
}

function renderHistoryRowForMonth(monthKey) {
    const sessions = readArray(SESSION_KEY).filter(function (session) { return session && session.isDemo !== true && inMonth(session.date, monthKey); });
    const weights = readArray(WEIGHT_KEY).filter(function (entry) { return validWeight(entry) && inMonth(entry.date, monthKey); }).sort(byDate);
    const bits = [];
    if (sessions.length) bits.push(sessions.length + " workout" + (sessions.length === 1 ? "" : "s"));
    if (weights.length >= 2) bits.push(formatSigned(Number(weights[weights.length - 1].weight) - Number(weights[0].weight), 1) + " lb");
    const foodDays = Object.keys(readFoodLog() || {}).filter(function (key) { return inMonth(key, monthKey); }).length;
    if (!bits.length && foodDays) bits.push(foodDays + " nutrition days");
    return '<button type="button" class="monthly-report-history-row" data-monthly-view="' + monthKey + '">' +
        '<span><strong>' + escapeHtml(labelForMonth(monthKey)) + '</strong><small>' + escapeHtml(bits.join(" · ") || "Report available") + '</small></span><b>›</b></button>';
}

function bindHub(screen, options, preferred) {
    const back = screen.querySelector("[data-monthly-hub-back]");
    if (back) back.addEventListener("click", function () { closeMonthlyScreen(screen, options); });
    const annual = screen.querySelector("[data-annual-review-reopen]");
    if (annual) annual.addEventListener("click", function () { options.onAnnualReview?.(annual); });
    screen.querySelectorAll("[data-monthly-view]").forEach(function (button) {
        button.addEventListener("click", function () { renderReportView(screen, options, button.dataset.monthlyView || preferred); });
    });
}

function renderReportView(screen, options, monthKey) {
    const report = buildMonthlyReport(monthKey);
    markSeen(monthKey);
    if (!report.isCurrent) screen.dataset.reviewedMonth = monthKey;
    screen.innerHTML = renderReport(report);
    bindReport(screen, options, report);
    if (!report.isCurrent) window.dispatchEvent(new CustomEvent('levelup:monthly-report-reviewed', {detail:{monthKey}}));
    scrollMonthlyReportToTop();
}

function closeMonthlyScreen(screen, options) {
    const reviewed = screen.dataset.reviewedMonth;
    if (reviewed && reviewed !== monthKeyForDate(new Date())) dismissReportPrompt(reviewed);
    options.onBack?.();
}

function renderReport(report) {
    const tabs = reportTabs(report);
    return '<header class="monthly-report-view-head">' +
        '<button type="button" class="monthly-report-back" data-monthly-report-back>← Reports</button></header>' +
        '<nav class="monthly-report-section-nav" aria-label="Monthly report sections">' +
            tabs.map(function (tab, index) {
                return '<button type="button" data-report-tab="' + tab.id + '" aria-pressed="' + (index === 0 ? "true" : "false") + '">' + escapeHtml(tab.label) + '</button>';
            }).join("") +
        '</nav>' +
        '<div class="monthly-report-panel-host" data-monthly-report-panel></div>' +
        '<footer class="monthly-report-footer-actions"><button class="secondary-btn" type="button" data-monthly-share>Share Summary</button>' +
        '<button class="primary-btn" type="button" data-monthly-pdf>Export Full PDF</button><p data-monthly-export-status aria-live="polite"></p></footer>';
}

function reportTabs(report) {
    const tabs = [{ id: "overview", label: "Overview" }];
    if (report.training.workouts) tabs.push({ id: "training", label: "Training" });
    if (report.strength.available) tabs.push({ id: "strength", label: "Strength" });
    if (report.muscles.available) tabs.push({ id: "muscles", label: "Monthly Volume" });
    if (report.weight.available) tabs.push({ id: "weight", label: "Weight" });
    if (report.nutrition.available) tabs.push({ id: "nutrition", label: "Nutrition" });
    tabs.push({ id: "focus", label: "Focus" });
    return tabs;
}

function renderOverviewPanel(report) {
    let extras = "";
    if (report.nutrition.available) extras += '<div><span>Avg calories</span><strong>' + Math.round(report.nutrition.averageCalories).toLocaleString() + '</strong></div>';
    if (report.weight.available) extras += '<div><span>Weekly trend</span><strong>' + (Number.isFinite(report.weight.weeklyRate) ? formatSigned(report.weight.weeklyRate, 2) + " lb/wk" : "—") + '</strong></div>';

    return '<section class="monthly-report-hero monthly-report-single-card">' +
        '<img src="assets/home-icons/elevate-gradient.png" alt="Level Up" class="monthly-report-logo">' +
        '<span class="eyebrow">' + (report.isCurrent ? "MONTH IN PROGRESS" : "MONTHLY PERFORMANCE REPORT") + '</span>' +
        '<h1>' + escapeHtml(report.label) + '</h1><p>' + escapeHtml(report.overviewLine) + '</p>' +
        '<div class="monthly-report-hero-metrics">' + heroMetrics(report) + '</div>' +
        (report.weight.available ? '<div class="monthly-report-hero-highlight"><span>Trend weight</span><strong>' + report.weight.end.toFixed(1) + ' lb</strong></div>' : '') +
        '<div class="monthly-report-overview">' + overviewMetrics(report, extras) + '</div>' +
    '</section>';
}

function renderFocusPanel(report) {
    if (report.isCurrent) return '<section class="monthly-report-card monthly-report-focus monthly-report-single-card"><div class="monthly-report-card-head"><div><span class="eyebrow">MONTH IN PROGRESS</span><h2>Focus available after month-end</h2><p>Your wins and next-month priorities will be available once ' + escapeHtml(report.label) + ' is complete.</p></div></div></section>';
    return '<section class="monthly-report-card monthly-report-focus monthly-report-single-card">' +
        '<div class="monthly-report-card-head"><div><span class="eyebrow">MONTHLY TAKEAWAYS</span><h2>What improved & what comes next</h2><p>Wins first, then a maximum of three data-backed priorities.</p></div></div>' +
        '<div class="monthly-improvement-grid">' +
            (report.improvements.length ? report.improvements : [{ title: "Consistency", value: report.training.workouts + " workouts", note: "Your monthly baseline" }]).slice(0,3).map(function (item) {
                return '<article><span>' + escapeHtml(item.title) + '</span><strong>' + escapeHtml(item.value) + '</strong><p>' + escapeHtml(item.note) + '</p></article>';
            }).join("") +
        '</div>' +
        '<div class="monthly-focus-list">' + report.recommendations.map(function (item, index) {
            return '<article><b>0' + (index + 1) + '</b><div><strong>' + escapeHtml(item.title) + '</strong><p>' + escapeHtml(item.reason) + '</p><span>Target: ' + escapeHtml(item.target) + '</span></div></article>';
        }).join("") + '</div>' +
        '<div class="monthly-keep-doing"><h3>Keep doing</h3>' + report.keepDoing.map(function (item) { return '<p>✓ ' + escapeHtml(item) + '</p>'; }).join("") + '</div>' +
    '</section>';
}

function renderReportPanel(report, key) {
    if (key === "training") return renderConsistency(report);
    if (key === "strength") return renderStrength(report);
    if (key === "muscles") return renderMuscles(report);
    if (key === "weight") return renderWeight(report);
    if (key === "nutrition") return renderNutrition(report);
    if (key === "focus") return renderFocusPanel(report);
    return renderOverviewPanel(report);
}

function showReportPanel(screen, report, key) {
    const host = screen.querySelector("[data-monthly-report-panel]");
    if (!host) return;
    host.innerHTML = renderReportPanel(report, key);
    screen.querySelectorAll("[data-report-tab]").forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.dataset.reportTab === key));
    });
    bindPanelInteractions(host, report, key);
}

function bindPanelInteractions(host, report, key) {
    if (key === "weight" && report.weight.available) {
        requestAnimationFrame(function () {
            const canvas = host.querySelector("[data-monthly-weight-chart]");
            if (!canvas) return;
            drawSharedWeightTrendChart(canvas, {
                entries: report.weight.entries,
                trendSeries: report.weight.trendSeries,
                goalWeight: report.weight.goalWeight,
                startDate: report.weight.startDate,
                endDate: report.weight.endDate,
                label: report.label
            });
        });
    }

    if (key === "nutrition" && report.nutrition.available) {
        requestAnimationFrame(function () {
            const canvas = host.querySelector("[data-monthly-energy-chart]");
            if (!canvas) return;
            drawSharedCalorieExpenditureChart(canvas, {
                points: report.nutrition.chartPoints,
                startDate: report.nutrition.startDate,
                endDate: report.nutrition.endDate
            });
        });
    }

    if (key === "strength" && report.strength.available) {
        const swipe = host.querySelector("[data-monthly-strength-swipe]");
        const label = host.querySelector("[data-strength-page-label]");
        if (swipe && label) {
            swipe.addEventListener("scroll", function () {
                const width = Math.max(1, swipe.clientWidth);
                const page = Math.max(0, Math.min(Math.round(swipe.scrollLeft / width), Math.ceil(report.strength.improvements.length / 5) - 1));
                label.textContent = (page + 1) + " / " + Math.ceil(report.strength.improvements.length / 5);
            }, { passive: true });
        }
    }

    if (key === "muscles" && report.muscles.available) {
        const flip = host.querySelector("[data-monthly-anatomy-flip]");
        if (flip) flip.addEventListener("click", function () {
            const nextSide = flip.dataset.side === "back" ? "front" : "back";
            flip.dataset.side = nextSide;
            flip.innerHTML = monthlyAnatomyMarkup(report, nextSide);
            flip.setAttribute("aria-label", "Show " + (nextSide === "front" ? "back" : "front") + " muscle view");
        });
    }
}

function metricBlock(value, label) {
    return '<div><strong>' + escapeHtml(value) + '</strong><span>' + escapeHtml(label) + '</span></div>';
}

function heroMetrics(report) {
    const items = [];
    if (report.training.workouts) {
        items.push(metricBlock(report.training.workouts, "Workouts"));
        if (report.prCount) items.push(metricBlock(report.prCount, "PRs"));
        items.push(metricBlock(report.training.activeDays, "Active days"));
        items.push(metricBlock(report.training.workingSets, "Working sets"));
    }
    if (report.weight.available && items.length < 4) items.push(metricBlock(formatSigned(report.weight.change, 1) + " lb", "Trend change"));
    if (report.nutrition.available && items.length < 4) items.push(metricBlock(Math.round(report.nutrition.averageCalories).toLocaleString(), "Avg calories"));
    if (report.nutrition.available && items.length < 4) items.push(metricBlock(Math.round(report.nutrition.averageProtein) + " g", "Avg protein"));
    if (!items.length) items.push(metricBlock("—", "Log data to build report"));
    return items.slice(0, 4).join("");
}

function overviewMetrics(report, extras) {
    let html = "";
    if (report.training.workouts) {
        html += '<div><span>Training time</span><strong>' + formatDuration(report.training.durationMinutes) + '</strong></div>';
        html += '<div><span>Average training per week</span><strong>' + report.training.workoutsPerWeek.toFixed(1) + ' workouts/week</strong></div>';
    }
    html += extras || "";
    if (!html) html = '<div><span>Report status</span><strong>Building history</strong></div>';
    return html;
}

function renderConsistency(report) {
    const days = daysInMonth(report.monthKey);
    const workoutDays = new Set(report.training.sessions.map(function (session) { return String(session.date || ""); }));
    const parts = report.monthKey.split("-").map(Number);
    const firstWeekday = new Date(parts[0], parts[1] - 1, 1, 12).getDay();
    const todayKey = localDate();
    const cells = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push('<span class="is-empty"></span>');
    for (let day = 1; day <= days; day += 1) {
        const key = report.monthKey + "-" + String(day).padStart(2, "0");
        const classes = [];
        if (workoutDays.has(key)) classes.push("is-workout");
        if (key > todayKey) classes.push("is-future");
        cells.push('<span class="' + classes.join(" ") + '">' + day + '</span>');
    }
    const delta = report.training.previousWorkouts == null ? null : report.training.workouts - report.training.previousWorkouts;
    return '<section class="monthly-report-card" id="monthly-section-consistency">' +
        '<div class="monthly-report-card-head"><div><span class="eyebrow">CONSISTENCY</span><h2>Training consistency</h2><p>Every completed workout across the month.</p></div>' +
        '<strong>' + report.training.workoutsPerWeek.toFixed(1) + '<small>/week</small></strong></div>' +
        '<div class="monthly-calendar-weekdays"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>' +
        '<div class="monthly-calendar-grid">' + cells.join("") + '</div>' +
        '<div class="monthly-graph-legend"><span><i class="is-workout-day"></i>Completed workout day</span></div>' +
        '<div class="monthly-report-three">' +
            metricBlock(report.training.workouts, "Workouts") +
            metricBlock(formatDuration(report.training.durationMinutes), "Training time") +
            metricBlock(report.training.longestStreak, "Day streak") +
        '</div>' +
        (delta != null && delta !== 0 ? '<p class="monthly-report-insight">' + (delta > 0 ? "↑" : "↓") + " " + Math.abs(delta) + " workout" + (Math.abs(delta) === 1 ? "" : "s") + " " + (delta > 0 ? "more" : "fewer") + " than " + escapeHtml(labelForMonth(shiftMonth(report.monthKey, -1))) + '.</p>' : '') +
    '</section>';
}

function renderStrength(report) {
    const pages = chunk(report.strength.improvements, 5);
    return '<section class="monthly-report-card" id="monthly-section-strength">' +
        '<div class="monthly-report-card-head"><div><span class="eyebrow">STRENGTH</span><h2>You got stronger</h2><p>Every lift with a measurable first-to-latest improvement this month, strongest gains first.</p></div>' +
        '<strong>' + report.prCount + '<small>PRs</small></strong></div>' +
        '<div class="monthly-strength-swipe" data-monthly-strength-swipe>' +
            pages.map(function (page, pageIndex) {
                return '<div class="monthly-strength-page" data-strength-page="' + pageIndex + '">' +
                    barRows(page.map(function (item) { return { label: item.name, value: item.percent, suffix: "%" }; }), page.length, report.strength.improvements[0] && report.strength.improvements[0].percent) +
                '</div>';
            }).join("") +
        '</div>' +
        (pages.length > 1 ? '<div class="monthly-strength-pager"><span data-strength-page-label>1 / ' + pages.length + '</span><small>Swipe for more lifts</small></div>' : '') +
        '<div class="monthly-graph-legend"><span><i class="is-strength-gain"></i>Estimated strength change vs first comparable session</span></div>' +
        (report.strength.best ? '<div class="monthly-pr-highlight"><span>BIGGEST IMPROVEMENT</span><strong>' + escapeHtml(report.strength.best.name) + '</strong><b>+' + report.strength.best.percent.toFixed(1) + '%</b></div>' : '') +
    '</section>';
}

function renderMuscles(report) {
    const monthly = report.muscles.rows;
    return '<section class="monthly-report-card monthly-report-single-card" id="monthly-section-muscles">' +
        '<div class="monthly-report-card-head"><div><span class="eyebrow">MONTHLY VOLUME</span><h2>Monthly Muscle Volume</h2>' +
        '<p>Effective set credits accumulated during this report month. Tap the anatomy to flip between front and back.</p></div></div>' +
        '<div class="monthly-muscle-visual">' +
            '<button class="monthly-anatomy-flip" type="button" data-monthly-anatomy-flip data-side="front" aria-label="Show back muscle view">' + monthlyAnatomyMarkup(report, "front") + '</button>' +
            '<div class="monthly-muscle-bars">' + barRows(monthly.map(function (row) { return { label: row.name, value: row.sets, suffix: " sets" }; }), monthly.length) + '</div>' +
        '</div>' +
    '</section>';
}

function reportMuscleColor() {
    return getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#175bb5";
}

function monthlyAnatomyMarkup(report, side) {
    const config = getAnatomyConfig(side);
    if (DETAILED_BODY_TEST) {
        return '<span class="monthly-anatomy-side">' + (side === "front" ? "Front" : "Back") + '</span>' +
            monthlyVolumeAnatomyMarkup(report.muscles.rows, config.sex, side) + '<small>Tap to flip</small>';
    }
    const volume = new Map(report.muscles.rows.map(function (row) { return [row.name, row.sets]; }));
    const overlays = Object.entries(config.regions).flatMap(function (entry) {
        const muscle = entry[0];
        const ids = entry[1];
        const sets = Number(volume.get(muscle) || 0);
        const intensity = sets > 0 ? 1 : 0;
        return ids.map(function (id) {
            const href = config.asset + "#" + id;
            return '<use href="' + href + '" xlink:href="' + href + '" class="monthly-anatomy-muscle" style="--monthly-muscle-intensity:' + intensity.toFixed(3) + '"/>';
        });
    }).join("");
    return '<span class="monthly-anatomy-side">' + (side === "front" ? "Front" : "Back") + '</span>' +
        '<svg class="monthly-anatomy-svg" viewBox="' + config.viewBox + '" role="img" aria-label="' + (side === "front" ? "Front" : "Back") + ' monthly muscle volume" xmlns:xlink="http://www.w3.org/1999/xlink">' +
            '<image href="' + config.asset + '" xlink:href="' + config.asset + '" x="' + config.imageX + '" y="0" width="960" height="1920" preserveAspectRatio="xMidYMid meet"/>' +
            overlays +
        '</svg><small>Tap to flip</small>';
}

function renderWeight(report) {
    return '<section class="monthly-report-card monthly-report-single-card" id="monthly-section-weight">' +
        '<div class="monthly-report-card-head"><div><span class="eyebrow">BODY WEIGHT</span><h2>Weight & goal</h2><p>Uses the same smoothed Trend Weight and Weekly Trend calculations as Weight Progress.</p></div>' +
        '<strong>' + report.weight.end.toFixed(1) + '<small>trend lb</small></strong></div>' +
        '<div class="monthly-shared-chart-shell"><canvas data-monthly-weight-chart aria-label="Monthly weight trend"></canvas></div>' +
        '<div class="monthly-report-four">' +
            smallStat("Trend at start", report.weight.start.toFixed(1) + " lb") +
            smallStat("Current trend", report.weight.end.toFixed(1) + " lb") +
            smallStat("Trend change", formatSigned(report.weight.change, 1) + " lb") +
            smallStat(report.weight.rateLabel || "Weekly Trend", Number.isFinite(report.weight.weeklyRate) ? formatSigned(report.weight.weeklyRate, 2) + " lb/wk" : "Need more data") +
        '</div><p class="monthly-report-insight">' + escapeHtml(report.weight.insight) + '</p></section>';
}

function renderNutrition(report) {
    const n = report.nutrition;
    return '<section class="monthly-report-card monthly-report-single-card" id="monthly-section-nutrition">' +
        '<div class="monthly-report-card-head"><div><span class="eyebrow">ENERGY BALANCE</span><h2>Calories vs Expenditure</h2><p>The same calorie/expenditure series used in Progress, scoped to this report month.</p></div>' +
        '<strong>' + n.loggedDays + '<small>matched days</small></strong></div>' +
        '<div class="monthly-shared-chart-shell"><canvas data-monthly-energy-chart aria-label="Monthly calories compared with expenditure"></canvas></div>' +
        '<div class="monthly-graph-legend"><span><i class="is-calories"></i>Calories</span><span><i class="is-expenditure"></i>Expenditure</span></div>' +
        '<div class="monthly-report-four">' +
            smallStat("Avg calories", Number.isFinite(n.averageCalories) ? Math.round(n.averageCalories).toLocaleString() : "—") +
            smallStat("Avg expenditure", Number.isFinite(n.averageExpenditure) ? Math.round(n.averageExpenditure).toLocaleString() : "—") +
            smallStat("Energy balance", Number.isFinite(n.averageBalance) ? formatSigned(Math.round(n.averageBalance), 0) + " kcal/day" : "—") +
            smallStat("Avg protein", Number.isFinite(n.averageProtein) ? Math.round(n.averageProtein) + " g" : "—") +
        '</div>' +
        (n.proteinTarget ? '<p class="monthly-report-insight">Protein target reached on <strong>' + n.proteinHitDays + ' of ' + n.loggedDays + '</strong> matched/logged days.</p>' : '') +
    '</section>';
}

function renderImprovement(report) {
    const items = report.improvements.length ? report.improvements : [{ title: "Consistency", value: report.training.workouts + " workouts", note: "Your monthly baseline" }];
    return '<section class="monthly-report-card monthly-report-improved" id="monthly-section-improved">' +
        '<div class="monthly-report-card-head"><div><span class="eyebrow">WHAT IMPROVED</span><h2>Your wins this month</h2><p>Positive movement worth keeping.</p></div></div>' +
        '<div class="monthly-improvement-grid">' + items.slice(0,3).map(function (item) {
            return '<article><span>' + escapeHtml(item.title) + '</span><strong>' + escapeHtml(item.value) + '</strong><p>' + escapeHtml(item.note) + '</p></article>';
        }).join("") + '</div></section>';
}

function renderFocus(report) {
    if (report.isCurrent) return renderFocusPanel(report);
    const nextLabel = labelForMonth(shiftMonth(report.monthKey, 1), true);
    return '<section class="monthly-report-card monthly-report-focus" id="monthly-section-focus">' +
        '<div class="monthly-report-card-head"><div><span class="eyebrow">NEXT MONTH</span><h2>Focus for ' + escapeHtml(nextLabel) + '</h2>' +
        '<p>A maximum of three priorities with enough supporting data.</p></div></div>' +
        '<div class="monthly-focus-list">' + report.recommendations.map(function (item, index) {
            return '<article><b>0' + (index + 1) + '</b><div><strong>' + escapeHtml(item.title) + '</strong><p>' + escapeHtml(item.reason) + '</p><span>Target: ' + escapeHtml(item.target) + '</span></div></article>';
        }).join("") + '</div>' +
        '<div class="monthly-keep-doing"><h3>Keep doing</h3>' + report.keepDoing.map(function (item) { return '<p>✓ ' + escapeHtml(item) + '</p>'; }).join("") + '</div>' +
    '</section>';
}

function smallStat(label, value) {
    return '<div><span>' + escapeHtml(label) + '</span><strong>' + escapeHtml(value) + '</strong></div>';
}

function bindReport(screen, options, report) {
    const back = screen.querySelector("[data-monthly-report-back]");
    if (back) back.addEventListener("click", function () {
        screen.innerHTML = renderHub(report.monthKey, options.backLabel);
        bindHub(screen, options, report.monthKey);
        scrollMonthlyReportToTop();
    });

    screen.querySelectorAll("[data-report-tab]").forEach(function (button) {
        button.addEventListener("click", function () {
            showReportPanel(screen, report, button.dataset.reportTab || "overview");
        });
    });

    screen.querySelectorAll("[data-monthly-share]").forEach(function (button) {
        button.addEventListener("click", function () { shareReportSummary(report, screen, button); });
    });
    screen.querySelectorAll("[data-monthly-pdf]").forEach(function (button) {
        button.addEventListener("click", function () { exportPdf(report, screen, button); });
    });

    showReportPanel(screen, report, "overview");
}

export function buildMonthlyReport(monthKey) {
    const bounds = monthBounds(monthKey);
    const allSessions = readArray(SESSION_KEY).filter(function (session) { return session && session.isDemo !== true; });
    const sessions = allSessions.filter(function (session) { return inMonth(session.date, monthKey); }).sort(byDate);
    const previousMonth = shiftMonth(monthKey, -1);
    const previousSessions = allSessions.filter(function (session) { return inMonth(session.date, previousMonth); });
    const weights = readArray(WEIGHT_KEY).filter(validWeight).sort(byDate);
    const foodLog = readFoodLog();
    const phase = phaseForMonth(monthKey);
    const training = trainingSummary(sessions, previousSessions, bounds);
    const prCounts = calculatePrCounts(allSessions);
    const prCount = sessions.reduce(function (sum, session) { return sum + Number(prCounts.get(String(session.id)) || 0); }, 0);
    const strength = strengthSummary(sessions);
    const muscles = muscleSummary(sessions, bounds);
    const weight = weightSummary(weights, monthKey, phase);
    const nutrition = nutritionSummary(foodLog, monthKey, phase);
    const rir = rirSummary(sessions);
    const previous = {
        training: trainingSummary(previousSessions, null, monthBounds(previousMonth)),
        nutrition: nutritionSummary(foodLog, previousMonth, phaseForMonth(previousMonth))
    };
    const generatedRecommendations = recommendationEngine({ training: training, muscles: muscles, weight: weight, nutrition: nutrition, rir: rir, previous: previous });
    const generatedKeepDoing = keepDoingEngine({ training: training, strength: strength, weight: weight, nutrition: nutrition, rir: rir });
    const improvements = improvementEngine({ training: training, strength: strength, weight: weight, nutrition: nutrition, previous: previous });
    const isCurrent = monthKey === monthKeyForDate(new Date());
    const snapshot = isCurrent ? null : getOrCreateSnapshot(monthKey, phase, generatedRecommendations, generatedKeepDoing);

    return {
        version: REPORT_VERSION,
        monthKey: monthKey,
        label: labelForMonth(monthKey),
        isCurrent: isCurrent,
        bounds: bounds,
        phase: snapshot && snapshot.phase ? snapshot.phase : phase,
        training: training,
        prCount: prCount,
        strength: strength,
        muscles: muscles,
        weight: weight,
        nutrition: nutrition,
        rir: rir,
        recommendations: snapshot && Array.isArray(snapshot.recommendations) ? snapshot.recommendations : generatedRecommendations,
        keepDoing: snapshot && Array.isArray(snapshot.keepDoing) ? snapshot.keepDoing : generatedKeepDoing,
        improvements: improvements,
        overviewLine: overviewLine(training, strength, weight, nutrition)
    };
}

// Eligibility is a cheap local check. It does not calculate PRs, volume or report charts.
export function hasAnnualReviewActivity(year = 2026) {
    const prefix = String(year) + "-";
    const inYear = date => String(date || "").startsWith(prefix);
    if (readArray(SESSION_KEY).some(session => session && session.isDemo !== true && inYear(session.date))) return true;
    if (readArray(WEIGHT_KEY).some(entry => entry && entry.isDemo !== true && validWeight(entry) && inYear(entry.date))) return true;
    if (!isNutritionEnabled()) return false;
    return Object.entries(readFoodLog() || {}).some(([date, entries]) =>
        inYear(date) && Array.isArray(entries) && entries.some(entry => entry && entry.isDemo !== true));
}

// Annual review uses the same report helpers and workout-volume calculator.
export function buildAnnualReview(year = 2026) {
    const prefix = String(year) + "-";
    const all = readArray(SESSION_KEY).filter(session => session && session.isDemo !== true);
    const sessions = all.filter(session => String(session.date || "").startsWith(prefix)).sort(byDate);
    const days = new Set(sessions.map(session => String(session.date).slice(0, 10)));
    const counts = calculatePrCounts(all);
    const monthlyVolume = Array(12).fill(0);
    let totalVolume = 0;
    const uses = new Map(), lifts = new Map(), programs = new Map(), prDays = new Set();
    for (const session of sessions) {
        const volume = calculateWorkoutVolume(session);
        totalVolume += volume;
        const month = Number(String(session.date).slice(5,7)) - 1;
        if (month >= 0 && month < 12 && Number.isInteger(month)) monthlyVolume[month] += volume;
        if (counts.get(String(session.id)) > 0) prDays.add(String(session.date).slice(0,10));
        const planId = String(session.planId || "");
        const planName = String(session.planName || session.planSnapshot?.name || "").trim();
        if (planName && !session.isOneOff && !session.planSnapshot?.isOneOff && !planId.startsWith("one-off-")) {
            const key = planId || planName;
            const item = programs.get(key) || { name: planName, sessions: 0 };
            item.sessions++;
            programs.set(key,item);
        }
        const exercises = new Set();
        for (const exercise of session.exercises || []) {
            const id = String(exercise.exerciseId || exercise.id || "");
            if (!id || exercise.trackingType === "notes" || !(exercise.sets || []).some(isRecordedSet)) continue;
            exercises.add(id);
            const key = id + "::" + String(exercise.equipmentProfileId || "default");
            for (const set of exercise.sets || []) {
                const weight = Number(set.weight), reps = Number(set.reps);
                if (!(weight > 0 && reps > 0 && Number.isFinite(weight) && Number.isFinite(reps)) ||
                    set.completed === false || set.isWarmup || set.warmup || (set.type || set.setType) === "warmup" || Number(set.durationSeconds) > 0) continue;
                const previous = lifts.get(key);
                if (!previous || weight > previous.weight || (weight === previous.weight && reps > previous.reps)) {
                    const profile = exercise.equipmentProfileName ? " · " + exercise.equipmentProfileName : "";
                    lifts.set(key,{name:exerciseName(id)+profile,weight,reps,date:String(session.date).slice(0,10)});
                }
            }
        }
        for (const id of exercises) uses.set(id, (uses.get(id) || 0) + 1);
    }
    // Calendar weeks begin Monday; UTC date arithmetic avoids DST gaps.
    const weekMs = 7 * 86400000, weeks = new Set();
    for (const day of days) {
        const date = new Date(day + "T00:00:00Z");
        if (!Number.isFinite(date.getTime())) continue;
        weeks.add(date.getTime() - ((date.getUTCDay()+6)%7)*86400000);
    }
    let weeklyStreak=0, run=0, previousWeek=null, bestStart=null, bestEnd=null, runStart=null;
    for (const week of [...weeks].sort((a,b)=>a-b)) {
        if (previousWeek !== null && week-previousWeek===weekMs) run++;
        else {run=1;runStart=week;}
        if(run>weeklyStreak){weeklyStreak=run;bestStart=runStart;bestEnd=week;}
        previousWeek=week;
    }
    const weekDate=value=>new Date(value).toISOString().slice(0,10);
    const favorite = [...uses].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    const weights = readArray(WEIGHT_KEY).filter(entry => entry && entry.isDemo !== true && validWeight(entry) && String(entry.date).startsWith(prefix));
    const foodDays = isNutritionEnabled() ? Object.entries(readFoodLog() || {}).filter(([date, entries]) => date.startsWith(prefix) && Array.isArray(entries) && entries.some(entry => entry && entry.isDemo !== true)).length : 0;
    return {
        year, workouts: sessions.length, activeDays: days.size, streak: longestDateStreak([...days]),
        sets: sessions.reduce((total, session) => total + countRecordedSets(session), 0),
        minutes: sessions.reduce((total, session) => total + Math.max(0, Number(session.durationMinutes) || Number(session.durationMs) / 60000 || 0), 0),
        volume: totalVolume, monthlyVolume,
        prs: sessions.reduce((total, session) => total + (counts.get(String(session.id)) || 0), 0),
        strength: strengthSummary(sessions).best,
        muscles: muscleSummary(sessions, monthBounds(prefix + "12")).rows.filter(row => row.sets > 0),
        favorite: favorite ? { name: exerciseName(favorite[0]), sessions: favorite[1] } : null,
        months: Array.from({length:12}, (_, i) => sessions.filter(session => String(session.date).slice(5,7) === String(i+1).padStart(2,"0")).length),
        foodDays, weighIns: weights.length,
        activeDates:[...days].sort(), prDates:[...prDays].sort(),
        trainingWeeks:[...weeks].sort((a,b)=>a-b).map(weekDate),
        weeklyStreak, streakStart:bestStart===null?null:weekDate(bestStart),
        streakEnd:bestEnd===null?null:weekDate(bestEnd+6*86400000),
        topLifts:[...lifts.values()].sort((a,b)=>b.weight-a.weight || b.reps-a.reps).slice(0,3),
        programs:[...programs.values()].sort((a,b)=>b.sessions-a.sessions || a.name.localeCompare(b.name))
    };
}

function trainingSummary(sessions, previousSessions, bounds) {
    const activeDays = new Set(sessions.map(function (session) { return session.date; }).filter(Boolean));
    const workingSets = sessions.reduce(function (total, session) { return total + countRecordedSets(session); }, 0);
    const durationMinutes = sessions.reduce(function (total, session) {
        return total + Math.max(0, Number(session.durationMinutes) || Number(session.durationMs) / 60000 || 0);
    }, 0);
    const totalDays = daysInMonth(bounds.monthKey);
    const coveredDays = Math.max(1, Math.min(totalDays, bounds.isCurrent ? new Date().getDate() : totalDays));
    return {
        sessions: sessions,
        workouts: sessions.length,
        previousWorkouts: Array.isArray(previousSessions) ? previousSessions.length : null,
        activeDays: activeDays.size,
        workingSets: workingSets,
        durationMinutes: durationMinutes,
        workoutsPerWeek: sessions.length / Math.max(1, coveredDays / 7),
        longestStreak: longestDateStreak(Array.from(activeDays))
    };
}

function strengthSummary(sessions) {
    const records = new Map();
    sessions.forEach(function (session) {
        (session.exercises || []).forEach(function (exercise) {
            if (exercise && exercise.trackingType === "notes") return;
            const id = String(exercise.exerciseId || exercise.id || "");
            if (!id) return;
            const best = bestWeightedSet(exercise.sets || []);
            if (!best) return;
            const profileId = String(exercise.equipmentProfileId || "default");
            const key = id + "::" + profileId;
            if (!records.has(key)) {
                records.set(key, {
                    id: id,
                    name: exerciseName(id) + (profileId !== "default" && exercise.equipmentProfileName ? " · " + exercise.equipmentProfileName : ""),
                    points: []
                });
            }
            records.get(key).points.push({ date: session.date, value: best.e1rm });
        });
    });
    const improvements = Array.from(records.values()).map(function (record) {
        const points = record.points;
        if (points.length < 2) return null;
        points.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
        const first = points[0];
        const last = points[points.length - 1];
        if (!(first.value > 0) || last.value <= first.value) return null;
        return { id: record.id, name: record.name, first: first.value, last: last.value, percent: (last.value - first.value) / first.value * 100 };
    }).filter(Boolean).sort(function (a, b) { return b.percent - a.percent; });
    return { available: improvements.length > 0, improvements: improvements, best: improvements[0] || null };
}

function muscleSummary(sessions, bounds) {
    const totals = new Map();
    sessions.forEach(function (session) {
        (session.exercises || []).forEach(function (exercise) {
            if (exercise && exercise.trackingType === "notes") return;
            const sets = (exercise.sets || []).filter(isRecordedSet).length;
            if (!sets) return;
            getExerciseImpacts(exercise).forEach(function (credit, muscle) {
                totals.set(muscle, (totals.get(muscle) || 0) + sets * credit);
            });
        });
    });

    // Use the same canonical anatomy groups so low/zero-volume muscles never vanish
    // from the monthly breakdown (e.g. Chest remains visible even with few sets).
    const frontGroups = Object.keys(getAnatomyConfig("front").regions || {});
    const backGroups = Object.keys(getAnatomyConfig("back").regions || {});
    const canonical = Array.from(new Set(frontGroups.concat(backGroups).concat(Array.from(totals.keys()))));
    const rows = canonical.map(function (name) {
        return { name: name, sets: round1(totals.get(name) || 0) };
    }).sort(function (a, b) {
        return b.sets - a.sets || a.name.localeCompare(b.name);
    });

    const totalDays = daysInMonth(bounds.monthKey);
    const coveredDays = Math.max(1, Math.min(totalDays, bounds.isCurrent ? new Date().getDate() : totalDays));
    return {
        available: rows.some(function (row) { return row.sets > 0; }),
        rows: rows,
        weeks: coveredDays / 7
    };
}

function weightSummary(allWeights, monthKey, phase) {
    const bounds = monthBounds(monthKey);
    const normalized = normalizeWeightEntries(allWeights).filter(function (entry) { return entry.date <= bounds.end; });
    const monthWeights = normalized.filter(function (entry) { return inMonth(entry.date, monthKey); });
    if (monthWeights.length < 3) return { available: false, count: monthWeights.length };

    const latestEntryDate = monthWeights[monthWeights.length - 1].date;
    const visibleTrend = calculateVisibleWeightTrend(normalized, { endDate: latestEntryDate });
    const fullSeries = calculateTrendWeightSeries(normalized, { endDate: latestEntryDate });
    const trendSeries = fullSeries.filter(function (entry) { return entry.date >= bounds.start && entry.date <= latestEntryDate; });
    if (!trendSeries.length || !Number.isFinite(visibleTrend.trendWeight)) return { available: false, count: monthWeights.length };

    const startTrend = Number(trendSeries[0].weight);
    const endTrend = Number(visibleTrend.trendWeight);
    const change = endTrend - startTrend;
    const weeklyRate = Number.isFinite(visibleTrend.weeklyChange) ? visibleTrend.weeklyChange : null;
    const targetWeeklyRate = finite(phase && phase.targetWeeklyRate);
    const goalWeight = finite(phase && (phase.targetWeight != null ? phase.targetWeight : phase.goalWeight)) != null
        ? finite(phase && (phase.targetWeight != null ? phase.targetWeight : phase.goalWeight))
        : finite(localStorage.getItem("level_up_goal_weight"));

    let insight = "Trend Weight and Weekly Trend match the same smoothed signal used in Weight Progress.";
    if (Number.isFinite(weeklyRate) && Number.isFinite(targetWeeklyRate)) {
        const tolerance = Math.max(0.15, Math.abs(targetWeeklyRate) * 0.3);
        const delta = weeklyRate - targetWeeklyRate;
        if (Math.abs(delta) <= tolerance) insight = "Your current Weekly Trend is close to your selected goal rate.";
        else if (delta > 0) insight = "Your current Weekly Trend is moving faster than your selected goal rate.";
        else insight = "Your current Weekly Trend is moving slower than your selected goal rate.";
    }

    return {
        available: true,
        count: monthWeights.length,
        entries: monthWeights,
        trendSeries: trendSeries,
        startDate: bounds.start,
        endDate: latestEntryDate,
        start: startTrend,
        end: endTrend,
        change: change,
        weeklyRate: weeklyRate,
        rateLabel: visibleTrend.label || "Weekly Trend",
        targetWeeklyRate: targetWeeklyRate,
        goalWeight: goalWeight,
        insight: insight
    };
}

function nutritionSummary(foodLog, monthKey, phase) {
    if (!isNutritionEnabled()) return { available: false, loggedDays: 0 };
    const bounds = monthBounds(monthKey);
    const reportEnd = bounds.isCurrent ? localDate() : bounds.end;
    const state = getEnergyBalanceState({ startDate: bounds.start, endDate: reportEnd });
    const matched = state.matched || [];
    if (matched.length < 4) return { available: false, loggedDays: matched.length };

    const matchedDates = new Set(matched.map(function (point) { return point.date; }));
    const proteinDays = Object.keys(foodLog || {}).filter(function (date) {
        return matchedDates.has(date) && Array.isArray(foodLog[date]) && foodLog[date].length;
    }).sort().map(function (date) {
        const totals = summarizeEntries(foodLog[date]);
        return { date: date, protein: totals.protein };
    });
    const averageProtein = proteinDays.length ? average(proteinDays.map(function (day) { return day.protein; })) : null;
    const proteinTarget = activeProteinTarget();
    const proteinHitDays = proteinTarget ? proteinDays.filter(function (day) { return day.protein >= proteinTarget; }).length : 0;

    return {
        available: true,
        startDate: bounds.start,
        endDate: reportEnd,
        loggedDays: matched.length,
        daily: proteinDays,
        averageCalories: state.averageIntake,
        averageProtein: averageProtein,
        calorieTarget: finite(phase && phase.currentCalories) != null ? finite(phase.currentCalories) :
            finite(phase && phase.startCalories) != null ? finite(phase.startCalories) : finite(getNutritionPlan().calculatedCalories),
        proteinTarget: proteinTarget,
        proteinHitDays: proteinHitDays,
        proteinHitRate: proteinTarget && proteinDays.length ? proteinHitDays / proteinDays.length : null,
        averageExpenditure: state.averageExpenditure,
        averageBalance: state.balance,
        chartPoints: state.visible
    };
}

function rirSummary(sessions) {
    const values = [];
    sessions.forEach(function (session) {
        (session.exercises || []).forEach(function (exercise) {
            (exercise.sets || []).forEach(function (set) {
                const value = finite(set.rir);
                if (value != null) values.push(Math.max(0, Math.min(4, Math.round(value))));
            });
        });
    });
    if (values.length < 8) return { available: false, count: values.length };
    const counts = [0,0,0,0,0];
    values.forEach(function (value) { counts[value] += 1; });
    const percentages = counts.map(function (count) { return count / values.length * 100; });
    return { available: true, count: values.length, counts: counts, percentages: percentages, failureShare: percentages[0] / 100 };
}

function recommendationEngine(context) {
    const training = context.training, muscles = context.muscles, weight = context.weight, nutrition = context.nutrition, rir = context.rir, previous = context.previous;
    const candidates = [];
    if (training.workoutsPerWeek < 2.5 && training.workouts >= 2) {
        candidates.push({ score: 80, title: "Build training consistency", reason: "You averaged " + training.workoutsPerWeek.toFixed(1) + " workouts per week this month.", target: "Aim for a repeatable 3+ sessions/week if that matches your plan." });
    } else if (previous.training.workouts >= 4 && training.workouts <= previous.training.workouts - 3) {
        candidates.push({ score: 72, title: "Restore your normal training rhythm", reason: "You completed " + training.workouts + " workouts versus " + previous.training.workouts + " last month.", target: "Return toward last month’s sustainable frequency." });
    }

    if (muscles.available && muscles.rows.length >= 3) {
        const top = muscles.rows[0];
        const low = muscles.rows.slice().reverse().find(function (row) { return row.sets >= 2; });
        const topWeekly = top.sets / Math.max(1, muscles.weeks);
        const lowWeekly = low ? low.sets / Math.max(1, muscles.weeks) : null;
        if (low && top.name !== low.name && topWeekly >= 8 && lowWeekly < topWeekly * 0.55) {
            candidates.push({ score: 64, title: "Review " + low.name.toLowerCase() + " volume", reason: low.name + " received about " + lowWeekly.toFixed(1) + " effective sets/week versus " + topWeekly.toFixed(1) + " for " + top.name + ".", target: "If it is a priority, add 2–3 effective sets/week before adding more elsewhere." });
        }
    }

    if (nutrition.available && nutrition.proteinTarget && nutrition.proteinHitRate < 0.75) {
        candidates.push({ score: 88, title: "Improve protein consistency", reason: "You reached your protein target on " + nutrition.proteinHitDays + " of " + nutrition.loggedDays + " logged days.", target: "Hit your protein target on at least 6 days/week." });
    }

    if (weight.available && Number.isFinite(weight.weeklyRate) && Number.isFinite(weight.targetWeeklyRate)) {
        const tolerance = Math.max(0.15, Math.abs(weight.targetWeeklyRate) * 0.35);
        const diff = weight.weeklyRate - weight.targetWeeklyRate;
        if (Math.abs(diff) > tolerance) {
            candidates.push({
                score: 92,
                title: diff > 0 ? "Steady the rate of weight change" : "Bring weight change closer to target",
                reason: "Your trend moved " + formatSigned(weight.weeklyRate, 2) + " lb/week against a " + formatSigned(weight.targetWeeklyRate, 2) + " lb/week goal.",
                target: diff > 0 ? "Avoid increasing calories further until the next check-in." : "Use the next nutrition check-in before making a large calorie change."
            });
        }
    }

    if (rir.available && rir.failureShare > 0.35) {
        candidates.push({ score: 70, title: "Use failure more selectively", reason: Math.round(rir.failureShare * 100) + "% of recorded RIR sets finished at 0 RIR.", target: "Keep more compound working sets around 1–2 RIR unless the exercise calls for failure." });
    }

    const chosen = candidates.sort(function (a, b) { return b.score - a.score; }).slice(0, 3).map(function (item) {
        return { title: item.title, reason: item.reason, target: item.target };
    });
    if (!chosen.length) chosen.push({ title: "Keep the plan steady", reason: "The data available this month does not show a strong reason for a major change.", target: "Repeat the habits that are producing consistent training." });
    return chosen;
}

function keepDoingEngine(context) {
    const training = context.training, strength = context.strength, weight = context.weight, nutrition = context.nutrition, rir = context.rir;
    const items = [];
    if (training.workoutsPerWeek >= 3) items.push("Your current training frequency");
    if (strength.available) items.push("The exercises that are still progressing");
    if (nutrition.available && nutrition.proteinHitRate >= 0.8) items.push("Your current protein routine");
    if (weight.available && Number.isFinite(weight.weeklyRate) && Number.isFinite(weight.targetWeeklyRate) &&
        Math.abs(weight.weeklyRate - weight.targetWeeklyRate) <= Math.max(0.15, Math.abs(weight.targetWeeklyRate) * 0.3)) items.push("Your current rate of weight change");
    if (rir.available && rir.failureShare <= 0.25) items.push("Your current effort distribution");
    if (!items.length) items.push("Keep logging consistently so Level Up can make stronger comparisons");
    return items.slice(0, 4);
}

function improvementEngine(context) {
    const training = context.training, strength = context.strength, weight = context.weight, nutrition = context.nutrition, previous = context.previous;
    const items = [];
    if (strength.best) items.push({ title: "Strength", value: "+" + strength.best.percent.toFixed(1) + "%", note: strength.best.name });
    const workoutDelta = previous.training.workouts ? training.workouts - previous.training.workouts : 0;
    if (workoutDelta > 0) items.push({ title: "Consistency", value: "+" + workoutDelta + " workouts", note: "Compared with last month" });
    if (nutrition.available && previous.nutrition.available && nutrition.proteinTarget && previous.nutrition.proteinTarget) {
        const delta = nutrition.proteinHitDays - previous.nutrition.proteinHitDays;
        if (delta > 0) items.push({ title: "Protein", value: "+" + delta + " target days", note: "Compared with last month" });
    }
    if (weight.available && Number.isFinite(weight.weeklyRate) && Number.isFinite(weight.targetWeeklyRate) &&
        Math.abs(weight.weeklyRate - weight.targetWeeklyRate) <= Math.max(0.15, Math.abs(weight.targetWeeklyRate) * 0.3)) {
        items.push({ title: "Goal pace", value: "On track", note: "Weight trend stayed near target" });
    }
    return items.slice(0, 3);
}

function overviewLine(training, strength, weight, nutrition) {
    const bits = [];
    if (training.workouts) bits.push(training.workouts + " completed workouts");
    if (strength.available) bits.push("measurable strength progress");
    if (weight.available) bits.push(formatSigned(weight.change, 1) + " lb trend change");
    if (nutrition.available) bits.push(nutrition.loggedDays + " nutrition days");
    return bits.length ? capitalize(bits.join(", ")) + "." : "Your report will become richer as you log training and progress.";
}

function activeProteinTarget() {
    const preference = getNutritionMacroPreference() || {};
    const manual = Number(preference.manualMacros && preference.manualMacros.protein);
    if (preference.useManual === true && manual > 0) return manual;
    const auto = Number(preference.autoBaseline && preference.autoBaseline.protein);
    if (auto > 0) return auto;

    const profile = getNutritionProfile() || {};
    const calories = Number(getNutritionPlan().calculatedCalories);
    const weightKg = Number(profile.weightKg) > 0 ? Number(profile.weightKg) :
        Number(profile.weightLb) > 0 ? poundsToKg(Number(profile.weightLb)) : null;
    if (!(weightKg > 0) || !(calories > 0)) return null;
    const calculated = calculateMacroTargets({ calories: calories, weightKg: weightKg, macroPreset: preference.macroPreset || "balanced" });
    return Number(calculated && calculated.protein) || null;
}

function phaseForMonth(monthKey) {
    const phases = readArray(PHASES_KEY);
    const bounds = monthBounds(monthKey);
    return phases.slice().reverse().find(function (phase) {
        return String(phase && phase.startDate || "") <= bounds.end &&
            (!(phase && phase.endDate) || String(phase.endDate) >= bounds.start);
    }) || null;
}

function getOrCreateSnapshot(monthKey, phase, recommendations, keepDoing) {
    const all = readObject(SNAPSHOT_KEY) || {};
    if (all[monthKey] && all[monthKey].version === REPORT_VERSION) return all[monthKey];
    const snapshot = { version: REPORT_VERSION, generatedAt: new Date().toISOString(), phase: phase || null, recommendations: recommendations, keepDoing: keepDoing };
    all[monthKey] = snapshot;
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(all));
    return snapshot;
}

async function exportPdf(report, screen, button) {
    if (isSimulatedLocked()) { openProPreview("PDF reports"); return; }
    const status = screen.querySelector("[data-monthly-export-status]");
    const original = button.textContent;
    button.disabled = true;
    button.textContent = "Preparing…";
    if (status) status.textContent = "Building your Level Up report…";
    try {
        const markCanvas = document.createElement("canvas");
        markCanvas.width = markCanvas.height = 192;
        const markContext = markCanvas.getContext("2d");
        markContext.fillStyle = "#fff";
        markContext.fillRect(0, 0, 192, 192);
        markContext.drawImage(await loadImage("assets/home-icons/elevate-gradient.png"), 0, 0, 192, 192);
        // The logo is repeated on every page, so bound its data URL too.
        const markSvg = encodePdfJpeg(markCanvas, PDF_LOGO_MAX_CHARS);
        const anatomy = report.muscles.available ? {
            front: await buildPdfAnatomyData(report, "front"),
            back: await buildPdfAnatomyData(report, "back")
        } : {};
        const html = buildPdfHtml(report, markSvg, anatomy);
        const result = await shareNativePdfFile({ html: html, filename: "Level-Up-" + report.monthKey + "-Performance-Report.pdf" });
        if (!result) throw new Error("PDF export is available in the iOS app.");
        if (status) status.textContent = result.cancelled ? "PDF export cancelled." : "PDF ready to save or share.";
    } catch (error) {
        console.error("Monthly report PDF export failed:", error);
        if (status) status.textContent = error && error.message ? error.message : "The PDF could not be created.";
    } finally {
        button.disabled = false;
        button.textContent = original;
    }
}

async function buildPdfAnatomyData(report, side) {
    const config = getAnatomyConfig(side);
    if (DETAILED_BODY_TEST) return monthlyVolumePdfData(report.muscles.rows, config.sex, side);
    const source = await fetch(config.asset).then(function (response) {
        if (!response.ok) throw new Error("The muscle map could not be loaded.");
        return response.text();
    });
    const parser = new DOMParser();
    const documentValue = parser.parseFromString(source, "image/svg+xml");
    const svg = documentValue.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== "svg") return "";

    svg.setAttribute("viewBox", config.viewBox);
    svg.setAttribute("width", "960");
    svg.setAttribute("height", "1920");
    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svg.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");

    const volume = new Map(report.muscles.rows.map(function (row) { return [row.name, row.sets]; }));
    const overlay = documentValue.createElementNS("http://www.w3.org/2000/svg", "g");
    overlay.setAttribute("id", "level-up-monthly-volume-overlay");

    Object.entries(config.regions || {}).forEach(function (entry) {
        const muscle = entry[0];
        const ids = entry[1];
        const sets = Number(volume.get(muscle) || 0);
        const intensity = sets > 0 ? 1 : 0;
        if (!(intensity > 0)) return;
        ids.forEach(function (id) {
            const use = documentValue.createElementNS("http://www.w3.org/2000/svg", "use");
            use.setAttribute("href", "#" + id);
            use.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", "#" + id);
            use.setAttribute("fill", reportMuscleColor());
            use.setAttribute("fill-opacity", "1");
            use.setAttribute("stroke", "#222");
            use.setAttribute("stroke-width", "1.2");
            overlay.appendChild(use);
        });
    });
    svg.appendChild(overlay);

    const serialized = new XMLSerializer().serializeToString(svg);
    return "data:image/svg+xml;base64," + utf8Base64(serialized);
}

function utf8Base64(value) {
    const bytes = new TextEncoder().encode(String(value || ""));
    let binary = "";
    for (let index = 0; index < bytes.length; index += 0x8000) {
        binary += String.fromCharCode.apply(null, bytes.subarray(index, Math.min(index + 0x8000, bytes.length)));
    }
    return btoa(binary);
}

function buildPdfHtml(report, markSvg, anatomy = {}) {
    const markData = extractEmbeddedMarkData(markSvg);
    const logo = markData ? '<div class="brand-logo"><img src="' + markData + '" alt="Level Up"></div>' : '<div class="brand-fallback">LEVEL UP</div>';
    const profile = getNutritionProfile() || {};
    const displayName = String(profile.displayName || "").trim();
    const pages = [];
    let pdfPage = 1;

    // Cover / Overview mirrors the in-app Overview panel.
    pages.push('<section class="pdf-page pdf-cover">' + logo +
        '<div class="cover-rule"></div><span>' + (report.isCurrent ? "MONTH IN PROGRESS" : "MONTHLY PERFORMANCE REPORT") + '</span><h1>' + escapeHtml(report.label) + '</h1>' +
        (displayName ? '<h2>' + escapeHtml(displayName) + '</h2>' : '') +
        '<p>' + escapeHtml(report.overviewLine) + '</p>' +
        '<div class="pdf-kpis">' + pdfOverviewKpis(report) + '</div>' +
        (report.weight.available ? '<div class="cover-highlight">TREND WEIGHT <b>' + report.weight.end.toFixed(1) + ' lb</b></div>' : '') +
        '<div class="pdf-overview-grid">' + pdfOverviewDetails(report) + '</div>' +
        '<footer>LEVEL UP · TRACK. PROGRESS. IMPROVE.</footer></section>');
    pdfPage += 1;

    // Training mirrors the in-app Training tab.
    if (report.training.workouts) {
        pages.push('<section class="pdf-page">' + pdfHeader(logo, report, "Training") +
            '<div class="pdf-section-intro"><span>CONSISTENCY</span><h2>Training consistency</h2><p>Every completed workout across the month.</p></div>' +
            pdfTrainingCalendar(report) +
            '<div class="pdf-legend"><span><i class="workout-day"></i>Completed workout day</span></div>' +
            '<div class="pdf-summary-grid">' +
                pdfSummary(report.training.workouts, "Workouts") +
                pdfSummary(formatDuration(report.training.durationMinutes), "Training time") +
                pdfSummary(report.training.workoutsPerWeek.toFixed(1) + " /wk", "Average training per week") +
                pdfSummary(report.training.longestStreak, "Day streak") +
            '</div>' +
            pdfFooter(report, pdfPage++) + '</section>');
    }

    // Strength mirrors the in-app Strength tab and retains every improved lift.
    if (report.strength.available) {
        const strengthPages = chunk(report.strength.improvements, 8);
        strengthPages.forEach(function (strengthRows, index) {
            pages.push('<section class="pdf-page">' + pdfHeader(logo, report, index === 0 ? "Strength" : "Strength · Continued") +
                '<div class="pdf-section-intro"><span>STRENGTH</span><h2>You got stronger</h2><p>' +
                    (index === 0 ? 'Every lift with a measurable first-to-latest improvement this month, strongest gains first.' : 'Additional improved lifts from this month.') +
                '</p></div>' +
                (index === 0 ? '<div class="pdf-pr-count"><b>' + report.prCount + '</b><span>PRs this month</span></div>' : '') +
                '<div class="pdf-bars">' +
                    pdfBarRows(strengthRows.map(function (row) { return { label: row.name, value: row.percent, suffix: "%" }; }), report.strength.improvements[0] && report.strength.improvements[0].percent) +
                '</div>' +
                '<div class="pdf-legend"><span><i class="strength-gain"></i>Estimated strength change vs first comparable session</span></div>' +
                (index === 0 && report.strength.best ? '<div class="pdf-insight"><b>Biggest improvement</b><p>' + escapeHtml(report.strength.best.name) + ' · +' + report.strength.best.percent.toFixed(1) + '%</p></div>' : '') +
                pdfFooter(report, pdfPage++) + '</section>');
        });
    }

    // Monthly Volume mirrors the in-app Monthly Volume tab. PDF shows both sides because it cannot flip.
    if (report.muscles.available) {
        pages.push('<section class="pdf-page">' + pdfHeader(logo, report, "Monthly Volume") +
            '<div class="pdf-section-intro"><span>MONTHLY VOLUME</span><h2>Monthly Muscle Volume</h2><p>Effective set credits accumulated during this report month.</p></div>' +
            '<div class="pdf-volume-layout"><div class="pdf-anatomy-pair">' +
                '<figure><span>Front</span>' + (anatomy.front ? '<img src="' + anatomy.front + '" alt="Front monthly muscle volume">' : '') + '</figure>' +
                '<figure><span>Back</span>' + (anatomy.back ? '<img src="' + anatomy.back + '" alt="Back monthly muscle volume">' : '') + '</figure>' +
            '</div><div class="pdf-bars">' +
                pdfBarRows(report.muscles.rows.map(function (row) { return { label: row.name, value: row.sets, suffix: " sets" }; })) +
            '</div></div>' +
            '<p class="pdf-note">Primary muscles receive 1.0 set credit and secondary muscles receive partial credit, matching the in-app volume calculation.</p>' +
            pdfFooter(report, pdfPage++) + '</section>');
    }

    // Weight mirrors the in-app Weight tab, including daily values, Trend Weight, goal and current rate.
    if (report.weight.available) {
        pages.push('<section class="pdf-page">' + pdfHeader(logo, report, "Weight") +
            '<div class="pdf-section-intro"><span>BODY WEIGHT</span><h2>Weight & goal</h2><p>Uses the same smoothed Trend Weight and Weekly Trend calculations as Weight Progress.</p></div>' +
            '<div class="pdf-chart">' + pdfWeightChartSvg(report.weight) + '</div>' +
            '<div class="pdf-summary-grid">' +
                pdfSummary(report.weight.start.toFixed(1) + " lb", "Trend at start") +
                pdfSummary(report.weight.end.toFixed(1) + " lb", "Current trend") +
                pdfSummary(formatSigned(report.weight.change, 1) + " lb", "Trend change") +
                pdfSummary(Number.isFinite(report.weight.weeklyRate) ? formatSigned(report.weight.weeklyRate, 2) + " lb/wk" : "Need more data", report.weight.rateLabel || "Weekly Trend") +
            '</div><div class="pdf-insight"><b>Level Up observation</b><p>' + escapeHtml(report.weight.insight) + '</p></div>' +
            pdfFooter(report, pdfPage++) + '</section>');
    }

    // Nutrition mirrors Calories vs Expenditure exactly: calorie bars + expenditure line + same summary metrics.
    if (report.nutrition.available) {
        pages.push('<section class="pdf-page">' + pdfHeader(logo, report, "Nutrition") +
            '<div class="pdf-section-intro"><span>ENERGY BALANCE</span><h2>Calories vs Expenditure</h2><p>The same calorie/expenditure series used in Progress, scoped to this report month.</p></div>' +
            '<div class="pdf-chart">' + pdfEnergyChartSvg(report.nutrition.chartPoints, report.nutrition.startDate, report.nutrition.endDate) + '</div>' +
            '<div class="pdf-legend"><span><i class="calories"></i>Calories</span><span><i class="expenditure"></i>Expenditure</span></div>' +
            '<div class="pdf-summary-grid">' +
                pdfSummary(Number.isFinite(report.nutrition.averageCalories) ? Math.round(report.nutrition.averageCalories).toLocaleString() : "—", "Avg calories") +
                pdfSummary(Number.isFinite(report.nutrition.averageExpenditure) ? Math.round(report.nutrition.averageExpenditure).toLocaleString() : "—", "Avg expenditure") +
                pdfSummary(Number.isFinite(report.nutrition.averageBalance) ? formatSigned(Math.round(report.nutrition.averageBalance), 0) + " kcal/day" : "—", "Energy balance") +
                pdfSummary(Number.isFinite(report.nutrition.averageProtein) ? Math.round(report.nutrition.averageProtein) + " g" : "—", "Avg protein") +
            '</div>' +
            (report.nutrition.proteinTarget ? '<div class="pdf-insight"><b>Protein consistency</b><p>Target reached on ' +
                report.nutrition.proteinHitDays + " of " + report.nutrition.loggedDays + ' matched/logged days.</p></div>' : '') +
            pdfFooter(report, pdfPage++) + '</section>');
    }

    if (report.isCurrent) {
        pages.push('<section class="pdf-page">' + pdfHeader(logo, report, "Focus") + '<h2>Focus available after month-end</h2><p>Your wins and next-month priorities will be available once ' + escapeHtml(report.label) + ' is complete.</p>' + pdfFooter(report, pdfPage++) + '</section>');
    } else {
    // Focus mirrors the in-app Focus tab, including wins, priorities and Keep Doing.
    pages.push('<section class="pdf-page">' + pdfHeader(logo, report, "Focus") +
        '<div class="pdf-section-intro"><span>MONTHLY TAKEAWAYS</span><h2>What improved & what comes next</h2><p>Wins first, then a maximum of three data-backed priorities.</p></div>' +
        '<div class="pdf-improvement-grid">' +
            (report.improvements.length ? report.improvements : [{ title: "Consistency", value: report.training.workouts + " workouts", note: "Your monthly baseline" }]).slice(0, 3).map(function (item) {
                return '<article><span>' + escapeHtml(item.title) + '</span><b>' + escapeHtml(item.value) + '</b><p>' + escapeHtml(item.note) + '</p></article>';
            }).join("") +
        '</div><div class="pdf-focus-list">' + report.recommendations.map(function (item, index) {
            return '<article><b>0' + (index + 1) + '</b><div><h2>' + escapeHtml(item.title) + '</h2><p>' + escapeHtml(item.reason) +
                '</p><strong>Target: ' + escapeHtml(item.target) + '</strong></div></article>';
        }).join("") + '</div><div class="pdf-keep"><h2>Keep doing</h2>' +
        report.keepDoing.map(function (item) { return '<p>✓ ' + escapeHtml(item) + '</p>'; }).join("") +
        '</div>' + pdfFooter(report, pdfPage++) + '</section>');

    }

    return '<!doctype html><html><head><meta charset="utf-8"><style>' + pdfCss() + '</style></head><body>' + pages.join("") + '</body></html>';
}

function pdfOverviewKpis(report) {
    const items = [];
    if (report.training.workouts) {
        items.push(pdfKpi(report.training.workouts, "WORKOUTS"));
        items.push(pdfKpi(report.prCount, "PRS"));
        items.push(pdfKpi(report.training.activeDays, "ACTIVE DAYS"));
        items.push(pdfKpi(report.training.workingSets, "WORKING SETS"));
    }
    if (report.weight.available && items.length < 4) items.push(pdfKpi(formatSigned(report.weight.change, 1) + " lb", "TREND CHANGE"));
    if (report.nutrition.available && items.length < 4) items.push(pdfKpi(Math.round(report.nutrition.averageCalories).toLocaleString(), "AVG CALORIES"));
    if (report.nutrition.available && items.length < 4) items.push(pdfKpi(Math.round(report.nutrition.averageProtein) + " g", "AVG PROTEIN"));
    if (!items.length) items.push(pdfKpi("—", "BUILDING HISTORY"));
    return items.slice(0, 4).join("");
}

function pdfOverviewDetails(report) {
    const items = [];
    if (report.training.workouts) {
        items.push(pdfSummary(formatDuration(report.training.durationMinutes), "Training time"));
        items.push(pdfSummary(report.training.workoutsPerWeek.toFixed(1) + " workouts/week", "Average training per week"));
    }
    if (report.nutrition.available) items.push(pdfSummary(Math.round(report.nutrition.averageCalories).toLocaleString(), "Avg calories"));
    if (report.weight.available) items.push(pdfSummary(Number.isFinite(report.weight.weeklyRate) ? formatSigned(report.weight.weeklyRate, 2) + " lb/wk" : "—", "Weekly trend"));
    return items.join("");
}

function pdfTrainingCalendar(report) {
    const days = daysInMonth(report.monthKey);
    const workoutDays = new Set(report.training.sessions.map(function (session) { return String(session.date || ""); }));
    const parts = report.monthKey.split("-").map(Number);
    const firstWeekday = new Date(parts[0], parts[1] - 1, 1, 12).getDay();
    const cells = [];
    for (let index = 0; index < firstWeekday; index += 1) cells.push('<span class="is-empty"></span>');
    for (let day = 1; day <= days; day += 1) {
        const key = report.monthKey + "-" + String(day).padStart(2, "0");
        cells.push('<span class="' + (workoutDays.has(key) ? "is-workout" : "") + '">' + day + '</span>');
    }
    return '<div class="pdf-calendar-weekdays"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>' +
        '<div class="pdf-calendar-grid">' + cells.join("") + '</div>';
}

function pdfWeightChartSvg(weight) {
    const entries = Array.isArray(weight.entries) ? weight.entries : [];
    const trend = Array.isArray(weight.trendSeries) ? weight.trendSeries : [];
    const values = entries.map(function (point) { return Number(point.weight); })
        .concat(trend.map(function (point) { return Number(point.weight); }))
        .filter(Number.isFinite);
    if (Number.isFinite(weight.goalWeight)) values.push(weight.goalWeight);
    if (values.length < 2) return "";

    const width = 640, height = 250;
    const pad = { left: 64, right: 28, top: 20, bottom: 48 };
    const minRaw = Math.min.apply(null, values), maxRaw = Math.max.apply(null, values);
    const span = Math.max(.5, maxRaw - minRaw);
    let minimum = minRaw - Math.max(.6, span * .12);
    let maximum = maxRaw + Math.max(.6, span * .12);
    if (Number.isFinite(weight.goalWeight)) {
        minimum = Math.min(minimum, weight.goalWeight - .5);
        maximum = Math.max(maximum, weight.goalWeight + .5);
    }

    const startMs = dateMs(weight.startDate), endMs = dateMs(weight.endDate), elapsed = Math.max(1, endMs - startMs);
    const plotWidth = width - pad.left - pad.right;
    const plotHeight = height - pad.top - pad.bottom;
    const x = function (date) { return pad.left + ((dateMs(date) - startMs) / elapsed) * plotWidth; };
    const y = function (value) { return pad.top + ((maximum - value) / Math.max(.1, maximum - minimum)) * plotHeight; };
    const path = function (points) {
        return points.map(function (point, index) {
            return (index ? "L" : "M") + " " + x(point.date).toFixed(1) + " " + y(Number(point.weight)).toFixed(1);
        }).join(" ");
    };

    let grid = "";
    let yLabels = "";
    for (let index = 0; index <= 4; index += 1) {
        const fraction = index / 4;
        const yy = pad.top + plotHeight * fraction;
        const value = maximum - (maximum - minimum) * fraction;
        grid += '<line x1="' + pad.left + '" y1="' + yy.toFixed(1) + '" x2="' + (width - pad.right) + '" y2="' + yy.toFixed(1) + '"/>';
        yLabels += '<text class="axis-label" x="' + (pad.left - 8) + '" y="' + (yy + 3).toFixed(1) + '" text-anchor="end">' + value.toFixed(1) + '</text>';
    }

    const midMs = startMs + elapsed / 2;
    const midDate = localDate(new Date(midMs));
    const xLabels =
        '<text class="axis-label" x="' + pad.left + '" y="' + (height - 24) + '" text-anchor="start">' + escapeHtml(formatPdfAxisDate(weight.startDate)) + '</text>' +
        '<text class="axis-label" x="' + (pad.left + plotWidth / 2).toFixed(1) + '" y="' + (height - 24) + '" text-anchor="middle">' + escapeHtml(formatPdfAxisDate(midDate)) + '</text>' +
        '<text class="axis-label" x="' + (width - pad.right) + '" y="' + (height - 24) + '" text-anchor="end">' + escapeHtml(formatPdfAxisDate(weight.endDate)) + '</text>';

    const goal = Number.isFinite(weight.goalWeight)
        ? '<line class="target" x1="' + pad.left + '" y1="' + y(weight.goalWeight).toFixed(1) + '" x2="' + (width - pad.right) + '" y2="' + y(weight.goalWeight).toFixed(1) + '"/>' +
          '<text class="goal-label" x="' + (width - pad.right - 4) + '" y="' + Math.max(pad.top + 10, y(weight.goalWeight) - 5).toFixed(1) + '" text-anchor="end">Goal ' + weight.goalWeight.toFixed(1) + ' lb</text>'
        : "";

    return '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Monthly weight trend with goal weight">' +
        '<g class="grid">' + grid + '</g>' +
        yLabels +
        (entries.length > 1 ? '<path d="' + path(entries) + '" class="daily" fill="none"/>' : '') +
        entries.map(function (point) { return '<circle class="daily-point" cx="' + x(point.date) + '" cy="' + y(Number(point.weight)) + '" r="2.5"/>'; }).join("") +
        (trend.length > 1 ? '<path d="' + path(trend) + '" class="trend-weight-line" fill="none"/>' : '') +
        goal +
        xLabels +
        '<text class="axis-title" x="' + (pad.left + plotWidth / 2).toFixed(1) + '" y="' + (height - 4) + '" text-anchor="middle">Date</text>' +
        '<text class="axis-title" x="14" y="' + (pad.top + plotHeight / 2).toFixed(1) + '" text-anchor="middle" transform="rotate(-90 14 ' + (pad.top + plotHeight / 2).toFixed(1) + ')">Weight (lb)</text>' +
        '</svg>';
}

function formatPdfAxisDate(value) {
    const date = new Date(String(value || "") + "T12:00:00");
    if (!Number.isFinite(date.getTime())) return String(value || "");
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function pdfEnergyChartSvg(points, startDate, endDate) {
    const safe = (Array.isArray(points) ? points : []).filter(function (point) {
        return point && point.date && Number.isFinite(Number(point.expenditureCalories));
    });
    if (!safe.length) return "";
    const width = 640, height = 230;
    const pad = { left: 18, right: 18, top: 16, bottom: 30 };
    const values = safe.flatMap(function (point) {
        return [Number(point.expenditureCalories), Number(point.intakeCalories)].filter(Number.isFinite);
    });
    const maximum = Math.max.apply(null, [1000].concat(values));
    const yMax = Math.ceil(maximum / 500) * 500;
    const startMs = dateMs(startDate), endMs = dateMs(endDate), elapsed = Math.max(1, endMs - startMs);
    const x = function (date) { return pad.left + ((dateMs(date) - startMs) / elapsed) * (width - pad.left - pad.right); };
    const y = function (value) { return pad.top + (1 - Number(value) / yMax) * (height - pad.top - pad.bottom); };
    let grid = "";
    for (let index = 0; index <= 4; index += 1) {
        const yy = pad.top + (height - pad.top - pad.bottom) * index / 4;
        grid += '<line x1="' + pad.left + '" y1="' + yy + '" x2="' + (width - pad.right) + '" y2="' + yy + '"/>';
    }
    const days = Math.max(1, Math.round((endMs - startMs) / DAY_MS) + 1);
    const barWidth = Math.max(2, Math.min(18, (width - pad.left - pad.right) / days * .62));
    const bars = safe.map(function (point) {
        const intake = Number(point.intakeCalories);
        if (!Number.isFinite(intake) || intake <= 0) return "";
        const xx = x(point.date) - barWidth / 2;
        const yy = y(intake);
        return '<rect class="calorie-bar" x="' + xx.toFixed(1) + '" y="' + yy.toFixed(1) + '" width="' + barWidth.toFixed(1) + '" height="' + Math.max(1, y(0) - yy).toFixed(1) + '"/>';
    }).join("");
    const line = safe.map(function (point, index) {
        return (index ? "L" : "M") + " " + x(point.date).toFixed(1) + " " + y(Number(point.expenditureCalories)).toFixed(1);
    }).join(" ");
    return '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Monthly calories compared with expenditure">' +
        '<g class="grid">' + grid + '</g>' + bars + '<path d="' + line + '" class="expenditure-line" fill="none"/></svg>';
}

function extractEmbeddedMarkData(svgText) {
    if (/^data:image\/(?:png|jpeg);base64,/.test(String(svgText || ""))) return svgText;
    const match = String(svgText || "").match(/href="(data:image\/(?:png|jpeg);base64,[^"]+)"/i);
    return match ? match[1] : "";
}

function pdfKpi(value, label) { return '<div><b>' + escapeHtml(value) + '</b><small>' + label + '</small></div>'; }
function pdfSummary(value, label) { return '<div><b>' + escapeHtml(value) + '</b><span>' + label + '</span></div>'; }
function pdfHeader(logo, report, title) { return '<header class="pdf-header">' + logo + '<div><small>LEVEL UP · ' + escapeHtml(report.label).toUpperCase() + '</small><h1>' + escapeHtml(title) + '</h1></div></header>'; }
function pdfFooter(report, page) { return '<footer class="pdf-footer"><span>LEVEL UP PERFORMANCE REPORT · ' + escapeHtml(report.label).toUpperCase() + '</span><b>' + page + '</b></footer>'; }

function pdfCss() {
    return '@page{size:letter;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;color:#111;font-family:-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;-webkit-print-color-adjust:exact}' +
    '.pdf-page{position:relative;min-height:736px;padding:32px 38px 46px;background:#fff;page-break-after:always;overflow:hidden}.pdf-cover{padding-top:58px}' +
    '.brand-logo{width:74px;height:74px;overflow:hidden}.brand-logo img{display:block;width:74px;height:74px;object-fit:contain;border-radius:12px}.brand-fallback{font-size:20px;font-weight:950}' +
    '.cover-rule{width:56px;height:5px;background:#175bb5;margin:30px 0}.pdf-cover>span{font-size:12px;font-weight:850;letter-spacing:2px}.pdf-cover h1{font-size:42px;margin:8px 0 5px;letter-spacing:-1.5px}.pdf-cover h2{font-size:18px;margin:0 0 6px}.pdf-cover>p{font-size:17px;color:#555;margin:0 0 34px}' +
    '.pdf-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:25px 0}.pdf-kpis>div,.pdf-summary-grid>div{padding:16px;border:1px solid #ddd;border-radius:12px;background:#f7f7f8}.pdf-kpis b,.pdf-summary-grid b{display:block;font-size:22px}.pdf-kpis small,.pdf-summary-grid span{display:block;margin-top:4px;color:#666;font-size:9px;font-weight:800;letter-spacing:.7px}' +
    '.cover-highlight{margin-top:18px;padding:18px;border-left:5px solid #175bb5;background:#f5f5f5;font-weight:800}.cover-highlight b{float:right;color:#175bb5}.pdf-cover footer{position:absolute;bottom:38px;left:38px;font-size:9px;font-weight:800;letter-spacing:1.4px}' +
    '.pdf-header{display:flex;align-items:center;gap:16px;padding-bottom:18px;border-bottom:2px solid #111;margin-bottom:24px}.pdf-header .brand-logo,.pdf-header .brand-logo img{width:42px;height:42px}.pdf-header small{font-size:8px;letter-spacing:1.2px;color:#175bb5;font-weight:900}.pdf-header h1{font-size:24px;margin:3px 0 0}' +
    '.pdf-summary-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:18px}.pdf-panel{padding:18px;border-radius:12px;background:#111;color:#fff;margin:14px 0}.pdf-panel h2{margin:0 0 8px;font-size:18px}.pdf-panel p{margin:0;line-height:1.5;color:#e4e4e4}' +
    '.pdf-two{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:18px}.pdf-two>div{padding:16px;border:1px solid #e0e0e0;border-radius:12px}.pdf-two h3{margin:0 0 10px}.check,.focus{font-size:11px;line-height:1.5}.check b{color:#198754}.focus b{color:#175bb5}.muted,.lead{color:#666}' +
    '.pdf-bars{display:grid;gap:8px;margin:12px 0 22px}.pdf-bar{display:grid;grid-template-columns:minmax(170px,1.2fr) minmax(150px,1.4fr) 64px;align-items:center;gap:10px;font-size:10px}.pdf-bar>span{min-width:0;white-space:normal;overflow-wrap:anywhere;line-height:1.25}.pdf-bar-track{height:10px;border-radius:999px;background:#e7e7e9;overflow:hidden}.pdf-bar-fill{height:100%;background:#175bb5}.pdf-bar strong{text-align:right;white-space:nowrap}' +
    '.pdf-chart{margin:12px 0 8px;padding:12px;border:1px solid #ddd;border-radius:12px}.pdf-chart svg{display:block;width:100%;height:210px}.pdf-chart .grid line{stroke:#ddd}.pdf-chart .trend{stroke:#175bb5;stroke-width:3}.pdf-chart .second{stroke:#111}.pdf-chart circle{fill:#175bb5}.pdf-chart .target{stroke:#777;stroke-dasharray:5 4}.pdf-legend{display:flex;gap:14px;margin:0 0 18px;color:#555;font-size:9px;font-weight:750}.pdf-legend span{display:inline-flex;align-items:center;gap:5px}.pdf-legend i{display:inline-block;width:16px;height:4px;border-radius:999px;background:#ddd}.pdf-legend .trend-weight{background:#175bb5}.pdf-legend .goal-weight{height:2px;background:repeating-linear-gradient(90deg,#777 0 5px,transparent 5px 8px)}.pdf-legend .calories{width:10px;height:10px;border-radius:2px;background:#175bb5;opacity:.55}.pdf-legend .expenditure{height:3px;background:#111}' +
    '.pdf-insight{padding:16px;border-left:5px solid #175bb5;background:#f6f6f7;margin-top:18px}.pdf-insight b{font-size:11px;text-transform:uppercase;letter-spacing:.7px}.pdf-insight p{margin:6px 0 0;line-height:1.5}' +
    '.pdf-section-intro{margin-bottom:16px}.pdf-section-intro>span{color:#175bb5;font-size:9px;font-weight:900;letter-spacing:1.2px}.pdf-section-intro h2{margin:4px 0 4px;font-size:20px}.pdf-section-intro p{margin:0;color:#666;font-size:11px;line-height:1.45}.pdf-overview-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:16px}.pdf-calendar-weekdays,.pdf-calendar-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:7px}.pdf-calendar-weekdays{margin:12px 0 7px}.pdf-calendar-weekdays span{text-align:center;color:#777;font-size:8px;font-weight:800}.pdf-calendar-grid span{display:grid;place-items:center;height:42px;border:1px solid #ddd;border-radius:50%;background:#f6f6f7;color:#555;font-size:10px;font-weight:800}.pdf-calendar-grid .is-workout{border-color:#175bb5;background:#175bb5;color:#fff}.pdf-calendar-grid .is-empty{visibility:hidden}.pdf-pr-count{display:flex;align-items:end;gap:8px;margin:8px 0 14px}.pdf-pr-count b{font-size:36px}.pdf-pr-count span{padding-bottom:5px;color:#666;font-size:10px}.pdf-volume-layout{display:grid;grid-template-columns:230px 1fr;gap:18px;align-items:center}.pdf-anatomy-pair{display:grid;grid-template-columns:1fr 1fr;gap:7px}.pdf-anatomy-pair figure{margin:0;display:grid;gap:4px;min-width:0}.pdf-anatomy-pair figure>span{color:#555;font-size:8px;font-weight:850;text-align:center;text-transform:uppercase;letter-spacing:.7px}.pdf-anatomy-pair img{display:block;width:100%;height:250px;object-fit:contain}.pdf-note{margin-top:14px;color:#666;font-size:9px;line-height:1.45}.pdf-improvement-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:18px}.pdf-improvement-grid article{padding:13px;border:1px solid #ddd;border-radius:12px;background:#f7f7f8}.pdf-improvement-grid span{display:block;color:#175bb5;font-size:8px;font-weight:900;text-transform:uppercase}.pdf-improvement-grid b{display:block;margin-top:5px;font-size:16px}.pdf-improvement-grid p{margin:4px 0 0;color:#666;font-size:9px}.pdf-chart .daily{stroke:rgba(69,203,117,.38);stroke-width:1.4}.pdf-chart .daily-point{fill:rgba(69,203,117,.78)}.pdf-chart .trend-weight-line{stroke:#45CB75;stroke-width:3}.pdf-chart .calorie-bar{fill:#175bb5;fill-opacity:.52}.pdf-chart .expenditure-line{stroke:#111;stroke-width:2.5}.pdf-chart .axis-label{fill:#666;font-size:9px;font-weight:650}.pdf-chart .axis-title{fill:#444;font-size:9px;font-weight:850;letter-spacing:.4px}.pdf-chart .goal-label{fill:#555;font-size:9px;font-weight:850}.pdf-legend .daily-weight{height:3px;background:rgba(69,203,117,.65)}.pdf-legend .workout-day{width:10px;height:10px;border-radius:50%;background:#175bb5}.pdf-legend .strength-gain{background:#175bb5}' +'.pdf-focus-list{display:grid;gap:14px}.pdf-focus-list article{display:grid;grid-template-columns:48px 1fr;gap:14px;padding:16px;border:1px solid #ddd;border-radius:14px}.pdf-focus-list article>b{display:grid;place-items:center;width:42px;height:42px;border-radius:10px;background:#175bb5;color:#fff}.pdf-focus-list h2{font-size:16px;margin:0 0 5px}.pdf-focus-list p{font-size:11px;line-height:1.45;color:#555;margin:0 0 8px}.pdf-focus-list strong{font-size:10px;color:#175bb5}' +
    '.pdf-keep{margin-top:22px;padding:18px;background:#f4f4f5;border-radius:12px}.pdf-keep h2{margin:0 0 8px}.pdf-keep p{margin:6px 0;font-size:11px}.pdf-closing{margin-top:26px;font-size:24px;font-weight:950;letter-spacing:-.5px}.pdf-footer{position:absolute;left:38px;right:38px;bottom:24px;display:flex;justify-content:space-between;border-top:1px solid #ddd;padding-top:8px;font-size:7px;color:#777;letter-spacing:.8px}';
}

async function shareReportSummary(report, screen, button) {
    const status = screen.querySelector("[data-monthly-export-status]");
    const original = button && button.textContent;
    if (button) { button.disabled = true; button.textContent = "Preparing…"; }
    try {
        const blob = await summaryCardBlob(report);
        const dataUrl = await blobToDataUrl(blob);
        const base64 = String(dataUrl).split(",")[1] || "";
        const result = await shareNativeImageFile({
            imageData: base64,
            filename: "Level-Up-" + report.monthKey + "-Summary.png"
        });
        if (!result) throw new Error("Share Summary is available in the iOS app.");
        if (status) status.textContent = result.cancelled ? "Sharing cancelled." : "Summary ready to share.";
    } catch (error) {
        console.error("Monthly summary share failed:", error);
        if (status) status.textContent = error && error.message ? error.message : "The summary could not be shared.";
    } finally {
        if (button) { button.disabled = false; button.textContent = original; }
    }
}

function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
        const reader = new FileReader();
        reader.onload = function () { resolve(String(reader.result || "")); };
        reader.onerror = function () { reject(new Error("The image could not be prepared.")); };
        reader.readAsDataURL(blob);
    });
}

async function summaryCardBlob(report) {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#09090b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const gradient = ctx.createLinearGradient(0, 0, 1080, 1350);
    gradient.addColorStop(0, "rgba(55,136,250,.35)");
    gradient.addColorStop(.45, "rgba(55,136,250,.04)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1080, 1350);
    try {
        const logo = await loadImage("assets/home-icons/elevate-gradient.png");
        ctx.drawImage(logo, 72, 68, 112, 112);
    } catch {}
    ctx.fillStyle = "#fff";
    ctx.font = "900 52px -apple-system, Arial";
    ctx.fillText("LEVEL UP", 205, 138);
    ctx.fillStyle = "#175bb5";
    ctx.font = "800 25px -apple-system, Arial";
    ctx.fillText("MONTHLY PERFORMANCE REPORT", 74, 250);
    ctx.fillStyle = "#fff";
    ctx.font = "900 76px -apple-system, Arial";
    ctx.fillText(report.label.toUpperCase(), 74, 335);

    const cards = [["WORKOUTS", report.training.workouts], ["PRS", report.prCount], ["ACTIVE DAYS", report.training.activeDays], ["WORKING SETS", report.training.workingSets]];
    cards.forEach(function (item, index) {
        const x = 74 + (index % 2) * 466;
        const y = 420 + Math.floor(index / 2) * 190;
        ctx.fillStyle = "#17171b";
        drawRoundRect(ctx, x, y, 430, 150, 24);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "900 54px -apple-system, Arial";
        ctx.fillText(String(item[1]), x + 28, y + 66);
        ctx.fillStyle = "#aaaab2";
        ctx.font = "800 21px -apple-system, Arial";
        ctx.fillText(item[0], x + 28, y + 108);
    });
    ctx.fillStyle = "#fff";
    ctx.font = "900 38px -apple-system, Arial";
    ctx.fillText("NEXT MONTH", 74, 860);
    const rec = report.recommendations[0];
    ctx.fillStyle = "#175bb5";
    ctx.font = "900 30px -apple-system, Arial";
    ctx.fillText(String(rec && rec.title || "Keep progressing").toUpperCase(), 74, 915);
    ctx.fillStyle = "#d0d0d5";
    ctx.font = "500 27px -apple-system, Arial";
    wrapCanvasText(ctx, rec && rec.target || "Keep building on this month.", 74, 965, 900, 38);
    ctx.fillStyle = "#777780";
    ctx.font = "700 19px -apple-system, Arial";
    ctx.fillText("TRACK. PROGRESS. IMPROVE.", 74, 1275);

    return new Promise(function (resolve, reject) {
        canvas.toBlob(function (blob) { if (blob) resolve(blob); else reject(new Error("Image could not be created.")); }, "image/png", .95);
    });
}

function summaryText(report) {
    return report.label + " · Level Up\n" + report.training.workouts + " workouts · " + report.prCount + " PRs · " + report.training.activeDays + " active days" +
        (report.weight.available ? " · " + formatSigned(report.weight.change, 1) + " lb trend" : "");
}

function lineChartSvg(points, valueKey, target, aria) {
    const safePoints = Array.isArray(points) ? points : [];
    const values = safePoints.map(function (point) { return finite(point[valueKey]); }).filter(Number.isFinite);
    if (Number.isFinite(target)) values.push(target);
    if (values.length < 2) return "";
    const width = 640, height = 230, pad = 28;
    const min = Math.min.apply(null, values), max = Math.max.apply(null, values), range = Math.max(.1, max - min);
    const xy = safePoints.map(function (point, index) {
        return { x: pad + (width - pad * 2) * (index / Math.max(1, safePoints.length - 1)), y: height - pad - (height - pad * 2) * ((Number(point[valueKey]) - min) / range) };
    });
    const path = xy.map(function (p, index) { return (index ? "L" : "M") + " " + p.x.toFixed(1) + " " + p.y.toFixed(1); }).join(" ");
    let targetLine = "";
    if (Number.isFinite(target)) {
        const y = height - pad - (height - pad * 2) * ((target - min) / range);
        targetLine = '<line x1="' + pad + '" y1="' + y.toFixed(1) + '" x2="' + (width - pad) + '" y2="' + y.toFixed(1) + '" class="target"/>';
    }
    return '<svg class="monthly-line-chart" viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="' + escapeHtml(aria) + '">' +
        '<g class="grid"><line x1="' + pad + '" y1="' + pad + '" x2="' + pad + '" y2="' + (height - pad) + '"/><line x1="' + pad + '" y1="' + (height - pad) + '" x2="' + (width - pad) + '" y2="' + (height - pad) + '"/></g>' +
        targetLine + '<path d="' + path + '" class="trend" fill="none"/>' +
        xy.map(function (p) { return '<circle cx="' + p.x + '" cy="' + p.y + '" r="3"/>'; }).join("") + '</svg>';
}

function twoLineChartSvg(points, firstKey, secondKey, aria) {
    const usable = (Array.isArray(points) ? points : []).filter(function (point) { return Number.isFinite(finite(point[firstKey])); });
    if (usable.length < 2) return "";
    const values = [];
    usable.forEach(function (point) {
        const a = finite(point[firstKey]), b = finite(point[secondKey]);
        if (Number.isFinite(a)) values.push(a);
        if (Number.isFinite(b)) values.push(b);
    });
    const width = 640, height = 230, pad = 28;
    const min = Math.min.apply(null, values), max = Math.max.apply(null, values), range = Math.max(1, max - min);
    function pathFor(key) {
        const coords = [];
        usable.forEach(function (point, index) {
            const value = finite(point[key]);
            if (!Number.isFinite(value)) return;
            coords.push({ x: pad + (width - pad * 2) * (index / Math.max(1, usable.length - 1)), y: height - pad - (height - pad * 2) * ((value - min) / range) });
        });
        return coords.map(function (p, index) { return (index ? "L" : "M") + " " + p.x.toFixed(1) + " " + p.y.toFixed(1); }).join(" ");
    }
    return '<svg class="monthly-line-chart" viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="' + escapeHtml(aria) + '">' +
        '<g class="grid"><line x1="' + pad + '" y1="' + pad + '" x2="' + pad + '" y2="' + (height - pad) + '"/><line x1="' + pad + '" y1="' + (height - pad) + '" x2="' + (width - pad) + '" y2="' + (height - pad) + '"/></g>' +
        '<path d="' + pathFor(firstKey) + '" class="trend first" fill="none"/><path d="' + pathFor(secondKey) + '" class="trend second" fill="none"/></svg>';
}

function barRows(rows, limit, scaleMax = null) {
    const visible = rows.slice(0, limit);
    const max = Number.isFinite(Number(scaleMax)) && Number(scaleMax) > 0
        ? Number(scaleMax)
        : Math.max.apply(null, [1].concat(visible.map(function (row) { return Number(row.value) || 0; })));
    return visible.map(function (row) {
        const numeric = Number(row.value) || 0;
        const width = numeric > 0 ? Math.max(3, numeric / max * 100) : 0;
        return '<div class="monthly-bar-row"><span>' + escapeHtml(row.label) + '</span><div><i style="width:' + width + '%"></i></div><strong>' +
            numeric.toFixed(1) + escapeHtml(row.suffix) + '</strong></div>';
    }).join("");
}

function pdfBarRows(rows, scaleMax = null) {
    const max = Number.isFinite(Number(scaleMax)) && Number(scaleMax) > 0
        ? Number(scaleMax)
        : Math.max.apply(null, [1].concat(rows.map(function (row) { return Number(row.value) || 0; })));
    return rows.map(function (row) {
        const numeric = Number(row.value) || 0;
        const width = numeric > 0 ? Math.max(3, numeric / max * 100) : 0;
        return '<div class="pdf-bar"><span>' + escapeHtml(row.label) + '</span><div class="pdf-bar-track"><div class="pdf-bar-fill" style="width:' +
            width + '%"></div></div><strong>' + numeric.toFixed(1) + escapeHtml(row.suffix) + '</strong></div>';
    }).join("");
}

function muscleSilhouette(rows) {
    const max = Math.max.apply(null, [1].concat(rows.map(function (row) { return row.sets; })));
    const segments = rows.slice(0, 6).map(function (row, index) {
        const opacity = .25 + .75 * (row.sets / max);
        return '<span style="--heat:' + opacity + ";--y:" + (18 + index * 12) + '%"></span>';
    }).join("");
    return '<div class="monthly-body-outline"><i class="head"></i><i class="torso"></i><i class="arm a"></i><i class="arm b"></i><i class="leg a"></i><i class="leg b"></i>' + segments + '</div>';
}

function chunk(items, size) {
    const source = Array.isArray(items) ? items : [];
    const width = Math.max(1, Math.round(Number(size) || 1));
    const output = [];
    for (let index = 0; index < source.length; index += width) output.push(source.slice(index, index + width));
    return output.length ? output : [[]];
}

function availableMonths() {
    const months = new Set();
    readArray(SESSION_KEY).forEach(function (item) { addMonth(months, item && item.date); });
    readArray(WEIGHT_KEY).forEach(function (item) { addMonth(months, item && item.date); });
    Object.keys(readFoodLog() || {}).forEach(function (key) { addMonth(months, key); });
    if (!months.size) months.add(monthKeyForDate(new Date()));
    return Array.from(months).filter(function (month) { return /^\d{4}-\d{2}$/.test(month); }).sort().reverse().slice(0, 24);
}

function preferredMonthKey() {
    const current = monthKeyForDate(new Date());
    if (monthHasMeaningfulData(current)) return current;
    const previous = shiftMonth(current, -1);
    return monthHasMeaningfulData(previous) ? previous : current;
}
function monthHasMeaningfulData(month) {
    return readArray(SESSION_KEY).some(function (item) { return inMonth(item && item.date, month); }) ||
        readArray(WEIGHT_KEY).some(function (item) { return inMonth(item && item.date, month); }) ||
        Object.keys(readFoodLog() || {}).some(function (key) { return inMonth(key, month); });
}
function monthBounds(monthKey) {
    const parts = monthKey.split("-").map(Number);
    const endDay = new Date(parts[0], parts[1], 0).getDate();
    const current = monthKey === monthKeyForDate(new Date());
    return { monthKey: monthKey, start: monthKey + "-01", end: monthKey + "-" + String(endDay).padStart(2, "0"), isCurrent: current };
}
function daysInMonth(monthKey) { const p = monthKey.split("-").map(Number); return new Date(p[0], p[1], 0).getDate(); }
function shiftMonth(monthKey, delta) { const p = monthKey.split("-").map(Number); return monthKeyForDate(new Date(p[0], p[1] - 1 + delta, 1, 12)); }
function monthKeyForDate(date) { return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0"); }
function labelForMonth(monthKey, monthOnly) { const p = monthKey.split("-").map(Number); return new Intl.DateTimeFormat(undefined, monthOnly ? { month: "long" } : { month: "long", year: "numeric" }).format(new Date(p[0], p[1] - 1, 1, 12)); }
function localDate(date) { const d = date || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function inMonth(date, month) { return String(date || "").slice(0, 7) === month; }
function addMonth(set, date) { const month = String(date || "").slice(0, 7); if (/^\d{4}-\d{2}$/.test(month)) set.add(month); }
function byDate(a, b) { return String(a && a.date || "").localeCompare(String(b && b.date || "")); }
function validWeight(entry) { return /^\d{4}-\d{2}-\d{2}$/.test(String(entry && entry.date || "")) && Number(entry && entry.weight) > 0; }
function dateMs(value) { const n = new Date(String(value).slice(0, 10) + "T12:00:00").getTime(); return Number.isFinite(n) ? n : 0; }
function rollingWeightAverage(entries, date) { const end = dateMs(date), start = end - 6 * DAY_MS; const values = entries.filter(function (item) { const t = dateMs(item.date); return t >= start && t <= end; }).map(function (item) { return Number(item.weight); }).filter(Number.isFinite); return values.length ? average(values) : null; }
function countRecordedSets(session) { return (session && session.exercises || []).reduce(function (sum, exercise) { return sum + (exercise.sets || []).filter(isRecordedSet).length; }, 0); }
function isRecordedSet(set) { return Number(set && set.durationSeconds) > 0 || Number(set && set.reps) > 0 || Number(set && set.weight) > 0 || (set && set.completed === true); }
function bestWeightedSet(sets) { const valid = (sets || []).filter(function (set) { return Number(set && set.weight) > 0 && Number(set && set.reps) > 0; }).map(function (set) { return { set: set, e1rm: Number(set.weight) * (1 + Number(set.reps) / 30) }; }); valid.sort(function (a,b) { return b.e1rm - a.e1rm; }); return valid[0] || null; }
function exerciseName(id) { const found = getAllExercises().find(function (exercise) { return String(exercise.id) === String(id); }); return found && found.name ? found.name : String(id || "Exercise").split("-").map(function (word) { return word ? word[0].toUpperCase() + word.slice(1) : ""; }).join(" "); }
function longestDateStreak(dates) { const sorted = Array.from(new Set(dates)).sort(); let best = 0, current = 0, last = null; sorted.forEach(function (value) { const time = dateMs(value); if (last != null && Math.round((time - last) / DAY_MS) === 1) current += 1; else current = 1; best = Math.max(best, current); last = time; }); return best; }
function average(values) { const clean = values.map(Number).filter(Number.isFinite); return clean.length ? clean.reduce(function (a,b) { return a+b; }, 0) / clean.length : null; }
function finite(value) { if (value === null || value === undefined || value === "") return null; const n = Number(value); return Number.isFinite(n) ? n : null; }
function round1(value) { return Math.round(Number(value) * 10) / 10; }
function formatSigned(value, digits) { const n = Number(value); if (!Number.isFinite(n)) return "—"; return (n > 0 ? "+" : "") + n.toFixed(digits == null ? 1 : digits); }
function formatDuration(minutes) { const n = Math.max(0, Math.round(Number(minutes) || 0)); if (n < 60) return n + "m"; const h = Math.floor(n / 60), m = n % 60; return m ? h + "h " + m + "m" : h + "h"; }
function capitalize(value) { const text = String(value || ""); return text ? text[0].toUpperCase() + text.slice(1) : text; }
function hubSummary(report) { const bits = []; if (report.training.workouts) bits.push(report.training.workouts + " workouts"); if (report.prCount) bits.push(report.prCount + " PRs"); if (report.weight.available) bits.push(formatSigned(report.weight.change,1) + " lb"); return bits.join(" · ") || "Your month in review"; }
function seenMonths() { return new Set(readArray(SEEN_KEY)); }
function markSeen(month) { const values = seenMonths(); values.add(month); localStorage.setItem(SEEN_KEY, JSON.stringify(Array.from(values).slice(-36))); }
function readArray(key) { try { const value = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(value) ? value : []; } catch { return []; } }
function readObject(key) { try { const value = JSON.parse(localStorage.getItem(key) || "null"); return value && typeof value === "object" && !Array.isArray(value) ? value : null; } catch { return null; } }
function escapeHtml(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]; }); }
function loadImage(src) { return new Promise(function (resolve, reject) { const image = new Image(); image.onload = function () { resolve(image); }; image.onerror = reject; image.src = src; }); }
function drawRoundRect(ctx, x, y, w, h, r) { if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x,y,w,h,r); return; } ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) { const words = String(text || "").split(/\s+/); let line = ""; words.forEach(function (word) { const test = line ? line + " " + word : word; if (ctx.measureText(test).width > maxWidth && line) { ctx.fillText(line,x,y); line = word; y += lineHeight; } else line = test; }); if (line) ctx.fillText(line,x,y); }
