import { getActiveGoalTimeline } from "../core/goal-timeline.js?v=actual-projection-1";
import { getNutritionProfile } from "./nutrition-storage.js?v=active-target-3";

import {
    getSelectedTarget
}
from "./active-calorie-target.js?v=active-target-3";

const GOAL_WEIGHT_STORAGE_KEY =
    "level_up_goal_weight";


export function renderGoalProjection() {
    return `
        <section
            class="section-card nutrition-planner-view nutrition-projection-view"
            data-planner-view="projection"
            hidden
        >
            <button class="nutrition-planner-back" type="button" data-nutrition-back>
                ← Calorie Planner
            </button>

            <span class="eyebrow">GOAL PROJECTION</span>
            <h2>Goal Weight & Timeline</h2>

            <p class="section-description">
                Your projection uses your current smoothed weight trend and updates with new weigh-ins.
            </p>

            <div class="weight-entry-card">
                <label for="nutrition-goal-weight">
                    Goal Weight (lb)
                </label>

                <input
                    id="nutrition-goal-weight"
                    type="number"
                    min="1"
                    step="0.1"
                    placeholder="Enter goal weight"
                >

                <button
                    id="save-goal-weight-btn"
                    class="primary-btn"
                    type="button"
                >
                    Save Goal Weight & Project
                </button>
            </div>

            <div class="weight-summary nutrition-energy-summary">
                <div class="metric-card"><div><h3>Current Trend Weight</h3><p id="projection-current-weight">--</p></div></div>
                <div class="metric-card"><div><h3>Goal Weight</h3><p id="projection-goal-weight">--</p></div></div>
                <div class="metric-card"><div><h3>Target Source</h3><p id="projection-target-source">--</p></div></div>
                <div class="metric-card"><div><h3>Target Calories</h3><p id="projection-active-calories">--</p></div></div>
                <div class="metric-card"><div><h3>Maintenance Calories</h3><p id="projection-maintenance-calories">--</p></div></div>
                <div class="metric-card"><div><h3>Actual Trend Rate</h3><p id="projection-weekly-rate">--</p></div></div>
                <div class="metric-card"><div><h3>Estimated Timeline</h3><p id="projection-weeks">--</p></div></div>
                <div class="metric-card"><div><h3>Projected Date</h3><p id="projection-date">--</p></div></div>
                <div class="metric-card"><div><h3>Weight Source</h3><p id="projection-weight-source">--</p></div></div>
            </div>

            <div class="nutrition-projection-placeholder" aria-hidden="true">
                <span>Projected trend chart</span>
                <small>Chart visualization can be added here in a later stage.</small>
            </div>

            <p id="goal-projection-message" class="nutrition-message" aria-live="polite"></p>

            <small>
                This is a rough adult-use projection, not a promise or deadline.
                Real body weight changes are not perfectly linear.
            </small>
        </section>
    `;
}

export function initializeGoalProjection() {
    const storedGoalWeight = getStoredGoalWeight();

    if (storedGoalWeight !== null) {
        const input = document.getElementById("nutrition-goal-weight");
        if (input) input.value = storedGoalWeight;
        updateProjection(storedGoalWeight);
    }
    else {
        updateStartingWeightDisplay();
        refreshTargetOnly();
    }

    document
        .getElementById("save-goal-weight-btn")
        ?.addEventListener("click", saveGoalWeightFromForm);

    const refresh = () => {
        const goalWeight = getStoredGoalWeight();
        if (goalWeight !== null) updateProjection(goalWeight);
        else { updateStartingWeightDisplay(); refreshTargetOnly(); clearTimelineOnly(); }
    };
    ["levelup:nutrition-updated", "levelup:weight-updated", "levelup:nutrition-phase-updated", "levelup:current-goal-updated"].forEach(name => window.addEventListener(name, refresh));
}

function saveGoalWeightFromForm() {
    const input = document.getElementById("nutrition-goal-weight");
    const goalWeight = Number(input?.value);
    const message = document.getElementById("goal-projection-message");

    if (!Number.isFinite(goalWeight) || goalWeight <= 0) {
        setMessage(message, "Enter a valid goal weight first.");
        return;
    }

    const profile = getNutritionProfile();

    if (!profile) {
        setMessage(message, "Save your Body Profile first.");
        return;
    }

    if (!Number.isFinite(Number(profile.age)) || Number(profile.age) < 18) {
        setMessage(message, "Goal-weight projections in this tool are for adults only.");
        return;
    }

    localStorage.setItem(GOAL_WEIGHT_STORAGE_KEY, String(goalWeight));
    // Keep the legacy editor in sync with the active phase and current goal.
    try {
        const key = "level_up_nutrition_phases";
        const phases = JSON.parse(localStorage.getItem(key) || "[]");
        const index = Array.isArray(phases) ? phases.findLastIndex(phase => phase?.startDate && !phase?.endDate) : -1;
        if (index >= 0) {
            phases[index] = { ...phases[index], goalWeight, targetWeight: goalWeight };
            localStorage.setItem(key, JSON.stringify(phases));
        }
        const currentKey = "level_up_current_goal";
        const current = JSON.parse(localStorage.getItem(currentKey) || "null");
        if (current && !current.endDate && current.status !== "archived") localStorage.setItem(currentKey, JSON.stringify({ ...current, targetWeight: goalWeight }));
    } catch { /* Legacy goal remains saved if older storage is malformed. */ }
    updateProjection(goalWeight);

    window.dispatchEvent(new CustomEvent("levelup:nutrition-updated"));
}

