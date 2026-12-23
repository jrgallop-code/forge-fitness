import { calculateVisibleWeightTrend, normalizeWeightEntries } from "./weight-trend.js?v=smoothed-visible-trend-1";

const WEIGHT_KEY = "forge_weight_entries";
const PHASES_KEY = "level_up_nutrition_phases";
const CURRENT_GOAL_KEY = "level_up_current_goal";
const LEGACY_GOAL_WEIGHT_KEY = "level_up_goal_weight";
const PHASE_LABELS = {
    fat_loss: "Fat Loss",
    lean_bulk: "Lean Bulk",
    muscle_gain: "Build Muscle",
    maintenance: "Maintenance",
    custom: "Custom Goal"
};

const MIN_RATE = 0.005;
const GOAL_TOLERANCE_LB = 0.05;

/**
 * Build the trend-based goal-weight projection shown throughout the app.
 * All weights and rates use Level Up's canonical pounds; presentation layers
 * are responsible for converting them to the user's selected display unit.
 */
export function calculateGoalTimeline({ startWeight, currentWeight, goalWeight, selectedRateLbPerWeek, actualRateLbPerWeek, actualRateStatus = "actual", today = new Date() } = {}) {
    const start = finite(startWeight);
    const current = finite(currentWeight);
    const goal = finite(goalWeight);
    const selectedRate = finite(selectedRateLbPerWeek);
    const rate = actualRateStatus === "insufficient" ? null : finite(actualRateLbPerWeek);

    if (![start, current, goal].every(value => Number.isFinite(value) && value > 0)) {
        return { ...emptyTimeline("missing_weight"), startWeight: start, currentWeight: current, goalWeight: goal, selectedRateLbPerWeek: selectedRate, actualRateLbPerWeek: rate, actualRateStatus, projectionStartDate: localDateKey(today) };
    }

    const totalDistance = Math.abs(goal - start);
    const direction = Math.sign(goal - start) || Math.sign(goal - current);
    const remainingSigned = goal - current;
    const remaining = Math.abs(remainingSigned);
    const reached = remaining <= GOAL_TOLERANCE_LB || (direction > 0 && current >= goal) || (direction < 0 && current <= goal);
    const percent = totalDistance <= GOAL_TOLERANCE_LB
        ? reached ? 100 : 0
        : clamp(((current - start) * direction) / totalDistance * 100, 0, 100);

    const base = {
        status: "scheduled",
        ready: true,
        startWeight: start,
        currentWeight: current,
        goalWeight: goal,
        selectedRateLbPerWeek: selectedRate,
        actualRateLbPerWeek: rate,
        actualRateStatus,
        projectionStartDate: localDateKey(today),
        remainingLb: reached ? 0 : remaining,
        percent,
        weeks: null,
        estimatedDate: null
    };

    if (reached) return { ...base, status: "reached", percent: 100, weeks: 0, estimatedDate: localDateKey(today) };
    if (!Number.isFinite(rate)) return { ...base, status: "rate_missing" };
    if (Math.abs(rate) < MIN_RATE) return { ...base, status: "maintenance" };
    if (Math.sign(rate) !== Math.sign(remainingSigned)) return { ...base, status: "wrong_direction" };

    const exactWeeks = remaining / Math.abs(rate);
    const days = Math.max(1, Math.ceil(exactWeeks * 7 - 1e-9));
    const estimated = safeDate(today);
    estimated.setDate(estimated.getDate() + days);

    return {
        ...base,
        weeks: Math.ceil(exactWeeks),
        exactWeeks,
        projectionRateLbPerWeek: rate,
        estimatedDate: localDateKey(estimated)
    };
}

function emptyTimeline(status) {
    return {
        status,
        ready: false,
        startWeight: null,
        currentWeight: null,
        goalWeight: null,
        selectedRateLbPerWeek: null,
        actualRateLbPerWeek: null,
        actualRateStatus: "insufficient",
        projectionStartDate: null,
        remainingLb: null,
        percent: 0,
        weeks: null,
        estimatedDate: null
    };
}

function finite(value) {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
}

function safeDate(value) {
    const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
    return Number.isFinite(date.getTime()) ? date : new Date();
}

function localDateKey(value) {
    const date = safeDate(value);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function getActiveGoalTimeline({ storage = globalThis.localStorage, today: asOf = new Date() } = {}) {
    const today = localDateKey(asOf);
    const weights = normalizeWeightEntries(readJson(storage, WEIGHT_KEY, []))
        .filter(entry => entry.date <= today);
    const trend = calculateVisibleWeightTrend(weights);
    const series = Array.isArray(trend.series) ? trend.series : [];
    const phase = activePhase(storage);
    const savedGoal = readJson(storage, CURRENT_GOAL_KEY, null);
    const currentGoal = savedGoal?.endDate || savedGoal?.status === "archived" ? null : savedGoal;
    const current = firstPositive(trend.trendWeight, series.at(-1)?.weight, weights.at(-1)?.weight);
    const goal = firstPositive(
        phase?.goalWeight,
        phase?.targetWeight,
        currentGoal?.targetWeight,
        storage?.getItem(LEGACY_GOAL_WEIGHT_KEY)
    );
    const storedStart = firstPositive(
        phase?.startingTrendWeight,
        phase?.startWeight,
        currentGoal?.startingTrendWeight
    );
    const nearestStart = nearestWeight(series, phase?.startDate || currentGoal?.startDate);
    const start = firstPositive(storedStart, nearestStart, weights[0]?.weight, current);
    const selectedRate = firstFinite(phase?.targetWeeklyRate, currentGoal?.targetRateLbPerWeek);
    const timeline = calculateGoalTimeline({
        startWeight: start,
        currentWeight: current,
        goalWeight: goal,
        selectedRateLbPerWeek: selectedRate,
        actualRateLbPerWeek: firstFinite(trend.weeklyChange),
        actualRateStatus: trend.status || "insufficient",
        today: new Date(`${today}T12:00:00`)
    });

    return {
        ...timeline,
        configured: Number.isFinite(goal),
        phaseLabel: phase?.label || PHASE_LABELS[phase?.type] || PHASE_LABELS[currentGoal?.type] || "Current Goal",
        startDate: phase?.startDate || currentGoal?.startDate || weights[0]?.date || today,
        trendSeries: series
    };
}

function activePhase(storage) {
    const phases = readJson(storage, PHASES_KEY, []);
    return Array.isArray(phases)
        ? [...phases].reverse().find(phase => phase?.startDate && !phase?.endDate) || null
        : null;
}

function nearestWeight(series, startDate) {
    if (!startDate || !Array.isArray(series) || !series.length) return null;
    const target = dateMs(startDate);
    return series.reduce((best, point) => {
        const value = Number(point?.weight);
        if (!Number.isFinite(value)) return best;
        const distance = Math.abs(dateMs(point.date) - target);
        return !best || distance < best.distance ? { value, distance } : best;
    }, null)?.value ?? null;
}

function readJson(storage, key, fallback) {
    try { return JSON.parse(storage?.getItem(key) || "null") ?? fallback; }
    catch { return fallback; }
}

function firstPositive(...values) {
    for (const value of values) {
        const number = Number(value);
        if (Number.isFinite(number) && number > 0) return number;
    }
    return null;
}

function firstFinite(...values) {
    for (const value of values) {
        if (value === null || value === undefined || value === "") continue;
        const number = Number(value);
        if (Number.isFinite(number)) return number;
    }
    return null;
}


function dateMs(key) { return new Date(`${key}T12:00:00`).getTime(); }
