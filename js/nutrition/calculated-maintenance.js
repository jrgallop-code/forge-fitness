import { isSimulatedLocked } from "../core/membership-simulator.js";
import { calculateDisplayWeightTrend, calculateVisibleWeightTrend, normalizeWeightEntries } from "../core/weight-trend.js?v=tdee-smoothed-weight-rate-1";
import { estimateTissueEnergyPerLb } from "../core/body-composition.js?v=body-composition-1";
import { readCompletedFoodDays, readFoodLog } from "./food-log-data.js?v=fatsecret-progress-calories-1";
import { hasPendingFatSecretEntries } from "./fatsecret-live-cache.js?v=food-search-freeze-fix-1";

function hasIncompleteNutrition(log) {
    return Object.values(log || {}).some(entries => hasPendingFatSecretEntries(entries));
}

const WEIGHT_KEY = "forge_weight_entries";
const WEEKLY_ESTIMATE_KEY = "level_up_weekly_tdee_estimate_v1";
const WEEKLY_HISTORY_KEY = "level_up_weekly_tdee_history_v1";
const BODY_FAT_RANGE_KEY = "level_up_body_fat_profile_v1";
const BODY_FAT_ENTRIES_KEY = "level_up_body_fat_entries_v1";
const DAY_MS = 86400000;
const WEEKLY_REVIEW_DAYS = 7;
const BUILDING_CONFIDENCE_CAP = 50;
const HIGH_CONFIDENCE_CAP = 100;
let maintenanceHistoryCache = null;

function readJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; }
    catch { return fallback; }
}

function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function positiveNumber(value) {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : null;
}

function storedDateKey(value) {
    const key = String(value || "").slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(key) && Number.isFinite(new Date(`${key}T12:00:00`).getTime()) ? key : null;
}

