import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("active phases cannot apply calculated TDEE before the shared weekly review", () => {
    const source = readFileSync("js/nutrition/unified-goals-calories.js", "utf8");
    assert.match(source, /waitingForSharedReview = Boolean\(active && !metrics\?\.recommendationReady\)/);
    assert.match(source, /button\.hidden = Boolean\(active\)/);
    assert.match(source, /active && !metrics\?\.recommendationReady/);
    assert.match(source, /No separate calorie change will be created/);
});

test("the actionable review stays out of Weight Progress and opens from its other surfaces", () => {
    const goals = readFileSync("js/nutrition/unified-goals-calories.js", "utf8");
    const display = readFileSync("js/nutrition/calories-full-adjustment-display.js", "utf8");
    const stats = readFileSync("js/nutrition/calorie-stats.js", "utf8");
    assert.match(goals, /Included automatically in your Weekly Calorie Review/);
    assert.doesNotMatch(display, /review\.dataset\.weeklyCalorieReview/);
    assert.doesNotMatch(display, /id="weight-weekly-review-apply"/);
    assert.match(display, /#weight-calorie-suggestion-card h3/);
    assert.match(display, /Your active nutrition target\./);
    assert.match(display, /levelup:open-weekly-calorie-review/);
    assert.match(display, /#weekly-modal-review-apply/);
    assert.match(display, /applyFullAdjustment\(applyEvent, \{ phase, metrics, recommendation \}\)/);
    assert.match(display, /saved = saveNutritionPhase/);
    assert.match(display, /The target and maintenance estimate did not save together\. Please try again\./);
    assert.match(display, /apply\.textContent = "Updating…"/);
    assert.match(display, /isExplicitModalRecommendation/);
    assert.match(display, /!isExplicitModalRecommendation && \(getHandledCheck/);
    assert.match(display, /Weekly calorie target save failed/);
    assert.match(display, /role="dialog" aria-modal="true"/);
    assert.match(display, /Logged weekly average/);
    assert.match(display, /-day weight trend/);
    assert.match(display, /Goal weight trend/);
    assert.doesNotMatch(display, /Independently calculated maintenance/);
    assert.doesNotMatch(display, /Current Expenditure used for review/);
    assert.match(display, /Goal-pacing surplus/);
    assert.match(display, /Calories needed for goal pace/);
    assert.match(display, /Full goal-pacing estimate/);
    assert.match(display, /Recommended staged target now/);
    assert.match(display, /Recommended target now/);
    assert.match(display, /Level Up limits each weekly change and will reassess your progress next week/);
    assert.match(display, /weeklyAverageCalories: baseline\.useLoggedAverage/);
    assert.match(display, /update\.fullRequestedTarget/);
    assert.match(display, /The saved target changes by/);
    assert.match(display, /Level Up will reassess next week/);
    assert.match(stats, /Review one recommended daily target/);
    assert.match(stats, /levelup:open-weekly-calorie-review/);
    assert.match(stats, /Current Expenditure/);
    assert.match(stats, /Current Strategy/);
    assert.doesNotMatch(stats, /CURRENT STAGED TARGET/);
    assert.doesNotMatch(stats, /FULL GOAL-PACING ESTIMATE/);
    assert.doesNotMatch(stats, /data-maintenance-keep/);
});

test("the actionable coach review keeps TDEE independent while saving a staged target", () => {
    const source = readFileSync("js/nutrition/calories-full-adjustment-display.js", "utf8");
    assert.match(source, /buildCoordinatedWeeklyUpdate\(/);
    assert.match(source, /maximumChange: WEEKLY_ADJUSTMENT_CAP/);
    assert.match(source, /independentMaintenance = Number\(recommendation\.fullMaintenanceCalories/);
    assert.match(source, /maintenanceCalories: independentMaintenance/);
    assert.match(source, /targetCalories: recommendation\.targetCalories/);
    assert.doesNotMatch(source, /commitReviewedMaintenanceEstimate\(/);
    assert.match(source, /accepted-weekly-calorie-review/);
    assert.match(source, /restoreIndependentReviewMaintenance/);
    assert.match(source, /readMaintenanceCheckInState/);
    assert.match(source, /reviewState\?\.action === "coordinated-weekly-review"/);
    assert.match(source, /isStagedTarget/);
    assert.match(source, /goalPacingTarget/);
    assert.match(source, /markMaintenanceCheckInReviewed/);
    assert.match(source, /markCheckHandled\(phase, checkDay, recommendation\.usesLiveExpenditure\s*\? "live-expenditure-weekly-review"\s*:\s*"coordinated-weekly-review"\)/);
    assert.match(source, /startAdjustmentHold\(/);
    assert.match(source, /const endDate = previousDateKey\(localDateKey\(\)\)/);
    assert.match(source, /for \(let day = 1; day < 7; day \+= 1\)/);
    assert.doesNotMatch(source, /endDate === localDateKey\(\)/);
});

test("declining the shared review marks both recommendation systems handled", () => {
    const source = readFileSync("js/nutrition/calorie-authority-events.js", "utf8");
    assert.match(source, /lastHandledCheckDay: checkDay/);
    assert.match(source, /markMaintenanceCheckInReviewed/);
    assert.match(source, /kept-shared-weekly-review/);
});

test("live calorie logic excludes future weigh-ins and Goals & Plan shows the saved target", () => {
    const phase = readFileSync("js/nutrition/nutrition-phase.js", "utf8");
    const goals = readFileSync("js/nutrition/unified-goals-calories.js", "utf8");
    assert.match(phase, /Live coaching and calorie decisions always stop at today/);
    assert.match(phase, /return localDate\(\);/);
    assert.match(goals, /useSavedActiveTarget/);
    assert.match(goals, /active\.currentCalories \?\? active\.startCalories/);
});

test("Goals & Calories no longer exposes weekly review testing controls", () => {
    const goals = readFileSync("js/nutrition/unified-goals-calories.js", "utf8");
    assert.doesNotMatch(goals, /id="unified-preview-review"/);
    assert.doesNotMatch(goals, /id="unified-replay-review"/);
    assert.doesNotMatch(goals, />Preview Weekly Calorie Review</);
    assert.doesNotMatch(goals, />Undo last update and replay review</);
});

test("a ready review is shared by Nutrition and Progress and applied targets refresh immediately", () => {
    const alert = readFileSync("js/nutrition/maintenance-check-in.js", "utf8");
    const display = readFileSync("js/nutrition/calories-full-adjustment-display.js", "utf8");
    assert.match(alert, /maintenance-nav-badge/);
    assert.match(alert, /background: #35d3b4/);
    assert.match(alert, /renderProgressReviewAlert\(checkIn, mode\)/);
    assert.match(alert, /progress-weekly-review-alert/);
    assert.match(alert, /Review target/);
    assert.match(alert, /For the best estimate, weigh in today before reviewing/);
    assert.match(alert, /You can still continue without it/);
    assert.match(alert, /levelup:open-weekly-calorie-review/);
    assert.match(display, /syncAppliedTargetAcrossSurfaces\(recommendation\.targetCalories\)/);
    assert.match(display, /levelup:calorie-target-applied/);
    assert.match(display, /Adjustment applied · reassess in 7 days/);
});

test("scheduled calorie reviews are calendar-based and do not require a same-day weigh-in", () => {
    const phase = readFileSync("js/nutrition/nutrition-phase.js", "utf8");
    const trend = readFileSync("js/core/weight-trend.js", "utf8");
    const display = readFileSync("js/nutrition/calories-full-adjustment-display.js", "utf8");

    assert.match(trend, /Math\.floor\(\(phaseDay - FIRST_PHASE_CHECK_DAY\)/);
    assert.match(trend, /hasCheckDayWeighIn: dataPhaseDay >= checkDay/);
    assert.match(phase, /checkReachedByCalendar/);
    assert.doesNotMatch(phase, /return buildMetrics\("AWAITING WEIGH-IN"/);
    assert.match(display, /This is optional—you can still use the recommendation below/);
});

test("the Nutrition dot uses the exact actionable review state", () => {
    const alert = readFileSync("js/nutrition/maintenance-check-in.js", "utf8");
    const display = readFileSync("js/nutrition/calories-full-adjustment-display.js", "utf8");
    assert.match(display, /setWeeklyReviewReadyState\(reviewReady, reviewReason\)/);
    assert.match(display, /levelup:weekly-calorie-review-readiness/);
    assert.match(display, /setWeeklyReviewReadyState\(false\)/);
    assert.match(alert, /weeklyCalorieReviewReady === "true"/);
    assert.match(alert, /const showBadge = mode !== "track" && sharedReady;/);
    assert.match(alert, /if \(showBadge && !badge\)/);
    assert.match(alert, /levelup:weekly-calorie-review-readiness/);
});

test("the internal review preview state still drives the Nutrition notification surface", () => {
    const alert = readFileSync("js/nutrition/maintenance-check-in.js", "utf8");
    assert.match(alert, /previewReady = sessionStorage\.getItem\(WEEKLY_REVIEW_PREVIEW_KEY\) === "1"/);
    assert.match(alert, /checkIn\.ready \|\| sharedReady \|\| previewReady/);
});


import { calculateMaintenanceEstimate, calculateMaintenanceHistory, stabilizeMaintenanceEstimate } from "../js/nutrition/calculated-maintenance.js";
import { summarizeEnergyRange } from "../js/nutrition/energy-balance-state.js";

function key(offset) {
    const date = new Date("2026-08-08T12:00:00");
    date.setDate(date.getDate() + offset);
    return date.toISOString().slice(0, 10);
}

function foodHistory(days, calories) {
    return Object.fromEntries(Array.from({ length: days }, (_, index) => [key(index), [{ nutrition: { calories } }]]));
}

function weightHistory(days, startWeight, weeklyRate) {
    return Array.from({ length: days }, (_, index) => ({ date: key(index), weight: startWeight + weeklyRate * index / 7 }));
}

test("two missing days hold the same raw review and filtered evidence until logging resumes", () => {
    const foodLog = foodHistory(21, 2400);
    foodLog[key(0)][0].nutrition.calories = 1500; // rolling this out would otherwise change TDEE
    const weights = weightHistory(21, 180, 0);
    const completedDays = Object.fromEntries(Object.keys(foodLog).map(date => [date, true]));
    foodLog[key(23)] = [{ nutrition: { calories: 3000 } }];
    completedDays[key(23)] = true;
    weights.push({ date: key(23), weight: 180.1 });
    const history = calculateMaintenanceHistory({ foodLog, completedDays, weights, endDate: new Date(key(23) + "T12:00:00") });
    const [before, firstGap, secondGap, resumed] = history.slice(-4);
    assert.ok(Number.isFinite(before.liveMaintenanceCalories));
    assert.equal(firstGap.liveMaintenanceCalories, null);
    assert.equal(secondGap.liveMaintenanceCalories, null);
    assert.equal(firstGap.maintenanceCalories, before.maintenanceCalories);
    assert.equal(secondGap.maintenanceCalories, before.maintenanceCalories);
    assert.ok(Number.isFinite(resumed.liveMaintenanceCalories));
});

test("a newly closed food day counts once, not on each subsequent day", () => {
    const foodLog = foodHistory(21, 2400);
    const weights = weightHistory(21, 180, 0);
    const estimate = offset => calculateMaintenanceEstimate({ foodLog, weights, endDate: new Date(key(offset) + "T12:00:00") });
    assert.equal(estimate(21).freshEvidence, true);
    assert.equal(estimate(22).freshEvidence, false);
    assert.equal(estimate(23).freshEvidence, false);
});

test("one-sided evidence can update while the other stream remains recent", () => {
    const foodLog = foodHistory(21, 2400);
    const completedDays = Object.fromEntries(Object.keys(foodLog).map(date => [date, true]));
    const weights = weightHistory(21, 180, 0);
    foodLog[key(21)] = [{ nutrition: { calories: 2550 } }];
    completedDays[key(21)] = true;
    assert.equal(calculateMaintenanceEstimate({ foodLog, completedDays, weights, endDate: new Date(key(21) + "T12:00:00") }).freshEvidence, true);
    weights.push({ date: key(22), weight: 180.2 });
    assert.equal(calculateMaintenanceEstimate({ foodLog, completedDays, weights, endDate: new Date(key(22) + "T12:00:00") }).freshEvidence, true);
});

test("a due weekly review holds without fresh evidence and isolated post-gap data cannot trigger a review", () => {
    const prior = { reviewedAt: key(12), estimate: { maintenanceCalories: 2400 } };
    const result = stabilizeMaintenanceEstimate({
        liveEstimate: { freshEvidence: false, maintenanceCalories: 2700, status: "established", foodDays: 20, weighIns: 20, weightSpanDays: 20 },
        snapshot: prior, today: new Date(key(22) + "T12:00:00")
    });
    assert.equal(result.snapshot, prior);
    assert.equal(result.estimate.maintenanceCalories, 2400);
    assert.equal(result.estimate.liveMaintenanceCalories, null);
    assert.equal(result.estimate.weeklyDataReady, false);
    const foodLog = foodHistory(21, 2400);
    const weights = weightHistory(21, 180, 0);
    foodLog[key(35)] = [{ nutrition: { calories: 2500 } }];
    weights.push({ date: key(35), weight: 181 });
    assert.equal(calculateMaintenanceEstimate({ foodLog, completedDays: { [key(35)]: true }, weights, endDate: new Date(key(35) + "T12:00:00") }).freshEvidence, false);
});

test("held days preserve the smoothed center and flux, and resumption advances exactly once", () => {
    const history = [
        { date: "2026-09-01", liveMaintenanceCalories: 2400 },
        { date: "2026-09-02", liveMaintenanceCalories: 2600 },
        { date: "2026-09-03", maintenanceCalories: 2700, liveMaintenanceCalories: null },
        { date: "2026-09-04", maintenanceCalories: 2700, liveMaintenanceCalories: null },
        { date: "2026-09-05", liveMaintenanceCalories: 2600 }
    ];
    const args = { requestedStart: "2026-09-01", endDate: "2026-09-05", today: "2026-09-05" };
    const state = summarizeEnergyRange({ ...args, history });
    const withoutGaps = summarizeEnergyRange({ ...args, history: history.filter(point => point.liveMaintenanceCalories !== null) });
    const [first, before, gap1, gap2, resumed] = state.points;
    for (const gap of [gap1, gap2]) {
        assert.equal(gap.mode, "holding");
        assert.equal(gap.expenditureCalories, before.expenditureCalories);
        assert.equal(gap.fluxLow, before.fluxLow);
        assert.equal(gap.fluxHigh, before.fluxHigh);
    }
    assert.equal(resumed.mode, "updating");
    assert.equal(resumed.expenditureCalories, withoutGaps.points.at(-1).expenditureCalories);
    assert.ok(resumed.expenditureCalories > before.expenditureCalories);
});
