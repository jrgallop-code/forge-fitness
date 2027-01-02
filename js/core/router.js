import { initializeAnnualReviewCard, openAnnualReview } from "../progress/annual-review.js?v=2026-5";
import { isSimulatedLocked, renderLockedFeature, openProPreview } from "./membership-simulator.js";
import { measureProgress } from "../progress/progress-diagnostics.js";
import { initializeMuscleOverviewDestination } from "../progress/muscle-overview-v2.js?v=strength-legend-1";
import { renderWorkoutBuilder } from "../workouts/workout-ui.js?v=proven-template-builder-1";
import { initializeWorkoutBuilder } from "../workouts/workouts.js?v=saved-plan-edit-2";
import { initializeOneOffWorkout } from "../workouts/one-off-workout.js?v=cardio-rpe-1";
import { initializeWorkoutCatalogue } from "../workouts/workout-catalogue.js?v=proven-template-builder-1";
import { initializeSmartBuild, openSmartBuild } from "../workouts/smart-build.js?v=adaptive-onboarding-1";
import { initializeSmartBuildSupersetGuard } from "../workouts/smart-build-superset-guard.js?v=superset-clean-1";
import { initializeRoutineImporter } from "../workouts/routine-importer.js?v=chatgpt-sync-2";
import { renderFirstWeekChecklist } from "../dashboard/first-week-checklist.js";
import { renderDashboard } from "../dashboard/dashboard-ui.js?v=dashboard-workout-flow-1";
import { initializeDashboardNutritionTargets } from "../dashboard/nutrition-target-card.js?v=dashboard-food-log-route-20261122";
import { renderWorkoutPerformanceDashboard, initializeWorkoutPerformance } from "../dashboard/workout-performance.js?v=exercise-history-performance-1";
import { renderDashboardSchedule, initializeWorkoutSchedule } from "../workouts/workout-schedule.js?v=onboarding-training-days-1-calendar-6";
import { initializeWorkoutLandingLive } from "../workouts/workout-landing-live.js?v=standalone-discovery-1-calendar-2";
import { initializeWorkoutLandingLivePolish } from "../workouts/workout-landing-live-polish.js?v=standalone-discovery-1-calendar-6";
import { renderProgress, renderStepsProgressDestination, renderPhotosProgressDestination } from "../progress/progress-ui.js?v=progress-streamlined-1";
import { initializeStepsProgress } from "../progress/steps-progress-carousel.js?v=steps-progress-standalone-2";
import { initializeMonthlyReports, initializeMonthlyReportDashboardPrompt } from "../progress/monthly-report.js?v=monthly-report-anatomy-7";
import { initializeWeightTracker, selectProgressTab } from "../progress/weight-tracker.js?v=steps-tab-cardio-1";
import { initializePhotoJournal } from "../progress/photo-journal.js?v=progress-photo-share-1";
import { initializeCardioAnalytics } from "../progress/cardio-analytics.js?v=theme-accent-calendar-1";
import { initializeWeightProgressCompact } from "../progress/weight-progress-compact.js?v=negative-zero-fixed-20261123";
import { initializeTrainingProgress } from "../progress/training-progress.js?v=analytics-bar-polish-1";
import { initializeExerciseProgressV2 } from "../progress/exercise-progress-v2.js?v=progress-streamlined-1";
import { initializeOverallStrengthIndex } from "../progress/overall-strength-index.js?v=analytics-summary-polish-1";
import { initializeWeeklyMuscleVolume } from "../progress/weekly-muscle-volume.js?v=repair-generic-exercise-1";
import { initializeMuscleRecoveryMap } from "../progress/muscle-recovery-map.js?v=recovery-traced-1";
import { disposeWeightCarbsChartV3 } from "../progress/weight-chart-carousel-v3.js?v=steps-progress-axis-1";
import { enhanceWeightChart } from "../progress/weight-trend-chart.js?v=weight-timeline-1";
import { initializeWeightCarbsChart } from "../progress/weight-carbs-chart.js?v=steps-progress-y-axis-1";
import { initializeCalorieStats } from "../nutrition/calorie-stats.js?v=progress-insight-rate-1";
import { renderSleepTracker, initializeSleepTracker } from "../progress/sleep-tracker.js?v=backup-lifecycle-2";
import { renderMeasurementsTracker, initializeMeasurementsTracker } from "../progress/measurements-tracker.js?v=backup-lifecycle-2";
import { renderNutrition, renderWater, initializeNutrition, showNutritionView } from "../nutrition/nutrition-ui.js?v=water-only-1";
import { renderEnergyProfile, initializeEnergyProfile } from "../nutrition/energy-profile.js?v=food-log-macro-bars-1";
import { renderCaloriesHub, initializeFoodLog } from "../nutrition/food-log.js?v=recipe-real-photo-5-20261124-voice-save-20270101-1";
import { initializeProteinTargetExplanation } from "../nutrition/protein-target-ui.js?v=protein-target-1";
import { initializeNutritionPlanUI } from "../nutrition/nutrition-plan-ui-v4.js?v=current-goal-1-weekly-informational-checkin-1";
import { initializeUnifiedGoalsCalories } from "../nutrition/unified-goals-calories.js?v=calorie-target-rounding-1";
import { renderMore, initializeMore } from "../more/more-ui-v2.js?v=adaptive-onboarding-1-owner-simulator-2-reports-2";
import { renderWorkoutHistory, initializeWorkoutHistory } from "../workouts/workout-history.js?v=history-feed-1-calendar-1";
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
    const nativeElevate = document.documentElement.classList.contains("levelup-native-ios") && ["elevate-light", "elevate-dark"].includes(document.documentElement.dataset.theme);
    const appScroll = nativeElevate ? document.getElementById("app") : null;

    document.documentElement.classList.add("levelup-route-changing");
    content.setAttribute("aria-busy", "true");
    root.style.scrollBehavior = "auto";
    if (appScroll && appScroll.scrollTop !== 0) appScroll.scrollTop = 0;
    root.scrollTop = 0;
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });

    return (destination = null) => {
        root.scrollTop = 0;
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
        window.scrollTo({ top: 0, left: 0, behavior: "auto" });
        if (appScroll && appScroll.scrollTop !== 0) appScroll.scrollTop = 0;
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

let membershipRoute;
if(typeof document!=="undefined")document.addEventListener("levelup:membership-changed",()=>{
 const route=membershipRoute;
 if(!route||!["home","more","workout","workouts","progress","program-builder","nutrition","energy"].includes(route.page))return;
 if(document.querySelector("dialog[open],#workout-session-logger,#plan-builder:not([hidden]),[data-smart-build-wizard]:not([hidden]),[data-routine-import-wizard]:not([hidden]),input:focus,textarea:focus"))return;
 if(document.querySelector("#lu-normal-screen-pro,.sim-glass-wrap,[data-more-page=membership],.dashboard-welcome"))navigate(route.page,{tab:route.tab});
});
export function navigate(page, { tab = null, reportMonth = null, reportOrigin = "more" } = {}) {
    membershipRoute={page,tab};
    const content = document.getElementById("content");
    if (!content) return;
    document.getElementById("exercise-strength-chart-v2")?.__exerciseViewport?.dispose();
    disposeWeightCarbsChartV3();
    content.__workoutLandingAbort?.abort?.();
    content.__workoutLandingPolishAbort?.abort?.();
    content.__workoutLandingObserver?.disconnect?.();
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
                safeInitialize("Annual review", () => initializeAnnualReviewCard(content));
                const dashboardEpoch = navigationEpoch;
                setTimeout(() => {
                    if (dashboardEpoch !== navigationEpoch) return;
                    safeInitialize("Backup manager", initializeBackupManager);
                    safeInitialize("Google Drive sync", initializeGoogleDriveSync);
                }, 100);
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
                if (isSimulatedLocked()) { content.innerHTML = renderLockedFeature("Program Builder"); content.querySelector("[data-sim-preview]").onclick=()=>openProPreview("Program Builder"); break; }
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
                const initialized = new Set();
                const tasks = {
                    weight: [["Compact weight progress", initializeWeightProgressCompact], ["Weight trend first paint", enhanceWeightChart], ["Weight and carbs chart", () => { if (isNutritionEnabled()) initializeWeightCarbsChart(content); }], ["Weight trend final layout", enhanceWeightChart]],
                    lifting: [["Training progress", initializeTrainingProgress], ["Exercise session volume", initializeExerciseProgressV2], ["Overall strength index", initializeOverallStrengthIndex], ["Weekly muscle volume", initializeWeeklyMuscleVolume], ["Muscle recovery map", initializeMuscleRecoveryMap], ["Workout PR badges", initializeWorkoutPrBadges]],
                    nutrition: [["Nutrition stats", () => { if (isNutritionEnabled()) initializeCalorieStats(content); }]],
                    cardio: [["Cardio analytics", () => initializeCardioAnalytics(content)]],
                    photo: [["Progress photos", initializePhotoJournal]]
                };
                function loadVisible(name) {
                    if (!routeRoot.isConnected) return;
                    for (const [label, init] of tasks[name] || []) {
                        if (initialized.has(label)) continue;
                        initialized.add(label);
                        safeInitialize(label, init);
                    }
                }
                safeInitialize("Weight tracker", initializeWeightTracker);
                selectProgressTab(initialTab, { center: false });
                loadVisible(initialTab);
                routeRoot.addEventListener("levelup:progress-tab-selected", event => loadVisible(event.detail.name));
                if (tab === "steps") routeDestination = routeRoot.querySelector(".progress-tabs");
                // Weight deep links start at the top of the already-selected Weight page.
                // Do not scroll the newly rendered panel into view and shift the header.
                // Select the muscle view, but keep the route at the very top.
                if (muscleMode) initializeMuscleOverviewDestination(muscleMode);
                break;
            }
            case "monthly-reports": {
                const backPage = reportOrigin === "home" ? "home" : "more";
                const selectNav = selected => document.querySelectorAll(".nav-btn[data-page]")
                    .forEach(button => button.classList.toggle("active", button.dataset.page === selected));
                selectNav("more");
                initializeMonthlyReports(content, {
                    monthKey: reportMonth,
                    backLabel: backPage === "home" ? "Dashboard" : "More",
                    onAnnualReview: trigger => openAnnualReview(trigger),
                    onBack: () => { selectNav(backPage); navigate(backPage); }
                });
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
                safeInitialize("Annual review", () => initializeAnnualReviewCard(content));
                if (!safeInitialize("What's New", showWhatsNewIfEligible)) {
                    safeInitialize("Satisfaction survey", () => showSatisfactionSurveyIfEligible(content));
                }
        }
    } catch (error) {
        console.error(`Route ${page} failed while rendering:`, error);
        content.innerHTML = `<section class="section-card"><h2>Page could not load</h2><p class="section-description">The page hit an initialization error. Navigation is still available below.</p></section>`;
    }
    finally {
        try {
            safeInitialize("Normal screen Pro", () => mountNormalScreenPro(content,page));
        } finally {
            finishRouteChange(routeDestination);
        }
        const duration = Math.round(performance.now() - navigationStartedAt);
        const timings = window.__levelUpNavigationTimings ||= [];
        timings.push({ page, duration, at: Date.now() });
        if (timings.length > 60) timings.shift();
        if (duration > 100) console.warn("[Level Up performance] slow navigation", page, duration + "ms");
    }
}

