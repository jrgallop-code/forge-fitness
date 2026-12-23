import { effectiveRestSetting } from './exercise-rest-settings.js';
import { isCircuit } from './circuit-history.js';
import { cancelNativeAlarm, finishNativeAlarm, hapticNotification, scheduleNativeAlarm, reconcileNativeRestAlarms, updateNativeAlarm, syncNativeRestTimerState } from "../core/native-capabilities.js?v=lock-screen-timers-3";
import { getExerciseById } from "./exercise-library.js?v=exercise-library-3";

const ACTIVE_WORKOUT_STORAGE_KEY = "level_up_active_workout";
const TIMER_SETTINGS_KEY = "level_up_exercise_rest_settings";
const TIMER_TAG = "level-up-rest-timer";
const EXPIRY_EARLY_MS = 35;
const RECONCILE_DELAY_MS = 0;

// All cache-busted imports share expiry, listeners and the native lifecycle.
const runtime = window.__levelUpRestTimerAuthorityRuntime ??= {
    expiryTimeout: null, scheduledSignature: "", monitorInterval: null,
    nativeKey: undefined, nativeSignature: "", installed: false, ready: false
};

function readJson(key, fallback) {
    try {
        const parsed = JSON.parse(localStorage.getItem(key) || "null");
        return parsed ?? fallback;
    }
    catch {
        return fallback;
    }
}

function readActiveWorkout() {
    const active = readJson(ACTIVE_WORKOUT_STORAGE_KEY, null);
    return active?.status === "in_progress" ? active : null;
}

function saveActiveWorkout(active) {
    if (!active) return;
    active.updatedAt = new Date().toISOString();
    localStorage.setItem(ACTIVE_WORKOUT_STORAGE_KEY, JSON.stringify(active));
}

function readTimerSettings() {
    const settings = readJson(TIMER_SETTINGS_KEY, {});
    return settings && typeof settings === "object" ? settings : {};
}

export function getExerciseRestSetting(exerciseId) {
    const active = readActiveWorkout();
    const index = active?.exercises?.[active.currentExerciseIndex]?.exerciseId === exerciseId ? active.currentExerciseIndex : undefined;
    return effectiveRestSetting(exerciseId, active, index);
}

function makeTimerId(active, sourceKey) {
    const random = Math.random().toString(36).slice(2, 8);
    return `rest-${active?.id || "workout"}-${Date.now()}-${random}-${String(sourceKey || "timer").replace(/[^a-z0-9_-]/gi, "-")}`;
}

function clearScheduledExpiry() {
    if (runtime.expiryTimeout) window.clearTimeout(runtime.expiryTimeout);
    runtime.expiryTimeout = null;
    runtime.scheduledSignature = "";
}

function ensureTimerIdentity(active) {
    const timer = active?.restTimer;
    if (!active || !timer) return false;
    let changed = false;

    if (!timer.timerId) {
        timer.timerId = makeTimerId(active, timer.sourceKey || `${active.currentExerciseIndex}-${active.currentSetIndex}`);
        changed = true;
    }
    if (!timer.startedAt) {
        const duration = Math.max(0, Number(timer.durationSeconds) || 0) * 1000;
        const end = timer.endAt ? new Date(timer.endAt).getTime() : NaN;
        timer.startedAt = Number.isFinite(end) && duration > 0
            ? new Date(end - duration).toISOString()
            : new Date().toISOString();
        changed = true;
    }

    if (changed) saveActiveWorkout(active);
    return changed;
}

