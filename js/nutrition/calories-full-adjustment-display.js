import { isSimulatedLocked, openProPreview } from "../core/membership-simulator.js";
import { getEnergyBalanceState } from "./energy-balance-state.js?v=adaptive-flux-2";
import { recentWeightGuardCopy } from './recent-weight-guard.js?v=recent-weight-guard-1';
import {
    getActiveNutritionPhase,
    getActivePhaseMetrics,
    saveNutritionPhase
} from "./nutrition-phase.js?v=calorie-authority-recovery-1";
import { setCurrentCalories } from "./nutrition-storage.js?v=weekly-ma-coach-1";
import { calculateDisplayWeightTrend, normalizeWeightEntries } from "../core/weight-trend.js?v=nutrition-display-regression-1";
import { getLoggedCalorieWindow, localDateKey, previousDateKey } from "./food-log-data.js?v=adaptive-calorie-average-1";
import { buildCoordinatedWeeklyUpdate, buildLiveExpenditureUpdate, markPhaseCheckHandled, readAdjustmentHold, startAdjustmentHold, WEEKLY_ADJUSTMENT_CAP } from "./calorie-adjustment-coordinator.js?v=live-expenditure-target-1";
import { getCalculatedMaintenanceEstimate } from "./calculated-maintenance.js?v=independent-tdee-staged-target-1";
import { getMaintenanceUpdateMode, markMaintenanceCheckInReviewed, readMaintenanceCheckInState } from "./maintenance-check-in.js?v=calendar-checkin-day-1";
import { buildPendingCalorieCheckMessage } from "./calorie-check-feedback.js?v=all-calorie-requirements-1";

const FIRST_CHECK_DAY = 14;
const WEIGHT_KEY = "forge_weight_entries";
const WEEKLY_REVIEW_PREVIEW_KEY = "level_up_weekly_review_preview";
let refreshScheduled = false;
let refreshAgain = false;
let weeklyReviewReadyState = null;

function formatRate(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return "--";
    const sign = number > 0 ? "+" : number < 0 ? "−" : "";
    return `${sign}${Math.abs(number).toFixed(2)} lb/week`;
}

function formatSignedCalories(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return "--";
    if (Math.abs(number) < 0.5) return "0";
    return `${number > 0 ? "+" : "−"}${Math.abs(Math.round(number))}`;
}

function setText(node, value) {
    if (!node || node.textContent === value) return false;
    node.textContent = value;
    return true;
}

function setSuggestionHeading(value) {
    setText(document.querySelector("#nutrition-current-phase [data-phase-calorie-suggestion] > span"), value);
}

function setWeeklyReviewReadyState(ready, reason = ready ? "ready" : "unavailable") {
    const next = Boolean(ready);
    const previousReason = document.documentElement.dataset.weeklyCalorieReviewReason;
    if (document.documentElement.dataset.weeklyCalorieReviewReady !== String(next)) document.documentElement.dataset.weeklyCalorieReviewReady = String(next);
    if (previousReason !== reason) document.documentElement.dataset.weeklyCalorieReviewReason = reason;
    if (weeklyReviewReadyState === next && previousReason === reason) return;
    weeklyReviewReadyState = next;
    window.dispatchEvent(new CustomEvent("levelup:weekly-calorie-review-readiness", {
        detail: { ready: next }
    }));
}

function hasTodaysWeighIn() {
    try {
        const entries = normalizeWeightEntries(JSON.parse(localStorage.getItem(WEIGHT_KEY) || "[]"));
        return entries.some(entry => entry.date === localDateKey());
    } catch {
        return false;
    }
}

function syncAppliedTargetAcrossSurfaces(targetCalories) {
    const target = Math.round(Number(targetCalories));
    if (!Number.isFinite(target)) return;
    const primary = `${target} kcal/day`;
    const secondary = "Adjustment applied · reassess in 7 days";
    setSuggestionHeading("Current Calorie Target");
    setText(document.querySelector("#weight-calorie-suggestion-card h3"), "Current Calorie Target");
    setText(document.getElementById("weight-calorie-suggestion"), primary);
    setText(document.getElementById("weight-calorie-suggestion-total"), "Your active nutrition target.");
    const nutritionCard = document.querySelector("#nutrition-current-phase [data-phase-calorie-suggestion]");
    setText(nutritionCard?.querySelector("strong"), primary);
    setText(nutritionCard?.querySelector("small"), secondary);
    hideWeightReview();
    setWeeklyReviewReadyState(false);
    document.querySelector(".progress-weekly-review-alert")?.remove();
}

function hideWeightReview() {
    document.querySelector("#weight-calorie-suggestion-card [data-weekly-calorie-review]")?.remove();
}

function showWeightReview() {
    hideWeightReview();
}

function closeWeeklyReviewModal() {
    document.querySelector("[data-weekly-calorie-modal]")?.remove();
}

