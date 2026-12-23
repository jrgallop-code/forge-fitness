const isNative = () => Boolean(typeof window !== "undefined" && window.Capacitor?.isNativePlatform?.());
const plugin = name => window.Capacitor?.Plugins?.[name] || null;
// Cache-busted module imports must share one native operation queue per timer.
const alarmOperations = typeof window === "undefined" ? new Map() : (window.__levelUpNativeAlarmOperations ??= new Map());
function enqueueAlarmOperation(key, operation) {
    // Serialize replacement, cancellation and cleanup across all rest identities.
    // Other timer types retain their independent queues.
    key = String(key).startsWith("rest:") ? "rest:" : key;
    const previous = alarmOperations.get(key) || Promise.resolve();
    const next = previous.catch(() => {}).then(operation);
    alarmOperations.set(key, next);
    const cleanup = () => { if (alarmOperations.get(key) === next) alarmOperations.delete(key); };
    next.then(cleanup, cleanup);
    return next;
}

export async function shareNativeJsonFile({ content, filename }) {
    const exporter = plugin("LevelUpFileExport");
    if (!isNative() || !exporter?.shareJson) return null;

    const result = await exporter.shareJson({
        content: String(content || ""),
        filename: String(filename || "level-up-backup.json")
    });

    return {
        completed: result?.completed === true,
        cancelled: result?.cancelled === true
    };
}

export async function shareNativePdfFile({ html, filename }) {
    const exporter = plugin("LevelUpFileExport");
    if (!isNative() || !exporter?.sharePdf) return null;

    const result = await exporter.sharePdf({
        html: String(html || ""),
        filename: String(filename || "level-up-monthly-report.pdf")
    });

    return {
        completed: result?.completed === true,
        cancelled: result?.cancelled === true
    };
}

export async function shareNativeImageFile({ imageData, filename }) {
    const exporter = plugin("LevelUpFileExport");
    if (!isNative() || !exporter?.shareImage) return null;

    const result = await exporter.shareImage({
        imageData: String(imageData || ""),
        filename: String(filename || "level-up-summary.png")
    });

    return {
        completed: result?.completed === true,
        cancelled: result?.cancelled === true
    };
}
const HOME_ICON_KEY = "level_up_home_icon";
const HOME_ICON_IDS = new Set(["level-up", "arctic", "pure", "ocean", "midnight", "slate", "pulse", "elevate-gradient"]);

function selectedHomeIcon() {
    const saved = String(localStorage.getItem(HOME_ICON_KEY) || "level-up").toLowerCase();
    return HOME_ICON_IDS.has(saved) ? saved : "level-up";
}

function liveActivityAppearance() {
    const theme = String(document.documentElement.dataset.theme || "level-up").toLowerCase();
    return HOME_ICON_IDS.has(theme) ? theme : selectedHomeIcon();
}

function nativeTimerContext(context = {}) {
    return {
        workoutName: String(context.workoutName || "Workout"),
        exerciseName: String(context.exerciseName || ""),
        setNumber: Math.max(0, Math.round(Number(context.setNumber) || 0)),
        targetReps: String(context.targetReps || ""),
        previousPerformance: String(context.previousPerformance || "")
    };
}

export function nativeNotificationId(value) {
    let hash = 2166136261;
    for (const character of String(value || "level-up")) {
        hash ^= character.charCodeAt(0);
        hash = Math.imul(hash, 16777619);
    }
    return Math.max(1, Math.abs(hash | 0) % 2147483000);
}

export async function hapticImpact(style = "MEDIUM") {
    if (!isNative()) return;
    try { await plugin("Haptics")?.impact?.({ style: String(style).toUpperCase() }); } catch {}
}

export async function hapticNotification(type = "SUCCESS") {
    if (!isNative()) return;
    try { await plugin("Haptics")?.notification?.({ type: String(type).toUpperCase() }); } catch {}
}

export async function requestNativeAlarmPermission() {
    const nativeTimer = plugin("LevelUpTimer");
    const notifications = nativeTimer || plugin("LocalNotifications");
    if (!isNative() || !notifications) return false;
    try {
        const current = await notifications.checkPermissions();
        if (current?.display === "granted") return true;
        const result = await notifications.requestPermissions();
        return result?.display === "granted";
    }
    catch { return false; }
}

