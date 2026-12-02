import { isSimulatedLocked } from "../core/membership-simulator.js";
import { getCalculatedMaintenanceEstimate, getCalculatedMaintenanceHistory } from "./calculated-maintenance.js?v=energy-summary-1";
import { calculateTdee } from "./tdee-calculator.js?v=nutrition-phase-1";
import { getNutritionProfile } from "./nutrition-storage.js?v=nutrition-phase-1";
import { readCompletedFoodDays, readFoodLog } from "./food-log-data.js?v=fatsecret-progress-calories-1";

export const ENERGY_BALANCE_WINDOW_DAYS = 7;

// Causal daily adaptive filter. Held observations never advance the filter.
export function createExpenditureFilter() {
    let center = null, slow = null, fast = null, priorRaw = null, direction = 0, run = 0;
    return (raw, updating = true) => {
        if (updating && Number.isFinite(raw) && raw > 0) {
            if (center === null) center = slow = fast = raw;
            else {
                const delta = raw - priorRaw;
                const sign = Math.abs(delta) >= 5 ? Math.sign(delta) : 0;
                run = sign && sign === direction ? run + 1 : sign ? 1 : 0;
                direction = sign;
                const alpha = Math.min(.4, Math.max(.1, .25 + .05 * Math.min(3, run) - (sign && Math.sign(raw-center) !== sign ? .15 : 0)));
                center += alpha * (raw-center);
                slow += .1 * (raw-slow);
                fast += .4 * (raw-fast);
            }
            priorRaw = raw;
        }
        return center === null ? null : { calories: center, fluxLow: Math.min(center,slow,fast), fluxHigh: Math.max(center,slow,fast) };
    };
}