function openWeeklyReviewModal(event = {}) {
    if ((typeof isSimulatedLocked === "function" && isSimulatedLocked())) {openProPreview("Weekly check-ins");return;}
    if (getMaintenanceUpdateMode() === "track") return;
    const phase = getActiveNutritionPhase();
    if (!phase) return;
    const liveMetrics = getActivePhaseMetrics(phase, { rolling: true });
    const preview = event?.detail?.preview === true || sessionStorage.getItem(WEEKLY_REVIEW_PREVIEW_KEY) === "1";
    const visibleTrend = getVisibleTrend(liveMetrics);
    const targetRate = Number(liveMetrics?.targetRateLbPerWeek ?? phase?.targetWeeklyRate);
    const fallbackActual = Number.isFinite(targetRate) ? targetRate - 0.25 : 0;
    const previewActual = Number.isFinite(Number(visibleTrend?.weeklyChange))
        ? Number(visibleTrend.weeklyChange)
        : Number.isFinite(Number(liveMetrics?.actualRateLbPerWeek))
            ? Number(liveMetrics.actualRateLbPerWeek)
            : fallbackActual;
    const metrics = preview
        ? { ...liveMetrics, recommendationReady: true, status: "NEEDS ATTENTION", actualRateLbPerWeek: previewActual, targetRateLbPerWeek: targetRate }
        : liveMetrics;
    const recommendation = buildSharedRecommendation(metrics, phase, { preview });
    if ((!preview && !metrics?.recommendationReady && !canReopenAcceptedReview(phase, metrics, recommendation)) || !recommendation) return;

    closeWeeklyReviewModal();
    const modal = document.createElement("div");
    modal.className = "weekly-calorie-modal";
    modal.dataset.weeklyCalorieModal = "1";
    modal.innerHTML = `
        <section class="weekly-calorie-modal-card" role="dialog" aria-modal="true" aria-labelledby="weekly-calorie-modal-title">
            <header><div><span>${preview ? "TEST PREVIEW · " : ""}WEEKLY CALORIE REVIEW</span><h2 id="weekly-calorie-modal-title">${recommendation.guardedHold || recommendation.targetChange === 0 ? "Keep your current target this week" : "Your recommended target"}</h2></div><button type="button" data-weekly-modal-close aria-label="Close review">×</button></header>
            <p>${preview ? "This demonstrates what the review would show using your current data. Nothing in this preview will be saved." : "Your logged week, full calculation and recommended change now."}</p>
            ${!recommendation.guardedHold && recommendation.targetChange === 0 ? `<p class="weekly-calorie-modal-cap">Your three-week weight trend and logged intake support keeping your saved target of ${recommendation.previousTarget} kcal/day. No calorie change is needed this week.</p>` : ""}
            ${recommendation.guardedHold ? `<p class="weekly-calorie-modal-cap">${recentWeightGuardCopy(recommendation.recentTrendGuard, recommendation.targetCalories)}</p>` : ""}
            ${!preview && !hasTodaysWeighIn() ? `<small class="weekly-calorie-modal-cap">For the best estimate, weigh in today before reviewing. This is optional—you can still use the recommendation below.</small>` : ""}
            <div class="weekly-calorie-modal-breakdown">
                <div><span>Current saved target</span><strong>${recommendation.previousTarget} kcal/day</strong></div>
                <div><span>Logged weekly average${recommendation.weeklyAverageLoggedDays ? ` (${recommendation.weeklyAverageLoggedDays}/${recommendation.weeklyAverageTotalDays || 7} days)` : ""}</span><strong>${Number.isFinite(recommendation.weeklyAverageCalories) ? `${recommendation.weeklyAverageCalories} kcal/day` : "Not enough logged days"}</strong></div>
                <div><span>${getVisibleTrend(metrics)?.windowDays || 21}-day weight trend</span><strong>${formatRate(recommendation.actualRate)}</strong></div>
                <div><span>Goal weight trend</span><strong>${formatRate(recommendation.targetRate)}</strong></div>
                ${!recommendation.guardedHold ? `<div><span>${recommendation.goalDailyAdjustment > 0 ? "Goal-pacing surplus" : recommendation.goalDailyAdjustment < 0 ? "Goal-pacing deficit" : "Goal-pacing adjustment"}</span><strong>${formatSignedCalories(recommendation.goalDailyAdjustment)} cal/day</strong></div>
                ${recommendation.usesLiveExpenditure
                    ? `<div><span>Current expenditure</span><strong>${recommendation.fullMaintenanceCalories} kcal/day</strong></div>`
                    : `<div><span>Calories needed for goal pace</span><strong>${formatSignedCalories(recommendation.requestedPaceCorrection)} cal/day</strong></div>`}
                <div><span>Full goal-pacing estimate</span><strong>${recommendation.goalPacingTarget} kcal/day</strong></div>` : ""}
                <div class="weekly-calorie-modal-result"><span>${recommendation.isStagedTarget ? "Recommended staged target now" : "Recommended target now"}</span><strong>${recommendation.targetCalories} kcal/day</strong></div>
            </div>
            ${recommendation.isStagedTarget ? `<small class="weekly-calorie-modal-cap">This is a staged target. Level Up limits each weekly change and will reassess your progress next week.</small>` : ""}
            ${recommendation.capped ? `<small class="weekly-calorie-modal-cap">Limited to ${formatSignedCalories(recommendation.behavioralChange ?? recommendation.targetChange)} calories from ${Number.isFinite(recommendation.actualIntakeCalories) ? `your ${recommendation.actualIntakeCalories} weekly average` : "your current target"}. The saved target changes by ${formatSignedCalories(recommendation.targetChange)}. Level Up will reassess next week.</small>` : ""}
            <div class="weekly-calorie-modal-actions">
                <button id="weekly-modal-review-apply" class="primary-btn" type="button">${preview ? `Test update to ${recommendation.targetCalories}` : recommendation.guardedHold ? `Use ${recommendation.targetCalories} and reassess next week` : recommendation.targetChange === 0 ? "Confirm current target" : `Update to ${recommendation.targetCalories}`}</button>
                <button id="weekly-modal-review-keep" class="secondary-btn" type="button">${preview ? "Close preview" : `Keep ${recommendation.previousTarget}`}</button>
            </div>
            <small data-weekly-modal-status aria-live="polite"></small>
        </section>`;
    modal.addEventListener("click", event => {
        if (event.target === modal || event.target.closest?.("[data-weekly-modal-close]")) closeWeeklyReviewModal();
    });
    document.body.appendChild(modal);
    if (preview) {
        const finishPreview = () => {
            sessionStorage.removeItem(WEEKLY_REVIEW_PREVIEW_KEY);
            closeWeeklyReviewModal();
            window.dispatchEvent(new CustomEvent("levelup:maintenance-check-in-updated", { detail: { action: "preview-finished" } }));
        };
        modal.querySelector("#weekly-modal-review-apply")?.addEventListener("click", finishPreview);
        modal.querySelector("#weekly-modal-review-keep")?.addEventListener("click", finishPreview);
    } else {
        modal.querySelector("#weekly-modal-review-apply")?.addEventListener("click", applyEvent => {
            applyFullAdjustment(applyEvent, { phase, metrics, recommendation });
        });
    }
    modal.querySelector("[data-weekly-modal-close]")?.focus();
}