export async function nativeAlarmPermission() {
    const notifications = plugin("LevelUpTimer") || plugin("LocalNotifications");
    if (!isNative() || !notifications) return "unsupported";
    try { return (await notifications.checkPermissions())?.display || "prompt"; }
    catch { return "prompt"; }
}

function restAlarmStillCurrent(key, at) {
    if (!String(key).startsWith("rest:")) return true;
    try {
        const active = JSON.parse(localStorage.getItem("level_up_active_workout") || "null");
        return active?.status === "in_progress" && active.restTimer?.timerId && key === `rest:${active.restTimer.timerId}` && active.restTimer.status === "running" && (at == null || Date.parse(active.restTimer.endAt) === new Date(at).getTime());
    } catch { return false; }
}

function restAlarmWasReplaced(key) {
    if (!String(key).startsWith("rest:")) return false;
    try {
        const active = JSON.parse(localStorage.getItem("level_up_active_workout") || "null");
        return active?.status !== "in_progress" || !active.restTimer?.timerId || key !== `rest:${active.restTimer.timerId}`;
    } catch { return true; }
}

export function scheduleNativeAlarm(options) {
    return enqueueAlarmOperation(options.key, () => scheduleNativeAlarmNow(options));
}

async function scheduleNativeAlarmNow({ key, title, body, at, extra = {}, kind = "timer", context = {}, notification = true, liveActivityTitle = title, liveActivityDetail = body }) {
    const nativeTimer = plugin("LevelUpTimer");
    const notifications = plugin("LocalNotifications");
    if (!isNative() || (!nativeTimer && !notifications)) return false;
    if (!restAlarmStillCurrent(key, at)) return false;
    const when = at instanceof Date ? at : new Date(at);
    if (!Number.isFinite(when.getTime()) || when.getTime() <= Date.now()) return false;

    // A local Live Activity does not require notification permission. Always
    // call the native timer bridge when it is available; the bridge schedules
    // the audible alert only when notifications are authorized and starts the
    // Lock Screen activity independently.
    if (nativeTimer?.schedule) {
        let permission = await nativeAlarmPermission();
        if (permission === "prompt") {
            permission = await requestNativeAlarmPermission() ? "granted" : "denied";
        }
        try {
            const theme = document.documentElement.dataset.theme || "level-up";
            const payload = {
                key, title, body, at: when.getTime(),
                type: extra?.type || "levelup:timer-complete",
                kind,
                notificationEnabled: notification !== false,
                liveActivityTitle,
                liveActivityDetail,
                theme,
                icon: liveActivityAppearance(),
                ...nativeTimerContext(context)
            };
            if (!restAlarmStillCurrent(key, at)) return false;
            let result = await nativeTimer.schedule(payload);
            if (restAlarmWasReplaced(key)) {
                await cancelNativeAlarmNow(key);
                return false;
            }
            if (result?.liveActivity !== true && !/disabled in iOS Settings/i.test(String(result?.liveActivityError || ""))) {
                await new Promise(resolve => setTimeout(resolve, 350));
                if (!restAlarmStillCurrent(key, at)) return false;
                const retry = await nativeTimer.schedule(payload);
                if (restAlarmWasReplaced(key)) {
                    await cancelNativeAlarmNow(key);
                    return false;
                }
                if (retry?.liveActivity === true || retry?.scheduled === true) result = retry;
            }
            window.dispatchEvent(new CustomEvent("levelup:native-timer-scheduled", { detail: result || {} }));
            return result?.scheduled === true;
        }
        catch { return false; }
    }

    let permission = await nativeAlarmPermission();
    if (permission === "prompt") {
        permission = await requestNativeAlarmPermission() ? "granted" : "denied";
    }
    if (permission !== "granted") return false;
    const id = nativeNotificationId(key);
    try {
        await notifications.cancel({ notifications: [{ id }] });
        if (!restAlarmStillCurrent(key, at)) return false;
        await notifications.schedule({ notifications: [{
            id,
            title,
            body,
            schedule: { at: when, allowWhileIdle: true },
            sound: "level-up-alarm.wav",
            extra: { ...extra, key }
        }] });
        if (restAlarmWasReplaced(key)) {
            await cancelNativeAlarmNow(key);
            return false;
        }
        return true;
    }
    catch { return false; }
}