export function energyDateKey(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function shiftEnergyDateKey(value, days) {
    const date = new Date(`${value}T12:00:00`);
    if (!Number.isFinite(date.getTime())) return value;
    date.setDate(date.getDate() + days);
    return energyDateKey(date);
}

export function getEnergyBalanceWindow(endDate = energyDateKey(), requestedDays = ENERGY_BALANCE_WINDOW_DAYS) {
    const days = Math.max(1, Math.round(Number(requestedDays) || ENERGY_BALANCE_WINDOW_DAYS));
    return {
        startDate: shiftEnergyDateKey(endDate, -(days - 1)),
        endDate
    };
}

function positive(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : null;
}

function profileMaintenance() {
    const profile = getNutritionProfile();
    if (!profile || Number(profile.age) < 18) return null;
    try { return Math.round(Number(calculateTdee(profile).tdee)) || null; }
    catch { return null; }
}

function caloriesForDay(entries) {
    if (!Array.isArray(entries) || !entries.length) return null;
    const total = entries.reduce((sum, entry) => sum + Math.max(0, Number(entry?.nutrition?.calories) || 0), 0);
    return total > 0 ? total : null;
}

export function summarizeEnergyRange({
    history = [],
    foodLog = {},
    completedDays = {},
    requestedStart = null,
    endDate = energyDateKey(),
    today = energyDateKey()
} = {}) {
    const ordered = (Array.isArray(history) ? history : [])
        .filter(point => /^\d{4}-\d{2}-\d{2}$/.test(String(point?.date || "")))
        .sort((a, b) => a.date.localeCompare(b.date));
    const visibleStart = requestedStart
        || ordered.find(point => positive(point.liveMaintenanceCalories) !== null || positive(point.maintenanceCalories) !== null)?.date
        || endDate;
    const historyByDate = new Map(ordered.map(point => [point.date, point]));
    let lastUsable = null;
    const filter = createExpenditureFilter();

    const expenditureFor = point => {
        const live = positive(point?.liveMaintenanceCalories);
        const reviewed = positive(point?.maintenanceCalories);
        if (live !== null) {
            const filtered = filter(live);
            lastUsable = filtered.calories;
            return { ...filtered, mode: "updating" };
        }
        const held = lastUsable ?? reviewed;
        if (held !== null) {
            lastUsable = held;
            return { ...(filter(null, false) || { calories: held }), mode: "holding" };
        }
        return { calories: null, mode: "learning" };
    };

    ordered.filter(point => point.date < visibleStart).forEach(expenditureFor);

    const points = [];
    for (let date = visibleStart; date <= endDate; date = shiftEnergyDateKey(date, 1)) {
        const source = historyByDate.get(date);
        const expenditure = expenditureFor(source);
        const intakeCalories = date === today && completedDays?.[today] !== true
            ? null
            : caloriesForDay(foodLog?.[date]);
        points.push({
            ...(source || {}),
            date,
            expenditureCalories: positive(expenditure.calories),
            fluxLow: expenditure.fluxLow ?? null,
            fluxHigh: expenditure.fluxHigh ?? null,
            intakeCalories: positive(intakeCalories),
            mode: expenditure.mode
        });
    }

    const visible = points.filter(point => positive(point.expenditureCalories) !== null);
    const matched = visible.filter(point => positive(point.intakeCalories) !== null);
    const averageVisibleExpenditure = visible.length
        ? visible.reduce((sum, point) => sum + point.expenditureCalories, 0) / visible.length
        : null;
    const averageIntake = matched.length
        ? matched.reduce((sum, point) => sum + point.intakeCalories, 0) / matched.length
        : null;
    const averageExpenditure = matched.length
        ? matched.reduce((sum, point) => sum + point.expenditureCalories, 0) / matched.length
        : null;
    const balance = Number.isFinite(averageIntake) && Number.isFinite(averageExpenditure)
        ? averageIntake - averageExpenditure
        : null;

    return {
        startDate: matched[0]?.date || visibleStart,
        endDate: matched.at(-1)?.date || endDate,
        visibleStart,
        points,
        visible,
        matched,
        averageVisibleExpenditure,
        averageIntake,
        averageExpenditure,
        balance
    };
}

let energyStateCache = new Map();
let energyEvidenceKey = null;

export function getEnergyBalanceState({ startDate = null, endDate = energyDateKey() } = {}) {
    const profileEstimate = profileMaintenance();
    const today = energyDateKey();
    const foodLog = readFoodLog();
    const completedDays = readCompletedFoodDays();
    const evidenceKey = () => JSON.stringify([today, profileEstimate, foodLog, completedDays,
        ...["forge_weight_entries", "level_up_weekly_tdee_estimate_v1", "level_up_weekly_tdee_history_v1",
            "level_up_body_fat_profile_v1", "level_up_body_fat_entries_v1"].map(key => localStorage.getItem(key))]);
    const before = evidenceKey();
    const rangeKey = JSON.stringify([startDate, endDate, (typeof isSimulatedLocked === "function" && isSimulatedLocked())]);
    if (before !== energyEvidenceKey) { energyStateCache.clear(); energyEvidenceKey = before; }
    if (energyStateCache.has(rangeKey)) return energyStateCache.get(rangeKey);
    const current = getCalculatedMaintenanceEstimate(profileEstimate);
    const currentLive = positive(current?.liveMaintenanceCalories);
    const historyStart = null; // Same filter initialization for every chart range.
    const history = getCalculatedMaintenanceHistory(profileEstimate, { startDate: historyStart }).map(point => ({ ...point }));

    if (currentLive !== null && history.at(-1)?.date === today) {
        history[history.length - 1].liveMaintenanceCalories = currentLive;
    }

    const state = summarizeEnergyRange({
        history,
        foodLog,
        completedDays,
        requestedStart: startDate,
        endDate,
        today
    });
    const lastEstimate = history.findLast(point => point.date <= today && (
        positive(point.liveMaintenanceCalories) !== null ||
        (point.recorded && positive(point.maintenanceCalories) !== null)
    ));
    const currentExpenditure = state.visible.at(-1)?.expenditureCalories ?? currentLive
        ?? positive(lastEstimate?.liveMaintenanceCalories)
        ?? positive(lastEstimate?.maintenanceCalories)
        ?? positive(current?.maintenanceCalories);
    const heldEstimateDate = currentLive === null ? lastEstimate?.date ?? current?.lastReviewedAt ?? null : null;
    const currentMode = currentLive !== null ? "updating" : currentExpenditure !== null ? "holding" : "learning";

    const result = { ...state, profileEstimate, current, currentLive, currentExpenditure, currentMode, heldEstimateDate };
    // Estimator may persist a new weekly snapshot; invalidate against its final state.
    const after = evidenceKey();
    if (after !== energyEvidenceKey) { energyStateCache.clear(); energyEvidenceKey = after; }
    if (!current?.dataRefreshing) {
        energyStateCache.set(rangeKey, result);
        if (energyStateCache.size > 12) energyStateCache.delete(energyStateCache.keys().next().value);
    }
    return result;
}