function getVisibleTrend(metrics) {
    if (metrics?.isFutureTest) return null;
    try {
        const entries = normalizeWeightEntries(JSON.parse(localStorage.getItem(WEIGHT_KEY) || "[]"));
        const latestDate = entries.at(-1)?.date || null;
        return calculateDisplayWeightTrend(entries, { endDate: latestDate });
    } catch {
        return null;
    }
}

function readCheckState() {
    try {
        const state = JSON.parse(localStorage.getItem("level_up_weekly_phase_checkin_state") || "{}");
        return state && typeof state === "object" && !Array.isArray(state) ? state : {};
    } catch {
        return {};
    }
}

function getHandledCheck(phase, checkDay) {
    if (!phase || !Number.isFinite(Number(checkDay))) return null;
    const key = String(phase?.id || `${phase?.goalId || "phase"}|${phase?.startDate || ""}`);
    const record = readCheckState()?.[key];
    return Number(record?.lastHandledCheckDay) === Number(checkDay) ? record : null;
}

function canReopenAcceptedReview(phase, metrics, recommendation) {
    const handled = getHandledCheck(phase, metrics?.trend?.checkDay);
    if (handled?.action !== "coordinated-weekly-review" || !recommendation?.usesLiveExpenditure
        || recommendation.targetChange === 0 || !Number.isFinite(recommendation.weeklyAverageCalories)) return false;
    const handledAt = new Date(handled.handledAt);
    return Number.isFinite(handledAt.getTime()) && localDateKey(handledAt) === localDateKey(new Date());
}

function markCheckHandled(phase, checkDay, action) {
    markPhaseCheckHandled(phase, checkDay, action);
}

function getHold(phase, currentCalories) {
    return readAdjustmentHold({ phase, currentCalories });
}

function restoreIndependentReviewMaintenance(phase) {
    const currentTarget = Number(phase?.currentCalories ?? phase?.startCalories);
    const hold = getHold(phase, currentTarget);
    const holdSource = String(hold?.source || "");
    const reviewState = readMaintenanceCheckInState();
    const isAcceptedReview = holdSource === "accepted-weekly-calorie-review"
        || (holdSource === "coordinated-tdee-and-adaptive-update" && reviewState?.action === "coordinated-weekly-review");
    if (!hold || !isAcceptedReview) return phase;
    const estimate = getCalculatedMaintenanceEstimate();
    const independentMaintenance = Math.round(Number(hold.maintenanceCalories ?? phase.maintenanceCalories));
    if (!Number.isFinite(independentMaintenance) || independentMaintenance <= 0 || estimate?.reviewSynchronized === true) return phase;
    if (Math.round(Number(phase.maintenanceCalories)) === independentMaintenance) return phase;
    const saved = saveNutritionPhase({
        goalId: phase.goalId,
        maintenanceCalories: independentMaintenance,
        targetCalories: currentTarget
    });
    if (!saved?.phase) return phase;
    localStorage.setItem("level_up_manual_maintenance_calories", String(independentMaintenance));
    return saved.phase;
}