async function showSingleBackgroundNotification(timer) {
    // Capacitor schedules the native iOS notification and Live Activity together.
    // The service-worker fallback is only for the PWA; running it in the native
    // shell produces a second alert for the same timer.
    if (window.Capacitor?.isNativePlatform?.()) return;
    if (document.visibilityState !== "hidden") return;
    if (!("Notification" in window) || Notification.permission !== "granted") return;

    try {
        const registration = await navigator.serviceWorker?.ready;
        if (!registration) return;
        const existing = typeof registration.getNotifications === "function"
            ? await registration.getNotifications({ tag: TIMER_TAG })
            : [];
        existing.forEach(notification => notification.close());
        await registration.showNotification("Rest complete", {
            body: "Your rest timer has finished.",
            tag: TIMER_TAG,
            renotify: false,
            data: { type: "levelup:rest-complete", timerId: timer?.timerId || null }
        });
    }
    catch {
        // The in-app alarm remains the fallback.
    }
}

function finalizeTimer(timerId) {
    const active = readActiveWorkout();
    const timer = active?.restTimer;
    if (!active || !timer || timer.timerId !== timerId || !["running", "finished"].includes(timer.status)) return;

    const endAtMs = timer.endAt ? new Date(timer.endAt).getTime() : NaN;
    if (timer.status === "running" && !Number.isFinite(endAtMs)) return;
    if (timer.status === "running" && Date.now() < endAtMs - EXPIRY_EARLY_MS - 5) {
        scheduleExpiry(active, timer);
        return;
    }

    // Finish once, but intentionally retain endAt. The legacy alarm renderer used
    // to change identity when core expiry cleared endAt, causing the same alarm to
    // sound twice. `notified` also prevents the older core notification path from
    // firing a second alert.
    const shouldAlert = timer.status === "running" && timer.notified !== true;
    timer.status = "finished";
    timer.remainingMs = 0;
    timer.notified = true;
    timer.authorityFinished = true;
    timer.authorityAlerted = true;
    saveActiveWorkout(active);
    clearScheduledExpiry();

    window.dispatchEvent(new CustomEvent("levelup:rest-timer-finished", {
        detail: { timerId: timer.timerId, sourceType: timer.sourceType || "working" }
    }));
    // Completion is different from cancellation. End the lock-screen Live Activity
    // but leave iOS's scheduled completion notification in place as the one alert.
    void finishNativeAlarm(`rest:${timer.timerId}`);
    if (shouldAlert) {
        void hapticNotification("SUCCESS");
        showSingleBackgroundNotification(timer);
    }
}

function scheduleExpiry(active, timer) {
    if (!active || !timer || timer.status !== "running" || !timer.endAt) {
        clearScheduledExpiry();
        return;
    }

    ensureTimerIdentity(active);
    const signature = `${timer.timerId}|${timer.endAt}`;
    if (signature === runtime.scheduledSignature && runtime.expiryTimeout) return;

    clearScheduledExpiry();
    runtime.scheduledSignature = signature;
    const endAtMs = new Date(timer.endAt).getTime();
    if (!Number.isFinite(endAtMs)) return;
    const delay = Math.max(0, endAtMs - Date.now() - EXPIRY_EARLY_MS);
    runtime.expiryTimeout = window.setTimeout(() => finalizeTimer(timer.timerId), delay);
}

function timerSourceKey(active, sourceType, exerciseIndex, setIndex, warmupIndex) {
    return [
        active?.id || "workout",
        sourceType,
        Number(exerciseIndex),
        sourceType === "warmup" ? Number(warmupIndex) : Number(setIndex)
    ].join("|");
}