function normalizeMaintenanceHistory(entries = []) {
    const byDate = new Map();
    (Array.isArray(entries) ? entries : []).forEach(entry => {
        const date = storedDateKey(entry?.date || entry?.reviewedAt);
        const maintenanceCalories = positiveNumber(entry?.maintenanceCalories ?? entry?.estimate?.maintenanceCalories);
        if (date && maintenanceCalories !== null) byDate.set(date, { date, maintenanceCalories: Math.round(maintenanceCalories) });
    });
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function readStoredMaintenanceHistory() {
    const storedHistory = readJson(WEEKLY_HISTORY_KEY, []);
    const entries = Array.isArray(storedHistory) ? [...storedHistory] : [];
    const currentSnapshot = readJson(WEEKLY_ESTIMATE_KEY, null);
    if (currentSnapshot) entries.push(currentSnapshot);
    return normalizeMaintenanceHistory(entries);
}

function persistMaintenanceSnapshot(snapshot) {
    const storedHistory = readJson(WEEKLY_HISTORY_KEY, []);
    const next = normalizeMaintenanceHistory([
        ...(Array.isArray(storedHistory) ? storedHistory : []),
        snapshot
    ]).slice(-260);
    if (!next.length) return;
    const serialized = JSON.stringify(next);
    if (localStorage.getItem(WEEKLY_HISTORY_KEY) !== serialized) localStorage.setItem(WEEKLY_HISTORY_KEY, serialized);
}

function caloriesFor(entries) {
    return (Array.isArray(entries) ? entries : []).reduce((sum, entry) => sum + Math.max(0, Number(entry?.nutrition?.calories) || 0), 0);
}

function sharedWeightTrend(weights, endKey) {
    const normalized = normalizeWeightEntries(weights).filter(entry => entry.date <= endKey);

    const evidence = calculateDisplayWeightTrend(normalized, {
        endDate: endKey,
        windowDays: 21,
        minEntries: 3,
        minSpanDays: 5,
        fullEntries: 9
    });

    const smoothed = calculateVisibleWeightTrend(normalized, { endDate: endKey });

    return {
        rate: Number.isFinite(smoothed.weeklyChange) ? smoothed.weeklyChange : null,
        count: evidence.entries || 0,
        spanDays: evidence.spanDays ? Math.max(0, evidence.spanDays - 1) : 0,
        label: smoothed.label || evidence.label
    };
}

export function calculateMaintenanceEstimate({ foodLog = {}, completedDays = {}, weights = [], endDate = new Date(), profileEstimate = null } = {}) {
    const asOf = new Date(endDate);
    asOf.setHours(12, 0, 0, 0);
    const asOfKey = dateKey(asOf);
    const end = new Date(asOf);
    if (completedDays[asOfKey] !== true) end.setDate(end.getDate() - 1);
    const dates = Array.from({ length: 21 }, (_, index) => {
        const day = new Date(end);
        day.setDate(end.getDate() - (20 - index));
        return dateKey(day);
    });
    const loggedDates = dates.filter(key => Array.isArray(foodLog?.[key]) && foodLog[key].length > 0);
    const usableDates = loggedDates.filter(key => caloriesFor(foodLog[key]) > 0);
    const intakeValues = usableDates.map(key => caloriesFor(foodLog[key]));
    const averageIntake = intakeValues.length ? intakeValues.reduce((sum, value) => sum + value, 0) / intakeValues.length : null;
    const eligibleWeights = normalizeWeightEntries(weights).filter(entry => entry.date <= asOfKey);
    const weightTrendEndDate = eligibleWeights.at(-1)?.date || dates[dates.length - 1];
    const trend = sharedWeightTrend(eligibleWeights, weightTrendEndDate);
    // Only newly eligible evidence advances the live filter. A completed day is
    // usable immediately; otherwise its intake first becomes eligible tomorrow.
    // A calendar roll or an aging-out observation is not new evidence.
    const previous = new Date(asOf);
    previous.setDate(previous.getDate() - 1);
    const previousKey = dateKey(previous);
    if (completedDays[previousKey] !== true) previous.setDate(previous.getDate() - 1);
    const lastFoodDate = usableDates.at(-1) ?? null;
    const lastWeightDate = eligibleWeights.at(-1)?.date ?? null;
    const newFood = lastFoodDate !== null && lastFoodDate > dateKey(previous);
    const newWeight = lastWeightDate === asOfKey;
    const age = date => date ? Math.round((asOf - new Date(`${date}T12:00:00`)) / DAY_MS) : Infinity;
    // Do not pair new intake with a stale weight trend, or new weight with
    // stale intake. Require more than a single isolated entry after a long gap.
    const recentFoodCount = usableDates.filter(date => age(date) < 7).length;
    const recentWeightCount = eligibleWeights.filter(entry => age(entry.date) < 7).length;
    const freshEvidence = (newFood || newWeight)
        && age(lastFoodDate) <= 2 && age(lastWeightDate) <= 7
        && recentFoodCount >= 2 && recentWeightCount >= 2;
    const enoughEarly = intakeValues.length >= 2 && trend.count >= 3 && trend.spanDays >= 5;
    const enoughPreliminary = intakeValues.length >= 7 && trend.count >= 6 && trend.spanDays >= 10;
    const enoughEstablished = intakeValues.length >= 15 && trend.count >= 9 && trend.spanDays >= 17;

    // Body fat is intentionally only a weak prior. The stored-energy model is
    // blended 25% with a body-composition estimate and 75% with the traditional
    // 3,500 kcal/lb assumption so noisy visual/BIA measurements cannot dominate TDEE.
    const tissueEnergy = estimateTissueEnergyPerLb(asOfKey);
    const correction = Number.isFinite(trend.rate)
        ? trend.rate * (Number(tissueEnergy.kcalPerLb) / 7)
        : null;
    const raw = Number.isFinite(averageIntake) && Number.isFinite(correction) ? averageIntake - correction : null;
    // Expenditure is an estimate, not a calorie prescription. Preserve its
    // natural whole-calorie resolution so the live trend can move smoothly;
    // actionable calorie targets are rounded separately by the weekly coach.
    const maintenanceCalories = enoughEarly && Number.isFinite(raw)
        ? Math.round(Math.min(6000, Math.max(800, raw)))
        : null;
    const status = enoughEstablished ? "established" : enoughPreliminary ? "preliminary" : enoughEarly ? "early" : "learning";
    const label = status === "established" ? "High confidence" : status === "preliminary" ? "Building confidence" : status === "early" ? "Early estimate" : "Not enough data";
    const recentDates = dates.slice(-7);
    const recentFoodDays = recentDates.filter(key => usableDates.includes(key)).length;
    const recentWeighIns = normalizeWeightEntries(weights).filter(entry => recentDates.includes(entry.date)).length;
    return {
        maintenanceCalories,
        freshEvidence,
        lastFoodDate,
        lastWeightDate,
        profileEstimate: positiveNumber(profileEstimate) !== null ? Math.round(Number(profileEstimate)) : null,
        averageIntake: Number.isFinite(averageIntake) ? averageIntake : null,
        weightRateLbPerWeek: trend.rate,
        energyCorrection: Number.isFinite(correction) ? -correction : null,
        energyDensityKcalPerLb: Number(tissueEnergy.kcalPerLb) || 3500,
        bodyFatPriorPercent: positiveNumber(tissueEnergy.bodyFatPercent),
        bodyFatPriorSource: tissueEnergy.source || "traditional-default",
        foodDays: intakeValues.length,
        weighIns: trend.count,
        weightSpanDays: trend.spanDays,
        weightTrendLabel: trend.label || "Weekly Trend",
        weightTrendEndDate,
        recentFoodDays,
        recentWeighIns,
        status,
        label,
        windowDays: 21,
        startDate: dates[0],
        endDate: dates[dates.length - 1],
        foodDaysNeeded: Math.max(0, 2 - intakeValues.length),
        weighInsNeeded: Math.max(0, 3 - trend.count),
        message: status === "learning"
            ? "Log at least two complete food days and enough weigh-ins to establish a weight trend."
            : status === "early"
                ? "This is a real trend-based estimate, but it can move noticeably while Level Up gathers more complete food days."
                : "Calculated from your average logged intake and smoothed Trend Weight rate."
    };
}

export function getCalculatedMaintenanceEstimate(profileEstimate = null) {
    if ((typeof isSimulatedLocked === "function" && isSimulatedLocked())) return { status:"locked", label:"Level Up Pro", maintenanceCalories:null, liveMaintenanceCalories:null, profileEstimate:positiveNumber(profileEstimate), foodDays:0, weighIns:0, recentFoodDays:0, recentWeighIns:0 };
    const foodLog = readFoodLog();
    const completedDays = readCompletedFoodDays();
    if (hasIncompleteNutrition(foodLog)) {
        // A pending FatSecret lookup is missing data, not a zero-calorie meal.
        // Never persist a new TDEE estimate from this incomplete intake snapshot.
        const prior = readJson(WEEKLY_ESTIMATE_KEY, null);
        return prior?.estimate ? { ...prior.estimate, dataRefreshing: true } : { status: "loading", dataRefreshing: true, maintenanceCalories: null };
    }
    const weights = readJson(WEIGHT_KEY, []);
    const today = new Date();
    const liveEstimate = calculateMaintenanceEstimate({ foodLog, completedDays, weights, endDate: today, profileEstimate });
    const previousDay = new Date(today);
    previousDay.setDate(previousDay.getDate() - 1);
    const previousEstimate = calculateMaintenanceEstimate({ foodLog, completedDays, weights, endDate: previousDay, profileEstimate });
    const stored = readJson(WEEKLY_ESTIMATE_KEY, null);
    // On a fresh install or migrated account, restore the last historical
    // estimate instead of seeding a new snapshot from stale data today.
    const lastHistorical = !stored && liveEstimate.freshEvidence === false
        ? calculateMaintenanceHistory({ foodLog, completedDays, weights, endDate: previousDay, profileEstimate })
            .findLast(point => positiveNumber(point.maintenanceCalories) !== null)
        : null;
    const priorSnapshot = stored || (lastHistorical ? {
        reviewedAt: lastHistorical.date,
        estimate: { maintenanceCalories: lastHistorical.maintenanceCalories }
    } : null);
    const stabilized = stabilizeMaintenanceEstimate({ liveEstimate, previousEstimate, snapshot: priorSnapshot, today });
    if (stabilized.snapshot) {
        const serialized = JSON.stringify(stabilized.snapshot);
        if (localStorage.getItem(WEEKLY_ESTIMATE_KEY) !== serialized) localStorage.setItem(WEEKLY_ESTIMATE_KEY, serialized);
        persistMaintenanceSnapshot(stabilized.snapshot);
    }
    return stabilized.estimate;
}

export function calculateMaintenanceHistory({ foodLog = {}, completedDays = {}, weights = [], snapshotHistory = [], startDate = null, endDate = new Date(), profileEstimate = null } = {}) {
    const end = new Date(endDate);
    end.setHours(12, 0, 0, 0);
    if (!Number.isFinite(end.getTime())) return [];

    const storedSnapshots = normalizeMaintenanceHistory(snapshotHistory);
    const storedByDate = new Map(storedSnapshots.map(snapshot => [snapshot.date, snapshot]));
    const evidenceDates = [
        ...Object.keys(foodLog || {}).filter(key => /^\d{4}-\d{2}-\d{2}$/.test(key) && Array.isArray(foodLog[key]) && foodLog[key].length),
        ...normalizeWeightEntries(weights).map(entry => entry.date),
        ...storedSnapshots.map(entry => entry.date)
    ].filter(key => key <= dateKey(end)).sort();
    if (!evidenceDates.length) return [];

    const requestedStart = /^\d{4}-\d{2}-\d{2}$/.test(String(startDate || "")) ? String(startDate) : evidenceDates[0];
    const cursor = new Date(`${requestedStart > evidenceDates[0] ? requestedStart : evidenceDates[0]}T12:00:00`);
    let snapshot = null;
    const points = [];

    while (cursor <= end) {
        const cursorKey = dateKey(cursor);
        const liveEstimate = calculateMaintenanceEstimate({ foodLog, completedDays, weights, endDate: cursor, profileEstimate });
        const storedSnapshot = storedByDate.get(cursorKey);
        const stabilized = storedSnapshot
            ? {
                snapshot: {
                    reviewedAt: cursorKey,
                    estimate: {
                        ...liveEstimate,
                        maintenanceCalories: storedSnapshot.maintenanceCalories,
                        uncappedMaintenanceCalories: positiveNumber(liveEstimate.maintenanceCalories)
                    }
                },
                estimate: {
                    ...liveEstimate,
                    maintenanceCalories: storedSnapshot.maintenanceCalories,
                    liveMaintenanceCalories: liveEstimate.freshEvidence ? positiveNumber(liveEstimate.maintenanceCalories) : null,
                    weeklyStable: true,
                    lastReviewedAt: cursorKey
                }
            }
            : stabilizeMaintenanceEstimate({ liveEstimate, snapshot, today: cursor });
        snapshot = stabilized.snapshot;
        const estimate = stabilized.estimate || liveEstimate;
        points.push({
            date: cursorKey,
            maintenanceCalories: positiveNumber(estimate.maintenanceCalories),
            liveMaintenanceCalories: positiveNumber(estimate.liveMaintenanceCalories),
            profileEstimate: positiveNumber(estimate.profileEstimate),
            recorded: Boolean(storedSnapshot),
            status: estimate.status || "learning"
        });
        cursor.setDate(cursor.getDate() + 1);
    }

    return points;
}

export function getCalculatedMaintenanceHistory(profileEstimate = null, { startDate = null } = {}) {
    if ((typeof isSimulatedLocked === "function" && isSimulatedLocked())) return [];
    const today = new Date();
    const foodLog = readFoodLog();
    const completedDays = readCompletedFoodDays();
    if (hasIncompleteNutrition(foodLog)) return maintenanceHistoryCache?.points || [];
    const foodFingerprint = JSON.stringify([foodLog, completedDays]);
    const weightRaw = localStorage.getItem(WEIGHT_KEY) || "";
    const historyRaw = localStorage.getItem(WEEKLY_HISTORY_KEY) || "";
    const snapshotRaw = localStorage.getItem(WEEKLY_ESTIMATE_KEY) || "";
    const bodyFatRangeRaw = localStorage.getItem(BODY_FAT_RANGE_KEY) || "";
    const bodyFatEntriesRaw = localStorage.getItem(BODY_FAT_ENTRIES_KEY) || "";
    const cacheMatches = maintenanceHistoryCache
        && maintenanceHistoryCache.date === dateKey(today)
        && maintenanceHistoryCache.startDate === startDate
        && maintenanceHistoryCache.profileEstimate === profileEstimate
        && maintenanceHistoryCache.foodFingerprint === foodFingerprint
        && maintenanceHistoryCache.weightRaw === weightRaw
        && maintenanceHistoryCache.historyRaw === historyRaw
        && maintenanceHistoryCache.snapshotRaw === snapshotRaw
        && maintenanceHistoryCache.bodyFatRangeRaw === bodyFatRangeRaw
        && maintenanceHistoryCache.bodyFatEntriesRaw === bodyFatEntriesRaw;
    if (cacheMatches) return maintenanceHistoryCache.points;

    let weights = [];
    try { weights = JSON.parse(weightRaw || "[]") || []; } catch { weights = []; }
    const snapshotHistory = readStoredMaintenanceHistory();
    const points = calculateMaintenanceHistory({ foodLog, completedDays, weights, snapshotHistory, startDate, endDate: today, profileEstimate });
    maintenanceHistoryCache = {
        date: dateKey(today),
        startDate,
        profileEstimate,
        foodFingerprint,
        weightRaw,
        historyRaw,
        snapshotRaw,
        bodyFatRangeRaw,
        bodyFatEntriesRaw,
        points
    };
    return points;
}

export function stabilizeMaintenanceEstimate({ liveEstimate, previousEstimate = null, snapshot = null, today = new Date() } = {}) {
    const live = liveEstimate || {};
    if (live.freshEvidence === false || positiveNumber(live.maintenanceCalories) === null) {
        const heldCalories = positiveNumber(snapshot?.estimate?.maintenanceCalories);
        if (heldCalories !== null) {
            const reviewed = new Date(`${snapshot.reviewedAt}T12:00:00`);
            const due = Math.round((new Date(today).setHours(12, 0, 0, 0) - reviewed) / DAY_MS) >= WEEKLY_REVIEW_DAYS;
            return {
                estimate: { ...decorateStableEstimate(snapshot, live, today, due),
                    liveMaintenanceCalories: null,
                    freshEvidence: false,
                    weeklyDataReady: false,
                    label: "Holding · waiting for recent data",
                    message: "Expenditure is held until enough new food or weight evidence is available." },
                snapshot
            };
        }
        return { estimate: { ...live, maintenanceCalories: null, liveMaintenanceCalories: null }, snapshot };
    }

    const now = new Date(today);
    now.setHours(12, 0, 0, 0);
    const todayKey = dateKey(now);
    if (snapshot?.estimate?.reviewSynchronized === true) {
        const nextSnapshot = {
            reviewedAt: todayKey,
            estimate: {
                ...live,
                uncappedMaintenanceCalories: Number(live.maintenanceCalories),
                independentTdeeRestored: true
            }
        };
        return { estimate: decorateStableEstimate(nextSnapshot, live, now, false), snapshot: nextSnapshot };
    }
    const validStored = snapshot
        && positiveNumber(snapshot?.estimate?.maintenanceCalories) !== null
        && /^\d{4}-\d{2}-\d{2}$/.test(String(snapshot.reviewedAt || ""));

    if (!validStored) {
        const seed = positiveNumber(previousEstimate?.maintenanceCalories) !== null ? previousEstimate : live;
        const nextSnapshot = { reviewedAt: todayKey, estimate: { ...seed } };
        return { estimate: decorateStableEstimate(nextSnapshot, live, now, false), snapshot: nextSnapshot };
    }

    const reviewedTime = new Date(`${snapshot.reviewedAt}T12:00:00`).getTime();
    const daysSinceReview = Number.isFinite(reviewedTime) ? Math.floor((now.getTime() - reviewedTime) / DAY_MS) : WEEKLY_REVIEW_DAYS;
    const due = daysSinceReview >= WEEKLY_REVIEW_DAYS;
    const enoughWeeklyData = Number(live.foodDays) >= 7
        && Number(live.weighIns) >= 7
        && Number(live.weightSpanDays) >= 14;

    if (!due || !enoughWeeklyData) {
        return { estimate: decorateStableEstimate(snapshot, live, now, due), snapshot };
    }

    const previousCalories = Number(snapshot.estimate.maintenanceCalories);
    const liveCalories = Number(live.maintenanceCalories);
    const maximumStep = live.status === "established" ? HIGH_CONFIDENCE_CAP : BUILDING_CONFIDENCE_CAP;
    const change = Math.max(-maximumStep, Math.min(maximumStep, liveCalories - previousCalories));
    const nextCalories = Math.round(previousCalories + change);
    const nextSnapshot = {
        reviewedAt: todayKey,
        estimate: {
            ...live,
            maintenanceCalories: nextCalories,
            uncappedMaintenanceCalories: liveCalories
        }
    };
    return { estimate: decorateStableEstimate(nextSnapshot, live, now, false), snapshot: nextSnapshot };
}

function decorateStableEstimate(snapshot, live, now, reviewDue) {
    const reviewed = new Date(`${snapshot.reviewedAt}T12:00:00`);
    const nextReview = new Date(reviewed);
    nextReview.setDate(nextReview.getDate() + WEEKLY_REVIEW_DAYS);
    const estimate = snapshot.estimate || live;
    return {
        ...estimate,
        freshEvidence: live.freshEvidence,
        lastFoodDate: live.lastFoodDate,
        lastWeightDate: live.lastWeightDate,
        averageIntake: live.averageIntake,
        weightRateLbPerWeek: live.weightRateLbPerWeek,
        energyCorrection: live.energyCorrection,
        energyDensityKcalPerLb: live.energyDensityKcalPerLb,
        bodyFatPriorPercent: live.bodyFatPriorPercent,
        bodyFatPriorSource: live.bodyFatPriorSource,
        foodDays: live.foodDays,
        weighIns: live.weighIns,
        weightSpanDays: live.weightSpanDays,
        weightTrendLabel: live.weightTrendLabel,
        weightTrendEndDate: live.weightTrendEndDate,
        status: live.status,
        label: live.label,
        profileEstimate: live.profileEstimate,
        recentFoodDays: live.recentFoodDays,
        recentWeighIns: live.recentWeighIns,
        liveMaintenanceCalories: positiveNumber(live.maintenanceCalories),
        weeklyStable: true,
        weeklyReviewDue: Boolean(reviewDue),
        weeklyDataReady: Number(live.foodDays) >= 7 && Number(live.weighIns) >= 7 && Number(live.weightSpanDays) >= 14,
        lastReviewedAt: snapshot.reviewedAt,
        nextReviewDate: dateKey(nextReview),
        daysUntilReview: Math.max(0, Math.ceil((nextReview.getTime() - now.getTime()) / DAY_MS))
    };
}