function buildSharedRecommendation(metrics, phase, { preview = false } = {}) {
    const currentMaintenance = Number(phase?.maintenanceCalories);
    const currentTarget = Number(phase?.currentCalories ?? phase?.startCalories);
    const estimate = getCalculatedMaintenanceEstimate();
    if (!preview && estimate?.freshEvidence === false) return null;
    const proposedMaintenance = Number.isFinite(Number(estimate?.maintenanceCalories))
        ? Number(estimate.maintenanceCalories)
        : currentMaintenance;
    const liveBaseline = getAdaptiveCalorieBaseline(metrics, currentTarget);
    const baseline = preview && !liveBaseline.useLoggedAverage
        ? {
            ...liveBaseline,
            calories: currentTarget,
            useLoggedAverage: true,
            intake: { ...(liveBaseline.intake || {}), loggedDays: 7, totalDays: 7, averageCalories: currentTarget }
        }
        : liveBaseline;
    const liveUpdate = buildLiveExpenditureUpdate({
        currentMaintenance,
        currentTarget,
        expenditure: getEnergyBalanceState().currentExpenditure,
        targetRate: metrics?.targetRateLbPerWeek
    });
    const update = liveUpdate ?? buildCoordinatedWeeklyUpdate({
        currentMaintenance,
        proposedMaintenance,
        currentTarget,
        actualRate: metrics?.actualRateLbPerWeek,
        targetRate: metrics?.targetRateLbPerWeek,
        adaptiveReady: metrics?.recommendationReady === true && !["ON TRACK", "MAINTAINING"].includes(metrics?.status),
        actualIntakeCalories: baseline.useLoggedAverage ? baseline.calories : null,
        maximumChange: WEEKLY_ADJUSTMENT_CAP
    });
    if (!update) return null;
    const fullTargetCalories = Number.isFinite(Number(update.fullRequestedTarget))
        ? Math.round(Number(update.fullRequestedTarget) / 25) * 25
        : update.targetCalories;
    const rawTargetRate = metrics?.targetRateLbPerWeek;
    const goalDailyAdjustment = liveUpdate?.goalDailyAdjustment ?? (rawTargetRate !== null && rawTargetRate !== undefined && rawTargetRate !== "" && Number.isFinite(Number(rawTargetRate))
        ? Math.round(Number(rawTargetRate) * 500 / 25) * 25
        : 0);
    const goalPacingTarget = liveUpdate?.targetCalories ?? Math.round((proposedMaintenance + goalDailyAdjustment) / 25) * 25;
    return {
        ...update,
        estimate,
        fullMaintenanceCalories: liveUpdate?.maintenanceCalories ?? Math.round(proposedMaintenance),
        fullTargetCalories,
        goalDailyAdjustment,
        goalPacingTarget,
        isStagedTarget: !update.guardedHold && Math.round(update.targetCalories) !== goalPacingTarget,
        actualRate: Number(metrics?.actualRateLbPerWeek),
        targetRate: Number(metrics?.targetRateLbPerWeek),
        weeklyAverageCalories: baseline.useLoggedAverage ? Math.round(baseline.calories) : null,
        weeklyAverageLoggedDays: baseline.intake?.loggedDays ?? 0,
        weeklyAverageTotalDays: baseline.intake?.totalDays ?? 7
    };
}

function getAdaptiveCalorieBaseline(metrics, currentCalories) {
    const endDate = previousDateKey(localDateKey());
    let startDate = endDate;
    for (let day = 1; day < 7; day += 1) startDate = previousDateKey(startDate);
    const intake = getLoggedCalorieWindow({
        startDate,
        endDate,
        minLoggedDays: 4,
        // Past logged days remain eligible without an explicit completion tap.
        // Today is excluded by endDate, so partial current-day intake is not used.
        requireCompleted: false
    });
    const useLoggedAverage = intake.sufficient && Number.isFinite(Number(intake.averageCalories));
    return {
        calories: useLoggedAverage ? Number(intake.averageCalories) : Number(currentCalories),
        intake,
        useLoggedAverage
    };
}

function calorieBaselineCopy(baseline) {
    const intake = baseline?.intake;
    if (!intake?.totalDays) return "using current target";
    if (!baseline.useLoggedAverage) {
        return `current target (${intake.loggedDays}/${intake.totalDays} days logged)`;
    }
    return `logged average (${intake.loggedDays}/${intake.totalDays} days)`;
}

function pendingFoodLogCopy(baseline) {
    const logged = Math.max(0, Math.round(Number(baseline?.intake?.loggedDays) || 0));
    const needed = Math.max(0, 4 - logged);
    return `No calorie recommendation yet · Log ${needed} more logged food day${needed === 1 ? "" : "s"} in the current 7-day window (${logged}/4)`;
}

function hideCoachActions() {
    const apply = document.getElementById("weekly-coach-apply") || document.getElementById("goal-check-in-apply");
    const keep = document.getElementById("weekly-coach-keep");
    if (apply) apply.hidden = true;
    if (keep) keep.hidden = true;
}

function syncCurrentPhaseCard(metrics) {
    const card = document.getElementById("nutrition-current-phase");
    if (!card) return;
    setText(card.querySelector(".nutrition-current-phase-head b"), metrics.status);

    const grid = card.querySelector(".nutrition-current-phase-grid");
    if (!grid) return;
    const actualCell = [...grid.children].find(cell => {
        const label = cell.querySelector("span")?.textContent?.trim();
        return label === "Actual Since Start" || label === "Current Weekly Trend";
    });
    setText(actualCell?.querySelector("span"), "Current Weekly Trend");

    const visibleTrend = getVisibleTrend(metrics);
    const visibleRate = visibleTrend?.weeklyChange === null || visibleTrend?.weeklyChange === undefined
        ? NaN
        : Number(visibleTrend.weeklyChange);
    const actual = Number.isFinite(visibleRate) ? visibleRate : Number(metrics.actualRateLbPerWeek);
    const isPreliminary = Number.isFinite(visibleRate)
        ? visibleTrend.status === "preliminary"
        : metrics.status === "PRELIMINARY TREND";
    const actualText = Number.isFinite(actual)
        ? `${isPreliminary ? "Preliminary · " : ""}${formatRate(actual)}`
        : metrics.status === "BUILDING TREND"
            ? "Calibrating"
            : "Need more data";
    setText(actualCell?.querySelector("strong"), actualText);
}

