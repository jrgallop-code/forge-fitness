import { initializeMuscleOverviewDestination } from "../progress/muscle-overview-v2.js?v=female-anatomy-2";
import { renderWorkoutBuilder } from "../workouts/workout-ui.js?v=proven-template-builder-1";
import { initializeWorkoutBuilder } from "../workouts/workouts.js?v=saved-plan-edit-2";
import { initializeOneOffWorkout } from "../workouts/one-off-workout.js?v=cardio-rpe-1";
import { initializeWorkoutCatalogue } from "../workouts/workout-catalogue.js?v=proven-template-builder-1";
import { initializeSmartBuild, openSmartBuild } from "../workouts/smart-build.js?v=smart-build-direct-open-1";
import { initializeSmartBuildSupersetGuard } from "../workouts/smart-build-superset-guard.js?v=superset-clean-1";
import { initializeRoutineImporter } from "../workouts/routine-importer.js?v=launcher-grid-hotfix-1";
import { renderDashboard } from "../dashboard/dashboard-ui.js?v=dashboard-workout-flow-1";
import { initializeDashboardNutritionTargets } from "../dashboard/nutrition-target-card.js?v=dashboard-food-log-route-20261122";
import { renderWorkoutPerformanceDashboard, initializeWorkoutPerformance } from "../dashboard/workout-performance.js?v=exercise-history-performance-1";
import { renderDashboardSchedule, initializeWorkoutSchedule } from "../workouts/workout-schedule.js?v=onboarding-training-days-1";
import { initializeWorkoutLandingLive } from "../workouts/workout-landing-live.js?v=saved-plan-edit-2";
import { initializeWorkoutLandingLivePolish } from "../workouts/workout-landing-live-polish.js?v=workout-landing-live-polish-2";
import { renderProgress, renderStepsProgressDestination, renderPhotosProgressDestination } from "../progress/progress-ui.js?v=steps-tab-cardio-1";
import { initializeStepsProgress } from "../progress/steps-progress-carousel.js?v=steps-progress-standalone-2";
import { initializeMonthlyReports, initializeMonthlyReportDashboardPrompt } from "../progress/monthly-report.js?v=monthly-lifecycle-1";
import { initializeWeightTracker, selectProgressTab } from "../progress/weight-tracker.js?v=steps-tab-cardio-1";
import { initializePhotoJournal } from "../progress/photo-journal.js?v=progress-photo-share-1";
import { initializeCardioAnalytics } from "../progress/cardio-analytics.js?v=theme-accent-calendar-1";
import { initializeWeightProgressCompact } from "../progress/weight-progress-compact.js?v=negative-zero-fixed-20261123";
import { initializeTrainingProgress } from "../progress/training-progress.js?v=analytics-bar-polish-1";
import { initializeExerciseProgressV2 } from "../progress/exercise-progress-v2.js?v=weight-reps-progress-1";
import { initializeOverallStrengthIndex } from "../progress/overall-strength-index.js?v=analytics-summary-polish-1";
import { initializeWeeklyMuscleVolume } from "../progress/weekly-muscle-volume.js?v=repair-generic-exercise-1";
import { initializeMuscleRecoveryMap } from "../progress/muscle-recovery-map.js?v=recovery-traced-1";
import { initializeWeightCarbsChart } from "../progress/weight-carbs-chart.js?v=steps-progress-y-axis-1";
import { initializeCalorieStats } from "../nutrition/calorie-stats.js?v=progress-insight-rate-1";
import { renderSleepTracker, initializeSleepTracker } from "../progress/sleep-tracker.js?v=backup-lifecycle-2";
import { renderMeasurementsTracker, initializeMeasurementsTracker } from "../progress/measurements-tracker.js?v=backup-lifecycle-2";
import { renderNutrition, renderWater, initializeNutrition, showNutritionView } from "../nutrition/nutrition-ui.js?v=water-only-1";
import { renderEnergyProfile, initializeEnergyProfile } from "../nutrition/energy-profile.js?v=food-log-macro-bars-1";
import { renderCaloriesHub, initializeFoodLog } from "../nutrition/food-log.js?v=recipe-real-photo-5-20261124";
import { initializeProteinTargetExplanation } from "../nutrition/protein-target-ui.js?v=protein-target-1";
import { initializeNutritionPlanUI } from "../nutrition/nutrition-plan-ui-v4.js?v=current-goal-1-weekly-informational-checkin-1";
import { initializeUnifiedGoalsCalories } from "../nutrition/unified-goals-calories.js?v=calorie-target-rounding-1";
import { renderMore, initializeMore } from "../more/more-ui-v2.js?v=help-navigation-2";
import { renderWorkoutHistory, initializeWorkoutHistory } from "../workouts/workout-history.js?v=resume-workout-1";
import { initializeWorkoutPrBadges } from "../workouts/workout-pr-badges.js?v=workout-pr-badges-2";
import { initializeBackupManager } from "./backup-manager.js?v=backup-complete-7";
import { initializeGoogleDriveSync } from "./google-drive-sync-v2.js?v=visible-drive-backup-3";
import { getCurrentGoal } from "./current-goal.js?v=current-goal-1";
import { showSatisfactionSurveyIfEligible } from "../feedback/satisfaction-survey.js?v=satisfaction-survey-1";
import { showWhatsNewIfEligible } from "../dashboard/whats-new.js?v=theme-sync-20261120";
import { isNutritionEnabled } from "./app-feature-preferences.js?v=nutrition-feature-choice-1";