function nativeActivityContext(active) {
    const dayIndex = Number(active?.trainingDayIndex) || 0;
    const day = active?.planSnapshot?.days?.[dayIndex];
    const startExercise = Math.max(0, Number(active?.currentExerciseIndex) || 0);
    const startSet = Math.max(-1, Number(active?.currentSetIndex));
    let next = null;

    for (let exerciseIndex = startExercise; exerciseIndex < (active?.exercises?.length || 0) && !next; exerciseIndex += 1) {
        const sets = active.exercises[exerciseIndex]?.sets || [];
        const firstSet = exerciseIndex === startExercise ? Math.max(0, startSet + 1) : 0;
        for (let setIndex = firstSet; setIndex < sets.length; setIndex += 1) {
            if (!sets[setIndex]?.completed) {
                next = { exerciseIndex, setIndex };
                break;
            }
        }
    }

    const workoutName = day?.name || active?.planSnapshot?.name || active?.name || "Workout";
    if (!next) return { workoutName };

    const planned = day?.exercises?.[next.exerciseIndex];
    const state = active?.exercises?.[next.exerciseIndex];
    const exerciseId = planned?.id || state?.exerciseId || state?.id;
    const exerciseName = getExerciseById(exerciseId)?.name || planned?.name || state?.name || "Next exercise";
    const targetReps = String(planned?.reps || "").trim();
    const row = document.querySelector(
        `.session-exercise-card[data-exercise-index="${next.exerciseIndex}"] .session-set-row[data-set-index="${next.setIndex}"]`
    );
    const previous = row?.querySelector(".previous-set-value")?.textContent?.trim() || "";
    return {
        workoutName,
        exerciseName,
        setNumber: next.setIndex + 1,
        targetReps,
        previousPerformance: previous && previous !== "Hasn't started" ? previous : ""
    };
}

function startTimerForSource({ active, seconds, sourceType, exerciseIndex, setIndex = null, warmupIndex = null }) {
    if (!active || !Number.isFinite(seconds) || seconds <= 0) return false;

    const sourceKey = timerSourceKey(active, sourceType, exerciseIndex, setIndex, warmupIndex);
    const existing = active.restTimer;
    const existingStarted = existing?.startedAt ? new Date(existing.startedAt).getTime() : 0;
    if (existing?.sourceKey === sourceKey && Date.now() - existingStarted < 1200) {
        return true;
    }

    if (existing?.timerId) void cancelNativeAlarm(`rest:${existing.timerId}`);
    const now = Date.now();
    active.currentExerciseIndex = Number(exerciseIndex) || 0;
    if (sourceType === "working" && Number.isFinite(Number(setIndex))) {
        active.currentSetIndex = Number(setIndex);
    }

    active.restTimer = {
        timerId: makeTimerId(active, sourceKey),
        sourceKey,
        sourceType,
        exerciseIndex: Number(exerciseIndex) || 0,
        setIndex: sourceType === "working" ? Number(setIndex) : null,
        warmupIndex: sourceType === "warmup" ? Number(warmupIndex) : null,
        status: "running",
        durationSeconds: seconds,
        startedAt: new Date(now).toISOString(),
        endAt: new Date(now + seconds * 1000).toISOString(),
        remainingMs: seconds * 1000,
        notified: false,
        authorityFinished: false,
        authorityAlerted: false
    };
    saveActiveWorkout(active);
    scheduleExpiry(active, active.restTimer);
    window.dispatchEvent(new CustomEvent("levelup:rest-timer-started", {
        detail: { timerId: active.restTimer.timerId, sourceType, exerciseIndex, setIndex, warmupIndex, seconds }
    }));
    syncNativeLifecycle(active);
    return true;
}

function syncNativeLifecycle(active) {
    const timer = active?.restTimer;
    const key = timer?.timerId ? `rest:${timer.timerId}` : null;
    if (runtime.nativeKey !== key) {
        runtime.nativeKey = key;
        runtime.nativeSignature = "";
        void reconcileNativeRestAlarms(key);
    }
    if (!key) return;
    // Remaining time changes every tick; only deadlines and status need syncing.
    const signature = `${key}|${timer.status}|${timer.endAt || ""}|${timer.status === "paused" ? timer.remainingMs : ""}`;
    if (runtime.nativeSignature === signature) return;
    runtime.nativeSignature = signature;
    if (timer.status === "paused") {
        void updateNativeAlarm({ key, status: "paused", remainingMs: timer.remainingMs, context: nativeActivityContext(active) });
        return;
    }
    if (timer.status !== "running" || !timer.endAt) return;
    void scheduleNativeAlarm({
        key: `rest:${active.restTimer.timerId}`,
        title: "Rest complete",
        body: "Your next set is ready.",
        liveActivityTitle: "Rest timer",
        liveActivityDetail: "Next working set",
        context: nativeActivityContext(active),
        at: active.restTimer.endAt,
        kind: "rest",
        extra: { type: "levelup:rest-complete", timerId: active.restTimer.timerId }
    });
}