function syncCoach(metrics, phase) {
    const card = document.getElementById("goal-check-in-card");
    const trend = metrics.trend;
    if (!card || !trend) return;

    const actual = Number(metrics.actualRateLbPerWeek);
    const target = Number(metrics.targetRateLbPerWeek);
    const currentCalories = Number(phase.currentCalories ?? phase.startCalories);
    const baseline = getAdaptiveCalorieBaseline(metrics, currentCalories);
    const checkDay = Number(trend.checkDay);
    const weeklyCoach = card.dataset.weeklyCoach === "1";

    if (weeklyCoach) {
        setText(document.getElementById("weekly-coach-previous-label"), metrics.status === "PRELIMINARY TREND" ? "Starting Trend" : "Previous 7-Day Avg");
        setText(document.getElementById("weekly-coach-previous"), Number.isFinite(Number(trend.previousAverage)) ? `${Number(trend.previousAverage).toFixed(1)} lb` : "--");
        setText(document.getElementById("weekly-coach-current"), Number.isFinite(Number(trend.currentAverage)) ? `${Number(trend.currentAverage).toFixed(1)} lb` : "--");
        setText(document.getElementById("weekly-coach-actual"), Number.isFinite(actual) ? formatRate(actual) : "--");
        setText(document.getElementById("weekly-coach-target"), Number.isFinite(target) ? formatRate(target) : "--");
        setText(document.getElementById("weekly-coach-status"), metrics.status);
    } else {
        setText(document.getElementById("goal-check-in-status"), metrics.status);
    }

    const messageNode = document.getElementById(weeklyCoach ? "weekly-coach-message" : "goal-check-in-message");
    const suggestionNode = document.getElementById(weeklyCoach ? "weekly-coach-suggestion" : "goal-check-in-suggested");

    if (metrics.status === "BUILDING TREND") {
        setText(messageNode, `Keep logging weight. Your Week 1 informational check-in is on Day 7; calorie decisions wait until Day ${FIRST_CHECK_DAY}.`);
        setText(suggestionNode, `First calorie decision: Day ${FIRST_CHECK_DAY}.`);
        hideCoachActions();
        return;
    }

    if (metrics.status === "PRELIMINARY TREND") {
        setText(messageNode, `Week 1 informational check-in: ${formatRate(actual)}. Calories stay unchanged until the first decision on Day ${FIRST_CHECK_DAY}.`);
        setText(suggestionNode, `Hold the current target until Day ${FIRST_CHECK_DAY}.`);
        hideCoachActions();
        return;
    }

    if (metrics.status === "AWAITING WEIGH-IN") {
        const pendingDay = Number.isFinite(checkDay) ? checkDay : FIRST_CHECK_DAY;
        setText(messageNode, Number.isFinite(actual)
            ? `Your measured weekly trend remains ${formatRate(actual)}. A new weigh-in is needed to run the pending assessment.`
            : "The scheduled phase assessment is due, but another weigh-in is needed before it can run.");
        setText(suggestionNode, `Log a new weigh-in to run the Day ${pendingDay} assessment.`);
        hideCoachActions();
        return;
    }

    if (!Number.isFinite(actual) || !Number.isFinite(target)) {
        setText(messageNode, "Need more weight data before evaluating this phase.");
        setText(suggestionNode, "Keep logging weight consistently.");
        hideCoachActions();
        return;
    }

    if (metrics.recommendationReady && !baseline.useLoggedAverage) {
        setText(messageNode, `Your current 7-day trend is ${formatRate(actual)} versus a target of ${formatRate(target)}.`);
        setText(suggestionNode, `${pendingFoodLogCopy(baseline)}. Your pace is informational until then.`);
        hideCoachActions();
        return;
    }

    const hold = getHold(phase, currentCalories);
    if (hold) {
        setText(messageNode, hold.source === "recent-weight-guard"
            ? "Calories are unchanged while we collect another week of weight and food logs."
            : "The calorie adjustment is being measured. Hold the current target for 7 days before another change.");
        setText(suggestionNode, `Current target: ${Math.round(currentCalories)} kcal/day · reassess in ${hold.daysRemaining} day${hold.daysRemaining === 1 ? "" : "s"}.`);
        hideCoachActions();
        return;
    }

    if (getHandledCheck(phase, checkDay)) {
        setText(messageNode, `The Day ${checkDay} check-in has already been handled.`);
        setText(suggestionNode, `Next scheduled check: Day ${trend.nextCheckDay || checkDay + 7}.`);
        hideCoachActions();
        return;
    }

    if (!metrics.recommendationReady || !Number.isFinite(currentCalories)) {
        setText(messageNode, `Current weekly trend: ${formatRate(actual)} · Target: ${formatRate(target)}.`);
        setText(suggestionNode, "No calorie change is unlocked yet.");
        hideCoachActions();
        return;
    }

    const recommendation = buildSharedRecommendation(metrics, phase);
    if (!recommendation) {
        setText(suggestionNode, "The shared weekly calorie review could not calculate a safe update yet.");
        hideCoachActions();
        return;
    }
    if (recommendation.guardedHold) {
        setText(messageNode, recentWeightGuardCopy(recommendation.recentTrendGuard, currentCalories));
        setText(suggestionNode, "Keep your target and review again next week.");
        hideCoachActions();
        return;
    }
    if (recommendation.targetChange === 0) {
        setText(messageNode, `Your current 7-day trend is ${formatRate(actual)} versus a target of ${formatRate(target)}.`);
        setText(suggestionNode, `The combined TDEE and goal-pace review supports keeping calories at ${Math.round(currentCalories)} kcal/day.`);
        hideCoachActions();
        return;
    }
    card.dataset.fullAdjustmentCalories = String(recommendation.targetCalories);
    card.dataset.fullAdjustmentDelta = String(recommendation.targetChange);
    card.dataset.fullAdjustmentCheckDay = String(checkDay);

    setText(messageNode, recommendation.usesLiveExpenditure
        ? `Current weekly trend: ${formatRate(actual)} · Target: ${formatRate(target)}. Level Up adds your goal adjustment to current expenditure.`
        : `Current weekly trend: ${formatRate(actual)} · Target: ${formatRate(target)}. This review applies the trend gap once to your logged-day calorie average, then waits 7 days.`);
    setText(suggestionNode, recommendation.usesLiveExpenditure
        ? `Current expenditure ${recommendation.fullMaintenanceCalories} · goal adjustment ${formatSignedCalories(recommendation.goalDailyAdjustment)} → ${recommendation.targetCalories} kcal/day.`
        : `Logged average ${recommendation.weeklyAverageCalories} · pace correction ${formatSignedCalories(recommendation.requestedPaceCorrection)} → ${recommendation.targetCalories} kcal/day.`);

    const apply = document.getElementById(weeklyCoach ? "weekly-coach-apply" : "goal-check-in-apply");
    if (apply) {
        apply.hidden = false;
        apply.textContent = `Apply ${formatSignedCalories(recommendation.targetChange)} kcal/day`;
    }
    const keep = document.getElementById("weekly-coach-keep");
    if (keep) keep.hidden = false;
}