getCurrentGoal();

let navigationEpoch = 0;

function beginRouteChange(content) {
    ++navigationEpoch;
    const root = document.scrollingElement || document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;

    document.documentElement.classList.add("levelup-route-changing");
    content.setAttribute("aria-busy", "true");
    root.style.scrollBehavior = "auto";
    root.scrollTop = 0;
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });

    return (destination = null) => {
        root.scrollTop = 0;
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
        window.scrollTo({ top: 0, left: 0, behavior: "auto" });
        destination?.scrollIntoView({ block: "start", behavior: "auto" });
        content.removeAttribute("aria-busy");
        document.documentElement.classList.remove("levelup-route-changing");

        // Do not reset scroll on the next frame: a touch/scroll may already
        // be underway, and another forced layout can flash the WKWebView.
        root.style.scrollBehavior = previousScrollBehavior;
    };
}

if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
}

export function navigate(page, { tab = null } = {}) {
    const content = document.getElementById("content");
    if (!content) return;
    if (["nutrition", "energy"].includes(page) && !isNutritionEnabled()) page = "home";
    const muscleMode = page === "progress" ? window.__levelUpProgressMuscleMode : null;
    delete window.__levelUpProgressMuscleMode;
    let routeDestination = null;
    const navigationStartedAt = performance.now();
    const finishRouteChange = beginRouteChange(content);
    try {
        switch (page) {
            case "home":
                content.innerHTML = renderDashboardWithPerformance();
                safeInitialize("Dashboard nutrition targets", initializeDashboardNutritionTargets);
                safeInitialize("Workout performance", initializeWorkoutPerformance);
                safeInitialize("Workout schedule", () => initializeWorkoutSchedule(content));
                safeInitialize("Monthly report prompt", () => initializeMonthlyReportDashboardPrompt(content));
                safeInitialize("Backup manager", initializeBackupManager);
                safeInitialize("Google Drive sync", initializeGoogleDriveSync);
                if (!safeInitialize("What's New", showWhatsNewIfEligible)) {
                    safeInitialize("Satisfaction survey", () => showSatisfactionSurveyIfEligible(content));
                }
                break;
            case "workout":
                content.innerHTML = renderWorkoutBuilder();
                decorateWorkoutTitle(content);
                safeInitialize("Workout builder", initializeWorkoutBuilder);
                safeInitialize("Smart Build", () => initializeSmartBuild(content));
                safeInitialize("Routine importer", () => initializeRoutineImporter(content));
                safeInitialize("Smart Build superset guard", () => initializeSmartBuildSupersetGuard(content));
                safeInitialize("One-off workout", initializeOneOffWorkout);
                bindManualBuildLauncher(content);
                safeInitialize("Workout schedule", () => initializeWorkoutSchedule(content));
                safeInitialize("Workout catalogue", initializeWorkoutCatalogue);
                safeInitialize("Workout landing", () => initializeWorkoutLandingLive(content));
                safeInitialize("Workout landing polish", () => initializeWorkoutLandingLivePolish(content));
                break;
            case "program-builder": {
                content.innerHTML = `<section class="section-card smart-build-dedicated-page"><div data-workout-home></div></section>`;
                const programBuilder = content.querySelector(".smart-build-dedicated-page");
                safeInitialize("Program Builder", () => initializeSmartBuild(programBuilder));
                safeInitialize("Program Builder superset guard", () => initializeSmartBuildSupersetGuard(programBuilder));
                const opened = safeInitialize("Open Program Builder", () => openSmartBuild(programBuilder));
                if (!opened) {
                    content.innerHTML = `<section class="section-card"><h2>Program Builder</h2><p class="section-description">The builder could not open. Return to Workout and try again.</p></section>`;
                }
                break;
            }
            case "progress-steps": {
                // Dedicated destination, not the generic Progress overview.
                content.innerHTML = renderStepsProgressDestination();
                safeInitialize("Apple Health Steps", () => initializeStepsProgress(content));
                const strip = content.querySelector(".progress-tabs");
                const stepsButton = content.querySelector("#steps-progress-tab");
                if (strip && stepsButton) {
                    // Reveal the Steps tab inside the horizontal tab strip.
                    strip.scrollLeft = Math.max(0, stepsButton.offsetLeft - (strip.clientWidth - stepsButton.offsetWidth) / 2);
                }
                // Allow the user to switch to any normal Progress tab from here.
                content.querySelectorAll("[data-progress-destination-tab]").forEach(button => {
                    button.addEventListener("click", () => {
                        const selected = button.dataset.progressDestinationTab;
                        if (selected === "steps") return;
                        navigate("progress", { tab: selected });
                    });
                });
                routeDestination = content.querySelector("#steps-progress");
                break;
            }
            case "progress-photos": {
                // Dedicated Progress → Photos destination. Render Photos as the
                // selected tab from the first paint, not a generic overview
                // followed by a delayed tab click that can be reset.
                content.innerHTML = renderPhotosProgressDestination();
                safeInitialize("Progress photos", initializePhotoJournal);
                const strip = content.querySelector(".progress-tabs");
                const selectedTab = content.querySelector("#photo-log-tab");
                if (strip && selectedTab) {
                    strip.scrollLeft = Math.max(0, selectedTab.offsetLeft - (strip.clientWidth - selectedTab.offsetWidth) / 2);
                }
                content.querySelectorAll("[data-progress-destination-tab]").forEach(button => {
                    button.addEventListener("click", () => {
                        const selected = button.dataset.progressDestinationTab;
                        if (selected === "photo") return;
                        navigate("progress", { tab: selected });
                    });
                });
                routeDestination = content.querySelector("#photo-log-progress");
                break;
            }
            case "progress": {
                const initialTab = muscleMode ? "lifting" : (tab || "lifting");
                content.innerHTML = renderProgress({ initialTab });
                const routeRoot = content.firstElementChild;
                const strip = routeRoot.querySelector(".progress-tabs");
                const initialized = new Set();
                const once = (label, init) => {
                    if (!routeRoot.isConnected || initialized.has(label)) return;
                    initialized.add(label);
                    safeInitialize(label, init);
                };
                const loadTrainingView = (view) => {
                    if (strip.dataset.currentTab !== "lifting") return;
                    if (view === "overview") {
                        once("Overall strength index", initializeOverallStrengthIndex);
                        once("Workout PR badges", initializeWorkoutPrBadges);
                        once("Monthly reports", () => initializeMonthlyReports(content));
                    } else if (view === "exercises") {
                        once("Exercise session volume", initializeExerciseProgressV2);
                    } else if (view === "training" || view === "recovery") {
                        once("Muscle recovery map", initializeMuscleRecoveryMap);
                        once("Weekly muscle volume", initializeWeeklyMuscleVolume);
                    }
                };
                const loadVisible = (name) => {
                    if (!routeRoot.isConnected) return;
                    if (name === "weight") {
                        once("Compact weight progress", initializeWeightProgressCompact);
                        if (isNutritionEnabled()) once("Weight and carbs chart", () => initializeWeightCarbsChart(content));
                    } else if (name === "lifting") {
                        once("Training progress", initializeTrainingProgress);
                        loadTrainingView(routeRoot.querySelector(".training-progress-tab.active")?.dataset.view || "overview");
                    } else if (name === "nutrition") {
                        if (isNutritionEnabled()) once("Nutrition stats", () => initializeCalorieStats(content));
                    } else if (name === "cardio") {
                        once("Cardio analytics", () => initializeCardioAnalytics(content));
                    } else if (name === "photo") {
                        once("Progress photos", initializePhotoJournal);
                    }
                };
                safeInitialize("Weight tracker", initializeWeightTracker);
                routeRoot.addEventListener("levelup:progress-tab-selected", event => loadVisible(event.detail.name));
                routeRoot.addEventListener("click", event => {
                    const button = event.target.closest?.(".training-progress-tab");
                    if (button) loadTrainingView(button.dataset.view);
                });
                selectProgressTab(initialTab, { center: false });
                loadVisible(initialTab);
                if (tab === "steps") routeDestination = strip;
                if (muscleMode) {
                    loadTrainingView("training");
                    routeDestination = initializeMuscleOverviewDestination(muscleMode);
                }
                break;
            }
            case "sleep":
                content.innerHTML = `<section class="section-card"><div class="training-progress-header"><div><span class="eyebrow">RECOVERY</span><h2>Sleep</h2><p>View your sleep automatically from Apple Health. No manual entry.</p></div></div>${renderSleepTracker()}</section>`; safeInitialize("Sleep tracker", initializeSleepTracker); break;
            case "measurements":
                content.innerHTML = renderMeasurementsTracker(); safeInitialize("Measurements tracker", initializeMeasurementsTracker); break;
            case "nutrition":
            case "energy":
                // Both Nutrition entry points must land on Food Log; Meal Plan
                // is a user-selected tab and must not open automatically.
                content.innerHTML = renderCaloriesHub(renderEnergyProfile()); safeInitialize("Food log", initializeFoodLog); safeInitialize("Energy profile", initializeEnergyProfile); safeInitialize("Protein target explanation", initializeProteinTargetExplanation); safeInitialize("Nutrition plan UI", initializeNutritionPlanUI); safeInitialize("Unified goals and calories", initializeUnifiedGoalsCalories); break;
            case "water":
                content.innerHTML = renderWater(); safeInitialize("Water log", initializeNutrition); break;
            case "more": content.innerHTML = renderMore(); safeInitialize("More", initializeMore); break;
            case "history": content.innerHTML = renderWorkoutHistory(); safeInitialize("Workout history", initializeWorkoutHistory); safeInitialize("Workout PR badges", initializeWorkoutPrBadges); break;
            default:
                content.innerHTML = renderDashboardWithPerformance(); safeInitialize("Dashboard nutrition targets", initializeDashboardNutritionTargets); safeInitialize("Workout performance", initializeWorkoutPerformance);
                safeInitialize("Workout schedule", () => initializeWorkoutSchedule(content));
                safeInitialize("Monthly report prompt", () => initializeMonthlyReportDashboardPrompt(content));
                if (!safeInitialize("What's New", showWhatsNewIfEligible)) {
                    safeInitialize("Satisfaction survey", () => showSatisfactionSurveyIfEligible(content));
                }
        }
    } catch (error) {
        console.error(`Route ${page} failed while rendering:`, error);
        content.innerHTML = `<section class="section-card"><h2>Page could not load</h2><p class="section-description">The page hit an initialization error. Navigation is still available below.</p></section>`;
    }
    finally {
        finishRouteChange(routeDestination);
        const duration = Math.round(performance.now() - navigationStartedAt);
        const timings = window.__levelUpNavigationTimings ||= [];
        timings.push({ page, duration, at: Date.now() });
        if (timings.length > 60) timings.shift();
        if (duration > 100) console.warn("[Level Up performance] slow navigation", page, duration + "ms");
    }
}