export function updateNativeAlarm(options) {
    return enqueueAlarmOperation(options.key, () => updateNativeAlarmNow(options));
}

async function updateNativeAlarmNow({ key, status, endAt = null, remainingMs = 0, context = {} }) {
    const nativeTimer = plugin("LevelUpTimer");
    if (!isNative() || !nativeTimer?.update || !key) return false;
    const end = endAt ? new Date(endAt) : null;
    try {
        const result = await nativeTimer.update({
            key,
            status: String(status || "running"),
            endAt: end && Number.isFinite(end.getTime()) ? end.getTime() : null,
            remainingSeconds: Math.max(0, Math.ceil(Number(remainingMs) / 1000)),
            ...nativeTimerContext(context)
        });
        return result?.updated === true;
    }
    catch { return false; }
}

export function finishNativeAlarm(key) {
    return enqueueAlarmOperation(key, () => finishNativeAlarmNow(key));
}

async function finishNativeAlarmNow(key) {
    const nativeTimer = plugin("LevelUpTimer");
    if (!isNative() || !nativeTimer?.finish || !key) return false;
    try {
        const result = await nativeTimer.finish({ key });
        return result?.finished === true;
    }
    catch { return false; }
}

export function syncNativeRestTimerState() {
    // A foreground read cannot race an outstanding rest update or cancellation.
    return enqueueAlarmOperation("rest:", syncNativeRestTimerStateNow);
}
async function syncNativeRestTimerStateNow() {
    const nativeTimer = plugin("LevelUpTimer");
    if (!isNative() || !nativeTimer?.getState) return false;
    let active;
    try { active = JSON.parse(localStorage.getItem("level_up_active_workout") || "null"); }
    catch { return false; }
    const timer = active?.status === "in_progress" ? active.restTimer : null;
    if (!timer?.timerId) return false;

    try {
        const state = await nativeTimer.getState({ key: `rest:${timer.timerId}` });
        if (!state?.found) return false;
        // Never resurrect a cancelled timer or overwrite newer workout edits.
        const latest = JSON.parse(localStorage.getItem("level_up_active_workout") || "null");
        if (latest?.status !== "in_progress" || latest.id !== active.id || latest.restTimer?.timerId !== timer.timerId || JSON.stringify(latest.restTimer) !== JSON.stringify(timer)) return false;
        active = latest;
        const currentTimer = active.restTimer;
        if (state.status === "skipped" || state.status === "cancelled") {
            active.restTimer = null;
        } else {
            currentTimer.status = state.status === "finished" ? "finished" : state.status;
            currentTimer.remainingMs = Math.max(0, Number(state.remainingSeconds) || 0) * 1000;
            currentTimer.endAt = currentTimer.status === "running" && Number.isFinite(Number(state.endAt))
                ? new Date(Number(state.endAt)).toISOString()
                : null;
            currentTimer.notified = currentTimer.status === "finished";
        }
        active.updatedAt = new Date().toISOString();
        localStorage.setItem("level_up_active_workout", JSON.stringify(active));
        window.dispatchEvent(new CustomEvent("levelup:native-rest-timer-synced", { detail: state }));
        return true;
    }
    catch { return false; }
}

// Query native pending/delivered notifications, stored timers and Live Activities.
export function reconcileNativeRestAlarms(keepKey = null) {
    return enqueueAlarmOperation("rest:", async () => {
        const nativeTimer = plugin("LevelUpTimer");
        if (!isNative() || !nativeTimer?.reconcileRest) return;
        // Re-read canonical state when the queued cleanup executes: never
        // delete a replacement countdown created after the cleanup was requested.
        let currentKey = keepKey;
        try {
            const active = JSON.parse(localStorage.getItem("level_up_active_workout") || "null");
            currentKey = active?.status === "in_progress" && active.restTimer?.timerId
                ? `rest:${active.restTimer.timerId}` : null;
        } catch {}
        try { await nativeTimer.reconcileRest({ keepKey: currentKey || "" }); } catch {}
    });
}