function syncSuggestedCalories(metrics, phase) {
    if (metrics.isFutureTest) {
        setWeeklyReviewReadyState(false);
        return;
    }

    const currentCalories = Number(phase.currentCalories ?? phase.startCalories);
    if (!Number.isFinite(currentCalories)) {
        setWeeklyReviewReadyState(false);
        return;
    }
    const baseline = getAdaptiveCalorieBaseline(metrics, currentCalories);

    let primary = `${Math.round(currentCalories)} kcal/day`;
    let secondary = "";
    let heading = "Current Calorie Target";
    const trend = metrics.trend;
    const checkDay = Number(trend?.checkDay);
    const target = Number(metrics.targetRateLbPerWeek);
    const actual = Number(metrics.actualRateLbPerWeek);
    const hold = getHold(phase, currentCalories);
    const visibleRate = getVisibleTrend(metrics)?.weeklyChange;
    const handled = getHandledCheck(phase, checkDay);
    const sharedRecommendation = metrics.recommendationReady && baseline.useLoggedAverage && !hold && !handled
        ? buildSharedRecommendation(metrics, phase)
        : null;
    const acceptedRecommendation = handled ? buildSharedRecommendation(metrics, phase) : null;
    const canReopen = canReopenAcceptedReview(phase, metrics, acceptedRecommendation);
    // Never surface the nutrition review banner before Wednesday.
    const reviewReady = new Date(`${localDateKey()}T12:00:00`).getDay() === 3 && (canReopen || Boolean(
        sharedRecommendation
        && Number.isFinite(actual)
        && Number.isFinite(target)
    ));
    const reviewReason = canReopen ? "ready" : hold ? "hold" : handled ? "handled"
        : !metrics.recommendationReady ? "weight-data"
        : !baseline.useLoggedAverage ? "food-data"
        : reviewReady ? "ready" : sharedRecommendation ? "no-change" : "unavailable";
    setWeeklyReviewReadyState(reviewReady, reviewReason);

    if (canReopen) {
        secondary = "A corrected recommendation is available. Reopen today’s calorie review.";
    } else if (hold) {
        primary = `${Math.round(currentCalories)} kcal/day`;
        secondary = `${hold.source === "recent-weight-guard" ? "Calories held" : "Adjustment applied"} · reassess in ${hold.daysRemaining} day${hold.daysRemaining === 1 ? "" : "s"}`;
    } else if (metrics.status === "AWAITING WEIGH-IN") {
        secondary = buildPendingCalorieCheckMessage({ metrics, visibleRate, foodLoggedDays: baseline?.intake?.loggedDays });
    } else if (metrics.status === "PRELIMINARY TREND") {
        secondary = `${calorieBaselineCopy(baseline)} · Week 1 informational check-in · first calorie decision on Day ${FIRST_CHECK_DAY}`;
    } else if (metrics.status === "BUILDING TREND") {
        secondary = `${calorieBaselineCopy(baseline)} · preliminary trend begins on Day 7`;
    } else if (metrics.recommendationReady && !baseline.useLoggedAverage) {
        secondary = pendingFoodLogCopy(baseline);
    } else if (metrics.recommendationReady && ["ON TRACK", "MAINTAINING"].includes(metrics.status)) {
        heading = "Suggested Calories";
        secondary = `${calorieBaselineCopy(baseline)} · on track · next check Day ${trend?.nextCheckDay || "--"}`;
    } else if (handled) {
        secondary = `Day ${checkDay} check handled · next check Day ${trend?.nextCheckDay || checkDay + 7}`;
    } else if (metrics.recommendationReady && Number.isFinite(actual) && Number.isFinite(target)) {
        heading = "Weekly Calorie Review";
        const recommendation = sharedRecommendation || buildSharedRecommendation(metrics, phase);
        if (!recommendation) return;
        primary = `${recommendation.targetCalories} kcal/day`;
        secondary = recommendation.guardedHold
            ? recentWeightGuardCopy(recommendation.recentTrendGuard, currentCalories)
            : recommendation.targetChange === 0
            ? "Your current target still fits your progress."
            : "One recommended update based on your latest progress.";
        if (recommendation.targetChange !== 0 || recommendation.guardedHold) showWeightReview(recommendation);
        else hideWeightReview();
    } else {
        secondary = buildPendingCalorieCheckMessage({ metrics, visibleRate, foodLoggedDays: baseline?.intake?.loggedDays });
    }

    if (!reviewReady) {
        hideWeightReview();
    }

    const nutritionCard = document.querySelector("#nutrition-current-phase [data-phase-calorie-suggestion]");
    setSuggestionHeading(heading);
    setText(nutritionCard?.querySelector("strong"), primary);
    setText(nutritionCard?.querySelector("small"), secondary);
    setText(document.querySelector("#weight-calorie-suggestion-card h3"), "Current Calorie Target");
    setText(document.getElementById("weight-calorie-suggestion"), `${Math.round(currentCalories)} kcal/day`);
    setText(document.getElementById("weight-calorie-suggestion-total"), "Your active nutrition target.");
}