function renderDashboardWithPerformance() {
    const dashboard = renderDashboard();
    const statsPoint = '<section class="dashboard">';
    const detailPoint = '<section class="dashboard-detail-grid">';
    const withSchedule = dashboard.includes(statsPoint)
        ? dashboard.replace(statsPoint, renderDashboardSchedule() + statsPoint)
        : renderDashboardSchedule() + dashboard;
    return withSchedule.includes(detailPoint)
        ? withSchedule.replace(detailPoint, renderWorkoutPerformanceDashboard() + detailPoint)
        : withSchedule + renderWorkoutPerformanceDashboard();
}

function decorateWorkoutTitle(content) {
    const heading = content.querySelector(".workout-page-title h2"); if (!heading) return;
    heading.classList.add("icon-title-heading");
    heading.innerHTML = `<svg class="title-bicep-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 3.1c.8-.5 1.8-.2 2.3.5l.8 1.2 1.1-.8c.7-.5 1.7-.3 2.2.4.4.6.3 1.5-.2 2l-2.1 1.8v3.2l1.1-1c1.2-1.1 2.8-1.7 4.4-1.7 2.9 0 5.3 2.1 5.7 4.9.5 3.6-2.3 6.9-6 6.9H8.1c-3.1 0-5.6-2.5-5.6-5.6 0-1.7.8-3.4 2.1-4.4l2.3-1.8V5.1c0-.8.1-1.5.3-2Z"/><path d="M7.1 2.8 9 2.1l1.2 2-2.1.9-1-2.2Zm3.3 2 1.8-1.3 1.2 1.7-2 1.5-1-1.9Z"/></svg><span>Workout</span>`;
}