function renderDashboardWithPerformance() {
    const dashboard = renderDashboard();
    const firstWeek = renderFirstWeekChecklist();
    const statsPoint = '<section class="dashboard">';
    const detailPoint = '<section class="dashboard-detail-grid">';
    const withSchedule = dashboard.includes(statsPoint)
        ? dashboard.replace(statsPoint, firstWeek + renderDashboardSchedule() + statsPoint)
        : firstWeek + renderDashboardSchedule() + dashboard;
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
    return measureProgress( "initialize: "+name, () => safeInitializeMeasured(name, initializer));
}

function safeInitializeMeasured(name, initializer) {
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

// Route-level CTA is independent of workout tabs, schedule and lock overlays.
function mountNormalScreenPro(content,page){
 document.getElementById("lu-normal-screen-pro")?.remove();
 if(!["home","workout","workouts","progress","nutrition","energy","more"].includes(page)||!isSimulatedLocked())return;
 if(!document.getElementById("lu-normal-screen-pro-style")){
  const style=document.createElement("style");style.id="lu-normal-screen-pro-style";style.textContent=`
#lu-normal-screen-pro{flex:none;min-height:36px;padding:0 10px;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;border:1px solid var(--accent);border-radius:999px;background:var(--card,var(--surface));color:var(--accent-text,var(--accent));font:inherit;font-size:12px;font-weight:800;box-shadow:none}
#lu-normal-screen-pro svg{width:15px;height:15px;flex:none}
.lu-pro-route-toolbar{display:flex;align-items:center;justify-content:flex-end;gap:8px;min-width:0;margin:0 0 8px}
.lu-pro-route-toolbar>.workout-live-library-switcher{flex:1 1 0;min-width:0!important;width:0;margin:0!important;align-self:stretch}
.lu-pro-route-head{position:relative;padding-right:90px!important}
.lu-pro-route-head>#lu-normal-screen-pro{position:absolute;right:0;top:0;z-index:9}
.lu-progress-pro-heading{display:flex!important;align-items:center;gap:8px;flex-wrap:nowrap}.lu-progress-pro-heading>#lu-normal-screen-pro{margin-left:auto;position:static;flex:none;min-height:34px;padding-inline:8px}
#lu-normal-screen-pro:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
`;document.head.append(style);
 }
 const button=document.createElement("button");button.id="lu-normal-screen-pro";button.type="button";button.setAttribute("aria-label","Try Level Up Pro");button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 6 4.5 5L12 4l4.5 7L21 6l-2 12H5Z"/><path d="M5 21h14"/></svg><span>Try Pro</span>';button.onclick=()=>openProPreview();
 const tabs=content.querySelector(".workout-live-library-switcher");
 if(tabs){const toolbar=document.createElement("div");toolbar.className="lu-pro-route-toolbar";tabs.before(toolbar);toolbar.append(tabs,button);return;}
 const progressTitle=page==="progress"?content.querySelector(":scope > .progress-page > h2"):null;
 if(progressTitle){progressTitle.classList.add("lu-progress-pro-heading");progressTitle.append(button);return;}
 const heading=content.querySelector(".dashboard-welcome,.more-compact-header,.food-log-header,.progress-page-header");
 if(heading){heading.classList.add("lu-pro-route-head");heading.append(button);return;}
 const toolbar=document.createElement("div");toolbar.className="lu-pro-route-toolbar";toolbar.append(button);content.prepend(toolbar);
}