function applyFullAdjustment(event, context = {}) {
    if (getMaintenanceUpdateMode() === "track") return;
    const apply = event.target.closest?.("#weekly-coach-apply, #goal-check-in-apply, #weekly-modal-review-apply");
    if (!apply) return;
    // Recheck on Apply in case the open review became stale across midnight.
    if (getCalculatedMaintenanceEstimate()?.freshEvidence === false) return;

    const phase = context.phase || getActiveNutritionPhase();
    if (!phase) return;
    const metrics = context.metrics || getActivePhaseMetrics(phase, { rolling: true });
    const isExplicitModalRecommendation = Boolean(context.recommendation);
    if (!isExplicitModalRecommendation && (metrics.isFutureTest || !metrics.recommendationReady)) return;

    const actual = Number(metrics.actualRateLbPerWeek);
    const target = Number(metrics.targetRateLbPerWeek);
    const currentCalories = Number(phase.currentCalories ?? phase.startCalories);
    const reportedCheckDay = Number(metrics.trend?.checkDay);
    const phaseDay = Number(metrics.trend?.phaseDay);
    const checkDay = Number.isFinite(reportedCheckDay) && reportedCheckDay >= FIRST_CHECK_DAY
        ? reportedCheckDay
        : Number.isFinite(phaseDay) && phaseDay >= FIRST_CHECK_DAY
            ? phaseDay
            : FIRST_CHECK_DAY;
    if (!Number.isFinite(currentCalories)) return;
    if (!isExplicitModalRecommendation && (!Number.isFinite(actual) || !Number.isFinite(target))) return;
    if (!isExplicitModalRecommendation && (getHandledCheck(phase, checkDay) || getHold(phase, currentCalories))) return;

    const recommendation = context.recommendation || buildSharedRecommendation(metrics, phase);
    if (!recommendation) return;
    if (recommendation.guardedHold) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (recommendation.targetCalories !== currentCalories) {
            const saved = saveNutritionPhase({ goalId: phase.goalId, maintenanceCalories: phase.maintenanceCalories, targetCalories: recommendation.targetCalories });
            if (Number(saved?.phase?.currentCalories) !== recommendation.targetCalories) {
                setText(document.querySelector("[data-weekly-modal-status]"), "The target did not save. Please try again.");
                return;
            }
            setCurrentCalories(recommendation.targetCalories, "weekly review saved target hold");
            window.dispatchEvent(new CustomEvent("levelup:nutrition-updated"));
        }
        markCheckHandled(phase, checkDay, "recent-trend-held");
        markMaintenanceCheckInReviewed({ proposedMaintenance: phase.maintenanceCalories }, "recent-trend-held");
        startAdjustmentHold({ phase, calories: recommendation.targetCalories, maintenanceCalories: phase.maintenanceCalories, source: "recent-weight-guard" });
        closeWeeklyReviewModal();
        scheduleRefresh();
        return;
    }
    const independentMaintenance = Number(recommendation.fullMaintenanceCalories ?? recommendation.estimate?.maintenanceCalories ?? recommendation.maintenanceCalories);
    if (!Number.isFinite(independentMaintenance) || independentMaintenance <= 0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    apply.disabled = true;
    apply.textContent = "Updating…";

    let saved;
    try {
        saved = saveNutritionPhase({
            goalId: phase.goalId,
            maintenanceCalories: independentMaintenance,
            targetCalories: recommendation.targetCalories
        });
    } catch (error) {
        console.error("Weekly calorie target save failed:", error);
    }
    if (!saved?.phase
        || Number(saved.phase.currentCalories ?? saved.phase.startCalories) !== Number(recommendation.targetCalories)
        || Number(saved.phase.maintenanceCalories) !== independentMaintenance) {
        apply.disabled = false;
        apply.textContent = `Update to ${recommendation.targetCalories}`;
        setText(document.querySelector("[data-weekly-modal-status]"), "The target and maintenance estimate did not save together. Please try again.");
        return;
    }
    localStorage.setItem("level_up_manual_maintenance_calories", String(independentMaintenance));
    setCurrentCalories(recommendation.targetCalories, "shared weekly TDEE and phase-pace adjustment");
    markCheckHandled(phase, checkDay, recommendation.usesLiveExpenditure
        ? "live-expenditure-weekly-review"
        : "coordinated-weekly-review");
    markMaintenanceCheckInReviewed({ proposedMaintenance: independentMaintenance }, "coordinated-weekly-review");
    startAdjustmentHold({
        phase,
        calories: recommendation.targetCalories,
        maintenanceCalories: independentMaintenance,
        estimatedTargetCalories: recommendation.targetCalories,
        previousTarget: recommendation.previousTarget,
        previousMaintenance: recommendation.previousMaintenance,
        source: "accepted-weekly-calorie-review"
    });
    syncAppliedTargetAcrossSurfaces(recommendation.targetCalories);
    window.dispatchEvent(new CustomEvent("levelup:calorie-target-applied", {
        detail: { calories: recommendation.targetCalories, source: "weekly-calorie-review" }
    }));
    window.dispatchEvent(new CustomEvent("levelup:nutrition-updated", {
        detail: { source: "full-calorie-adjustment", calories: recommendation.targetCalories }
    }));
    closeWeeklyReviewModal();
    scheduleRefresh();
}