function bindManualBuildLauncher(content) {
    const createButton = content.querySelector("#new-plan-btn");
    const oneOffButton = content.querySelector("#one-off-workout-btn");
    if (createButton) createButton.hidden = true;
    if (oneOffButton) oneOffButton.hidden = true;

    const original = content.querySelector("[data-manual-build]");
    if (!original) return;

    const manualButton = original.cloneNode(true);
    original.replaceWith(manualButton);

    manualButton.addEventListener("click", event => {
        event.stopPropagation();
        openManualBuildMenu(content);
    });
}

function openManualBuildMenu(content) {
    content.querySelector("[data-manual-build-menu]")?.remove();

    const home = content.querySelector("[data-workout-home]");
    const menu = document.createElement("section");
    menu.className = "smart-build-wizard";
    menu.dataset.manualBuildMenu = "";
    menu.innerHTML = `
        <div class="smart-build-topbar">
            <div>
                <span class="eyebrow">MANUAL BUILD</span>
                <h3>What would you like to do?</h3>
            </div>
            <button class="secondary-btn smart-build-close" type="button" data-manual-close>Close</button>
        </div>
        <div class="smart-question-card manual-build-menu-card">
            <p>Build a reusable workout plan, or log a workout that you only want saved to history.</p>
            <div class="smart-question-body">
                <button class="smart-option" type="button" data-manual-create-plan>
                    <strong>Create Your Own Plan</strong>
                    <small>Manually choose training days, exercises, sets and target reps. The plan will be saved to My Workouts.</small>
                </button>
                <button class="smart-option" type="button" data-manual-one-off>
                    <strong>Log One-Off Workout</strong>
                    <small>Choose exercises for today and log the session without saving a reusable workout plan.</small>
                </button>
            </div>
        </div>
    `;

    home?.insertAdjacentElement("afterend", menu);
    if (home) home.hidden = true;

    const restoreHome = () => {
        menu.remove();
        if (home) {
            home.hidden = false;
            home.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    };

    menu.querySelector("[data-manual-close]")?.addEventListener("click", restoreHome);
    menu.querySelector("[data-manual-create-plan]")?.addEventListener("click", () => {
        menu.remove();
        content.querySelector("#new-plan-btn")?.click();
    });
    menu.querySelector("[data-manual-one-off]")?.addEventListener("click", () => {
        menu.remove();
        content.querySelector("#one-off-workout-btn")?.click();
    });

    menu.scrollIntoView({ behavior: "smooth", block: "start" });
}

function safeInitialize(name, initializer) {
    const start = performance.now();
    try { return initializer(); }
    catch (error) { console.error(`${name} failed to initialize:`, error); return undefined; }
    finally {
        const duration = Math.round(performance.now() - start);
        if (duration > 30) {
            const timings = window.__levelUpSlowInitializers ||= [];
            timings.push({ name, duration, at: Date.now() });
            if (timings.length > 60) timings.shift();
            console.warn("[Level Up performance] slow initializer", name, duration + "ms");
        }
    }
}