export function cancelNativeAlarm(key) {
    return enqueueAlarmOperation(key, () => cancelNativeAlarmNow(key));
}

async function cancelNativeAlarmNow(key) {
    const nativeTimer = plugin("LevelUpTimer");
    const notifications = plugin("LocalNotifications");
    if (!isNative() || (!nativeTimer && !notifications)) return;
    if (nativeTimer?.cancel) {
        try { await nativeTimer.cancel({ key }); } catch {}
        // Remove a legacy fallback notification for this key as well.
    }
    try { await notifications?.cancel?.({ notifications: [{ id: nativeNotificationId(key) }] }); } catch {}
    try { await notifications?.removeDeliveredNotifications?.({ notifications: [{ id: nativeNotificationId(key) }] }); } catch {}
}

function bindNativeTouchFeedback() {
    if (!isNative() || window.__levelUpNativeTouchFeedbackBound) return;
    window.__levelUpNativeTouchFeedbackBound = true;
    document.addEventListener("click", event => {
        // Navigation uses synthetic clicks to reveal tabs; only real taps get touch feedback.
        if (!event.isTrusted) return;
        const control = event.target.closest("button, [role='button'], .nav-btn");
        if (!control || control.disabled) return;
        const strong = control.matches(".complete-set-btn,.complete-warmup-btn,.primary-btn,.level-up-email-submit");
        void hapticImpact(strong ? "MEDIUM" : "LIGHT");
    }, { passive: true });
    try {
        const appPlugin = plugin("App");
        void appPlugin?.addListener?.("appUrlOpen", event => {
            try {
                const url = new URL(event?.url || "");
                if (url.protocol === "leveluphypertrophy:" && url.hostname === "gym" && url.pathname === "/tools") {
                    void import("./ios-gym-tools.js?v=gym-tools-1").then(module => module.openGymTools());
                    return;
                }
                if (url.protocol === "leveluphypertrophy:" && url.hostname === "workout") {
                    void import("../workouts/workout-session.js?v=native-navigation-stability-1").then(module => module.openActiveWorkout());
                    return;
                }
                if (url.protocol !== "leveluphypertrophy:" || url.hostname !== "timer" || url.pathname !== "/dismiss") return;
                const key = url.searchParams.get("key");
                if (key) {
                    try {
                        const active = JSON.parse(localStorage.getItem("level_up_active_workout") || "null");
                        if (active?.restTimer?.timerId && key === `rest:${active.restTimer.timerId}`) {
                            active.restTimer = null;
                            localStorage.setItem("level_up_active_workout", JSON.stringify(active));
                            window.dispatchEvent(new CustomEvent("levelup:rest-timer-dismissed"));
                        }
                    } catch {}
                    void cancelNativeAlarm(key);
                }
            }
            catch {}
        });
        void appPlugin?.addListener?.("appStateChange", event => {
            if (event?.isActive) void syncNativeRestTimerState();
        });
        void plugin("LocalNotifications")?.addListener?.("localNotificationActionPerformed", event => {
            const detail = event?.notification?.extra || {};
            window.dispatchEvent(new CustomEvent("levelup:native-alarm-opened", { detail }));
        });
    }
    catch {}

    window.addEventListener("pageshow", () => void syncNativeRestTimerState());
    window.addEventListener("focus", () => void syncNativeRestTimerState());
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) void syncNativeRestTimerState();
    });
    void syncNativeRestTimerState();
}

if (typeof document === "undefined") { /* Native bridge is inactive outside the app. */ }
else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindNativeTouchFeedback, { once: true });
else bindNativeTouchFeedback();

// Holds are elapsed stopwatches: no deadline, notification, or countdown alarm.
export async function startNativeHoldTimer({ key, startedAt, exerciseName, setNumber }) {
    if (!isNative() || !plugin("LevelUpTimer")?.startHold) return;
    try {
        await plugin("LevelUpTimer").startHold({ key, startedAt, exerciseName, setNumber,
            theme: liveActivityAppearance(), icon: selectedHomeIcon() });
    } catch {}
}