function refresh() {
    if ((typeof isSimulatedLocked === "function" && isSimulatedLocked()) || getMaintenanceUpdateMode() === "track") {
        setWeeklyReviewReadyState(false, "manual");
        closeWeeklyReviewModal();
        hideWeightReview();
        hideCoachActions();
        return;
    }
    let phase = getActiveNutritionPhase();
    if (!phase) {
        setWeeklyReviewReadyState(false);
        return;
    }
    let metrics = getActivePhaseMetrics(phase, { rolling: true });
    const restoredPhase = restoreIndependentReviewMaintenance(phase);
    if (restoredPhase !== phase) {
        phase = restoredPhase;
        metrics = getActivePhaseMetrics(phase, { rolling: true });
    }
    syncCurrentPhaseCard(metrics);
    syncCoach(metrics, phase);
    syncSuggestedCalories(metrics, phase);

    if (!metrics.isFutureTest) {
        setText(
            document.querySelector("#goal-check-in-card[data-weekly-coach='1'] .weekly-coach-method"),
            "The displayed weekly trend uses the same recent regression as Weight Progress. Calorie decisions begin on Day 14 and use the logged calorie average from the aligned 7-day intake window when at least 4 days are logged. Otherwise, Level Up falls back to the current target."
        );
    }
}

function runStabilizedRefresh() {
    refreshScheduled = false;
    refresh();
}

function scheduleRefresh() {
    if (refreshScheduled) {
        return;
    }
    refreshScheduled = true;
    refreshAgain = false;
    window.requestAnimationFrame(runStabilizedRefresh);
}

const content = document.getElementById("content");
if (content) {
    const selector = "#nutrition-current-phase, #goal-check-in-card, #weight-calorie-suggestion-card, [data-phase-calorie-suggestion]";
    new MutationObserver(records => {
        if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1 &&
            (node.matches?.(selector) || node.querySelector?.(selector))))) scheduleRefresh();
    }).observe(content, {
        childList: true,
        subtree: true
    });
}

document.addEventListener("click", applyFullAdjustment);
window.addEventListener("levelup:open-weekly-calorie-review", openWeeklyReviewModal);
window.addEventListener("levelup:nutrition-updated", event => {
    if (event?.detail?.source === "calorie-authority-keep") closeWeeklyReviewModal();
});
document.addEventListener("click", event => {
    if (event.target.closest?.("#save-weight-btn, .remove-weight-entry, [data-page='energy'], [data-nav='energy'], [data-page='progress'], #weight-tab")) {
        scheduleRefresh();
        window.setTimeout(scheduleRefresh, 300);
    }
}, true);
window.addEventListener("levelup:nutrition-updated", scheduleRefresh);
window.addEventListener("levelup:maintenance-mode-updated", scheduleRefresh);
window.addEventListener("levelup:nutrition-mode-updated", scheduleRefresh);
window.addEventListener("levelup:maintenance-check-in-updated", scheduleRefresh);
window.addEventListener("levelup:nutrition-phase-updated", scheduleRefresh);
window.addEventListener("levelup:calorie-target-applied", event => {
    syncAppliedTargetAcrossSurfaces(event?.detail?.calories);
    scheduleRefresh();
});
window.addEventListener("levelup:food-log-updated", scheduleRefresh);
window.addEventListener("levelup:weight-updated", scheduleRefresh);
window.addEventListener("levelup:progress-tab-selected", scheduleRefresh);
window.addEventListener("pageshow", scheduleRefresh);
window.addEventListener("focus", scheduleRefresh);
document.addEventListener("visibilitychange", () => {
    if (!document.hidden) scheduleRefresh();
});

scheduleRefresh();