export function cancelActiveRestTimer({
    active = readActiveWorkout(),
    exerciseIndex = null,
    sourceType = null,
    setIndex = null,
    warmupIndex = null
} = {}) {
    if (!active?.restTimer) {
        if (exerciseIndex === null && sourceType === null && setIndex === null && warmupIndex === null) {
            syncNativeLifecycle(null);
            void reconcileNativeRestAlarms();
        }
        return false;
    }
    // Reject stale caller snapshots before modifying the canonical workout.
    const latest = readActiveWorkout();
    if (!latest || latest.id !== active.id || latest.restTimer?.timerId !== active.restTimer.timerId) return false;
    active = latest;
    const timer = active.restTimer;
    if (!timer) return false;
    const timerExerciseIndex = Number(timer.exerciseIndex);
    if (exerciseIndex !== null && Number(exerciseIndex) !== timerExerciseIndex) return false;
    if (sourceType !== null && timer.sourceType !== sourceType) return false;
    if (setIndex !== null && Number(setIndex) !== Number(timer.setIndex)) return false;
    if (warmupIndex !== null && Number(warmupIndex) !== Number(timer.warmupIndex)) return false;

    const timerId = timer.timerId;
    active.restTimer = null;
    saveActiveWorkout(active);
    if (timerId) void cancelNativeAlarm(`rest:${timerId}`);
    syncNativeLifecycle(null);
    void reconcileNativeRestAlarms();
    clearScheduledExpiry();
    window.dispatchEvent(new CustomEvent("levelup:rest-timer-dismissed"));
    return true;
}

function clearTimerForDisabledSource(active) {
    cancelActiveRestTimer({ active });
}

function exerciseMetaFromButton(button, rowSelector, indexAttribute) {
    const row = button?.closest?.(rowSelector);
    const card = button?.closest?.(".session-exercise-card[data-exercise-index]");
    if (!row || !card) return null;
    return {
        exerciseId: card.dataset.exerciseId || "",
        exerciseIndex: Number(card.dataset.exerciseIndex),
        index: Number(row.dataset[indexAttribute])
    };
}

function reconcileWorkingSet(meta) {
    if (!meta || !Number.isFinite(meta.exerciseIndex) || !Number.isFinite(meta.index)) return;
    const active = readActiveWorkout();
    const completed = active?.exercises?.[meta.exerciseIndex]?.sets?.[meta.index]?.completed === true;
    if (!active || isCircuit(active)) return;
    if (!completed) {
        cancelActiveRestTimer({
            active,
            exerciseIndex: meta.exerciseIndex,
            sourceType: "working",
            setIndex: meta.index
        });
        return;
    }

    const setting = getExerciseRestSetting(meta.exerciseId);
    if (!setting.enabled) {
        // Core currently falls back from 0 (Off) to 90 seconds. Remove that
        // accidental timer immediately so Off really means Off.
        clearTimerForDisabledSource(active);
        return;
    }

    startTimerForSource({
        active,
        seconds: setting.seconds,
        sourceType: "working",
        exerciseIndex: meta.exerciseIndex,
        setIndex: meta.index
    });
}

export function startRestForWarmupButton(button) {
    const meta = exerciseMetaFromButton(button, ".session-warmup-row", "warmupIndex");
    if (!meta || !Number.isFinite(meta.exerciseIndex) || !Number.isFinite(meta.index)) return false;
    const active = readActiveWorkout();
    const completed = active?.exercises?.[meta.exerciseIndex]?.warmupSets?.[meta.index]?.completed === true;
    if (!active || !completed) return false;

    const setting = getExerciseRestSetting(meta.exerciseId);
    if (!setting.enabled) {
        clearTimerForDisabledSource(active);
        return false;
    }

    return startTimerForSource({
        active,
        seconds: setting.seconds,
        sourceType: "warmup",
        exerciseIndex: meta.exerciseIndex,
        warmupIndex: meta.index
    });
}