function getActiveProjectionTarget() {
    const selectedTarget = getSelectedTarget();

    if (!selectedTarget) {
        return null;
    }

    // Calorie context uses the selected calculator result directly.
    // Do not read nutritionPlan.currentCalories here because that value may contain
    // an older Adaptive Coach/current-plan adjustment and can differ from the
    // Auto/Manual target currently selected in Goals & Calories.
    const calories = Number(selectedTarget.calories);
    const maintenance = Number(selectedTarget.maintenance);
    const weeklyRate = Number(selectedTarget.weeklyRate);

    if (
        !Number.isFinite(calories) || calories <= 0 ||
        !Number.isFinite(maintenance) || maintenance <= 0 ||
        !Number.isFinite(weeklyRate)
    ) {
        return null;
    }

    return {
        ...selectedTarget,
        calories,
        maintenance,
        weeklyRate
    };
}

function refreshTargetOnly(model = getActiveGoalTimeline()) {
    const target = getActiveProjectionTarget();
    setProjectionValue("projection-target-source", target ? (target.source === "manual" ? "Manual Target" : "Auto Target") : "--");
    setProjectionValue("projection-active-calories", target ? `${Math.round(target.calories)} kcal/day` : "--");
    setProjectionValue("projection-maintenance-calories", target ? `${Math.round(target.maintenance)} kcal/day` : "--");
    setProjectionValue("projection-weekly-rate", model.actualRateStatus === "insufficient" ? "Calibrating" : formatWeeklyRate(model.actualRateLbPerWeek));
}

function updateProjection(goalWeight) {
    const profile = getNutritionProfile();
    const message = document.getElementById("goal-projection-message");
    if (!profile || !Number.isFinite(Number(profile.age)) || Number(profile.age) < 18) {
        clearProjection();
        setMessage(message, !profile ? "Save your Body Profile first." : "Goal-weight projections in this tool are for adults only.");
        return;
    }

    const model = getActiveGoalTimeline();
    updateStartingWeightDisplay(model);
    setGoalWeightDisplay(model.goalWeight ?? goalWeight);
    refreshTargetOnly(model);
    clearTimelineOnly();
    if (model.status === "reached") {
        setProjectionValue("projection-weeks", "Goal reached");
        setProjectionValue("projection-date", "Goal reached");
        setMessage(message, "Your trend weight has reached your goal.");
    } else if (model.status === "scheduled") {
        setProjectionValue("projection-weeks", `~${model.weeks} weeks`);
        setProjectionValue("projection-date", new Date(model.estimatedDate + "T12:00:00").toLocaleDateString(undefined, {year:"numeric", month:"short", day:"numeric"}));
        setMessage(message, model.actualRateStatus === "preliminary" ? "Preliminary trend-based projection; updates as weigh-ins build." : "Projection uses your current smoothed weight-change rate.");
    } else {
        setMessage(message, model.status === "wrong_direction" ? "Your current trend is moving away from the goal." : model.status === "maintenance" ? "Your current trend is flat; no date is available." : "More weight data is needed to estimate a date.");
    }
}

function getStoredGoalWeight() {
    const model = getActiveGoalTimeline();
    const value = Number(model.goalWeight ?? localStorage.getItem(GOAL_WEIGHT_STORAGE_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
}

function updateStartingWeightDisplay(model = getActiveGoalTimeline()) {
    setProjectionValue("projection-current-weight", Number.isFinite(model.currentWeight) ? `${model.currentWeight.toFixed(1)} lb` : "--");
    setProjectionValue("projection-weight-source", Number.isFinite(model.currentWeight) ? "Smoothed trend weight" : "--");
}

function setGoalWeightDisplay(goalWeight) {
    setProjectionValue("projection-goal-weight", `${Number(goalWeight).toFixed(1)} lb`);
}

function formatWeeklyRate(value) {
    if (value === null || value === undefined) return "Calibrating";
    const rate = Number(value);
    if (!Number.isFinite(rate)) return "--";
    if (Math.abs(rate) < 0.005) return "Maintain";
    return `${rate > 0 ? "+" : ""}${rate.toFixed(2)} lb/wk`;
}

function clearProjection() {
    setProjectionValue("projection-current-weight", "--");
    setProjectionValue("projection-goal-weight", "--");
    setProjectionValue("projection-target-source", "--");
    setProjectionValue("projection-active-calories", "--");
    setProjectionValue("projection-maintenance-calories", "--");
    setProjectionValue("projection-weekly-rate", "--");
    setProjectionValue("projection-weeks", "--");
    setProjectionValue("projection-date", "--");
    setProjectionValue("projection-weight-source", "--");
}

function clearTimelineOnly() {
    setProjectionValue("projection-weeks", "--");
    setProjectionValue("projection-date", "--");
}

function setProjectionValue(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

function setMessage(element, message) {
    if (element) element.textContent = message;
}