function keepActiveTimerAuthoritative() {
    if (!runtime.ready) return;
    const active = readActiveWorkout();
    const timer = active?.restTimer;
    if (!active || !timer) {
        syncNativeLifecycle(null);
        clearScheduledExpiry();
        return;
    }

    ensureTimerIdentity(active);
    const refreshed = readActiveWorkout();
    const currentTimer = refreshed?.restTimer;
    if (!currentTimer) return;
    syncNativeLifecycle(refreshed);

    if (currentTimer.status === "running" && currentTimer.endAt) scheduleExpiry(refreshed, currentTimer);
    else if (currentTimer.status === "finished" && currentTimer.authorityFinished !== true) finalizeTimer(currentTimer.timerId);
    else clearScheduledExpiry();

    // A timer is global workout state, not DOM state. Never let a logger re-render
    // make the active banner disappear.
    const banner = document.getElementById("level-up-rest-alarm-banner");
    if (banner) banner.hidden = false;
}

if (!runtime.installed) {
runtime.installed = true;
document.addEventListener("click", event => {
    const button = event.target?.closest?.(".complete-set-btn");
    if (!button) return;
    const meta = exerciseMetaFromButton(button, ".session-set-row", "setIndex");

    // Capture the timer identity before the logger's own click handlers can clear
    // or replace the persisted web state. Without this immediate cancellation,
    // the in-app countdown can disappear while its native Live Activity survives.
    const active = readActiveWorkout();
    const completed = active?.exercises?.[meta?.exerciseIndex]?.sets?.[meta?.index]?.completed === true;
    if (completed) {
        cancelActiveRestTimer({
            active,
            exerciseIndex: meta.exerciseIndex,
            sourceType: "working",
            setIndex: meta.index
        });
    }
    window.setTimeout(() => reconcileWorkingSet(meta), RECONCILE_DELAY_MS);
}, true);

// Switching an exercise timer off must cancel an already-running countdown,
// not merely prevent the next set from starting another one. Listen at the
// document level because multiple logger layouts render this same control.
document.addEventListener("change", event => {
    const toggle = event.target?.closest?.(".exercise-timer-enabled");
    if (!toggle || toggle.checked) return;
    const card = toggle.closest(".session-exercise-card[data-exercise-index]");
    if (!card) return;
    cancelActiveRestTimer({ exerciseIndex: Number(card.dataset.exerciseIndex) });
}, true);

window.addEventListener("focus", keepActiveTimerAuthoritative);
document.addEventListener("visibilitychange", keepActiveTimerAuthoritative);
window.addEventListener("storage", event => {
    if (event.key === ACTIVE_WORKOUT_STORAGE_KEY || event.key === TIMER_SETTINGS_KEY) keepActiveTimerAuthoritative();
});

runtime.monitorInterval = window.setInterval(keepActiveTimerAuthoritative, 100);
window.addEventListener("beforeunload", () => {
    if (runtime.monitorInterval) window.clearInterval(runtime.monitorInterval);
    clearScheduledExpiry();
});

// Read any lock-screen skip/pause before restoring the native timer on launch.
void syncNativeRestTimerState().finally(() => {
    runtime.ready = true;
    keepActiveTimerAuthoritative();
});
window.addEventListener("levelup:native-rest-timer-synced", () => {
    const active = readActiveWorkout();
    const timer = active?.restTimer;
    if (timer?.timerId) {
        const key = `rest:${timer.timerId}`;
        if (runtime.nativeKey !== key) void reconcileNativeRestAlarms(key);
        runtime.nativeKey = key;
        runtime.nativeSignature = `${key}|${timer.status}|${timer.endAt || ""}|${timer.status === "paused" ? timer.remainingMs : ""}`;
    }
    keepActiveTimerAuthoritative();
});
}
