import { BACKUP_UPLOAD_JOURNAL_KEY, backupAccountId, backupFingerprint, prepareBackupUpload, verifyPendingBackup, forgetBackupUpload } from "./backup-upload-journal.js?v=1";
import {
    createBackupSnapshot,
    verifyBackupSnapshot
} from "../core/backup-manager.js?v=backup-complete-7";
import { analyticsAllowed } from "../privacy/analytics-consent.js?v=app-review-privacy-1";
import { analyticsRuntimeContext } from "../analytics/runtime-context.js?v=platform-analytics-1";

const API_URL = "https://api.leveluphypertrophy.com";
const SESSION_KEY = "level_up_cloud_session";
const ACCOUNT_KEY = "level_up_cloud_account";
const LAST_SYNC_KEY = "level_up_cloud_last_sync";
const AUTO_STATE_KEY = "level_up_cloud_auto_backup_state";
const RECOVERY_PARAMETER = "local-recovery";
const ACTIVITY_INTERVAL_MS = 15 * 60 * 1000;
const BACKUP_CHECK_INTERVAL_MS = 2 * 60 * 1000;
const BACKUP_DEBOUNCE_MS = 3 * 1000;
const CRITICAL_BACKUP_DELAY_MS = 350;

// Allow the native WebView to settle before serializing the entire local history.
const nativeStartupNotBefore = Date.now() + (window.Capacitor?.isNativePlatform?.() ? 8000 : 0);
let lastProgressScrollAt = 0;
let scrollDeferralStarted = 0;
let backupTimer = null;
let backupDueAt = 0;
let backupInFlight = false;
let backupRequestedWhileInFlight = false;
let syncStarted = false;
let authBlocked = false;
let rejectedSessionToken = null;
let authRetryAt = 0;
const AUTH_RECHECK_MS = 5 * 60 * 1000;
let loggerDeferredAt = 0;
let retryDelayMs = 5_000;
const MAX_RETRY_DELAY_MS = 5 * 60 * 1000;

function initializeCloudBackgroundSync() {
    window.addEventListener("levelup:cloud-session-started", () => {
        authBlocked = false;
        rejectedSessionToken = null;
        authRetryAt = 0;
        startCloudBackgroundSync();
    });
    window.addEventListener("levelup:analytics-consent-changed", event => {
        if (event.detail?.allowed) void recordActivity();
    });
    if (!isRecoveryLaunch() && getSession()) startCloudBackgroundSync();
}

// Observe actual persisted changes, not just UI interactions. Never observe
// sync bookkeeping, otherwise a successful backup triggers another backup.
const NON_TRIGGER_KEYS = new Set([SESSION_KEY, ACCOUNT_KEY, LAST_SYNC_KEY, AUTO_STATE_KEY, BACKUP_UPLOAD_JOURNAL_KEY, "level_up_local_data_owner", "setItem"]);
function installStorageBackupTriggers() {
    const proto = Storage.prototype;
    const originalSet = proto.setItem;
    const originalRemove = proto.removeItem;
    const changed = key => {
        if (NON_TRIGGER_KEYS.has(key)) return;
        if (!syncStarted) startCloudBackgroundSync();
        scheduleBackup(key === 'level_up_active_workout' ? 15000 : CRITICAL_BACKUP_DELAY_MS);
    };
    proto.setItem = function(key, value) {
        const watched = this === localStorage && !NON_TRIGGER_KEYS.has(String(key));
        const before = watched ? this.getItem(key) : null;
        const result = originalSet.apply(this, arguments);
        if (watched && before !== this.getItem(key)) changed(String(key));
        return result;
    };
    proto.removeItem = function(key) {
        const watched = this === localStorage && !NON_TRIGGER_KEYS.has(String(key));
        const existed = watched && this.getItem(key) !== null;
        const result = originalRemove.apply(this, arguments);
        if (existed) changed(String(key));
        return result;
    };
    window.addEventListener("storage", event => {
        if (event.storageArea === localStorage && event.key && event.oldValue !== event.newValue) changed(event.key);
    });
}

initializeCloudBackgroundSync();
installStorageBackupTriggers();

function startCloudBackgroundSync() {
    if (authBlocked || isRecoveryLaunch() || !getSession()) return;
    if (syncStarted) {
        scheduleBackup(1_000);
        return;
    }
    syncStarted = true;

    void recordActivity();
    scheduleBackup(5_000);

    window.setInterval(() => void recordActivity(), ACTIVITY_INTERVAL_MS);
    window.setInterval(() => {
        recoverSessionIfChanged();
        scheduleBackup(0);
    }, BACKUP_CHECK_INTERVAL_MS);
    window.addEventListener("online", () => {
        recoverSessionIfChanged();
        void recordActivity();
        scheduleBackup(750);
    });
    window.addEventListener("levelup:cloud-sync-complete", () => {
        authBlocked = false;
        rejectedSessionToken = null;
        authRetryAt = 0;
        retryDelayMs = 5_000;
        pendingRetryDelayMs = null;
        scheduleBackup(0);
    });
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            recoverSessionIfChanged();
            void recordActivity();
            scheduleBackup(1_000);
        }
        else {
            // iOS can suspend the WebView before a zero-delay timer gets a chance
            // to run, so begin the upload immediately while the app still has CPU.
            void runAutomaticBackup();
        }
    });
    window.addEventListener("pagehide", () => {
        void runAutomaticBackup();
    });

    [
        "levelup:workout-completed",
        "levelup:food-log-updated",
        "levelup:nutrition-updated",
        "levelup:nutrition-phase-updated",
        "levelup:weight-updated",
        "levelup:measurements-updated",
        "levelup:sleep-updated",
        "levelup:workout-library-changed",
        "levelup:shared-workout-imported",
        "levelup:body-composition-updated"
    ].forEach(name => window.addEventListener(name, () => scheduleBackup(CRITICAL_BACKUP_DELAY_MS)));

    window.addEventListener("levelup:weight-updated", () => void reportWeightPresence());
    window.addEventListener("online", () => void reportWeightPresence());
    void reportWeightPresence();
    bindNativeLifecycleBackup();
    // Navigation and scrolling are read-only. Keep explicit data-change
    // backups and periodic checks, without snapshotting on every Progress tap.
    const progressActive = () => !!document.querySelector("#content > .progress-page");
    // The full snapshot serializes local history. Avoid starting that work
    // during active interaction on any native page, not only Progress.
    const noteInteraction = () => { lastProgressScrollAt = Date.now(); };
    window.addEventListener("scroll", noteInteraction, { passive: true, capture: true });
    window.addEventListener("pointerdown", noteInteraction, { passive: true, capture: true });
    window.addEventListener("touchmove", noteInteraction, { passive: true, capture: true });
    document.addEventListener("change", event => {
        if (event.target.closest?.("#workout-session-logger")) return;
        if (!progressActive() || event.target.closest?.("form")) scheduleBackup(BACKUP_DEBOUNCE_MS);
    }, true);
    // Read-only button taps do not warrant a full backup. Persisted writes,
    // explicit data-change events, form changes and lifecycle checks still do.
}

function bindNativeLifecycleBackup() {
    try {
        const appPlugin = window.Capacitor?.Plugins?.App;
        if (!appPlugin?.addListener) return;
        void appPlugin.addListener("appStateChange", event => {
            if (event?.isActive) {
                recoverSessionIfChanged();
                void recordActivity();
                scheduleBackup(750);
            }
            else {
                // Start the request immediately before iOS freezes the WebView.
                void runAutomaticBackup();
            }
        });
    }
    catch (error) {
        console.warn("Native backup lifecycle listener was unavailable:", error?.message || error);
    }
}

function workoutLoggerVisible() {
    const logger = document.querySelector("#workout-session-logger");
    return document.visibilityState === "visible" && !!logger &&
        !logger.closest("[hidden], [aria-hidden='true']") &&
        logger.getClientRects().length > 0 &&
        window.getComputedStyle(logger).visibility !== "hidden";
}
function scheduleBackup(delay) {
    recoverSessionIfChanged();
    if (authBlocked || isRecoveryLaunch() || isLocalDataSandbox() || !getSession() || !navigator.onLine) return;
    const dueAt = Math.max(Date.now() + Math.max(0, Number(delay) || 0), document.visibilityState === "visible" ? nativeStartupNotBefore : 0);
    if (backupInFlight) {
        backupRequestedWhileInFlight = true;
        return;
    }
    // A generic click/change must never postpone an earlier nutrition or workout save.
    if (backupTimer && backupDueAt && backupDueAt <= dueAt) return;
    window.clearTimeout(backupTimer);
    backupDueAt = dueAt;
    backupTimer = window.setTimeout(() => {
        backupTimer = null;
        backupDueAt = 0;
        const now = Date.now();
        if (document.visibilityState === "visible" &&
            now - lastProgressScrollAt < 900) {
            if (!scrollDeferralStarted) scrollDeferralStarted = now;
            if (now - scrollDeferralStarted < 15000) {
                scheduleBackup(950);
                return;
            }
        }
        scrollDeferralStarted = 0;
        void runAutomaticBackup();
    }, Math.max(0, dueAt - Date.now()));
}

async function reportWeightPresence() {
    if (authBlocked || isRecoveryLaunch() || isLocalDataSandbox() || !getSession() || !navigator.onLine) return;
    try {
        const now = new Date();
        const today = [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"), String(now.getDate()).padStart(2,"0")].join("-");
        const entries = JSON.parse(localStorage.getItem("forge_weight_entries") || "[]");
        if (!Array.isArray(entries) || !entries.some(row => row?.date === today)) return;
        const permission = await api("/v1/engagement/consent");
        if (permission.allowed === true) await api("/v1/engagement", { method:"POST", body:{kind:"weight"} });
    } catch { /* Retry on next launch or weight update. */ }
}

async function recordActivity() {
    if (!analyticsAllowed() || authBlocked || isRecoveryLaunch() || !navigator.onLine || !getSession()) return;
    try {
        await api("/v1/activity", { method: "POST", body: await analyticsRuntimeContext() });
    }
    catch (error) {
        if (error.status === 401) scheduleBackup(0);
        else console.warn("Level Up activity update was deferred:", error.message);
    }
}

async function runAutomaticBackup() {
    // First-launch authentication may already have saved a verified session
    // while it restores cloud data. Never upload a partially restored device.
    if (document.getElementById?.("level-up-login-gate")) { scheduleBackup(5000); return; }
    recoverSessionIfChanged();
    if (backupInFlight) {
        backupRequestedWhileInFlight = true;
        return;
    }
    if (authBlocked || isRecoveryLaunch() || isLocalDataSandbox() || !navigator.onLine || !getSession()) return;
    if (workoutLoggerVisible()) {
        // Keep normal logger interaction responsive, but never indefinitely defer
        // persisted fitness data because a logger remains mounted.
        if (!loggerDeferredAt) loggerDeferredAt = Date.now();
        if (Date.now() - loggerDeferredAt < 60_000) { scheduleBackup(15000); return; }
    }
    loggerDeferredAt = 0;
    backupInFlight = true;
    const sessionToken = getSession()?.token;
    const accountId = backupAccountId();
    const sameSession = () => getSession()?.token === sessionToken && backupAccountId() === accountId;
    const retryIfSessionChanged = () => { if (sameSession() && !isLocalDataSandbox()) return false; scheduleBackup(750); return true; };

    try {
        if (isLocalDataSandbox()) return;
        const backup = await withSnapshotDeadline(createBackupSnapshot(), 60_000);
        if (isLocalDataSandbox()) return;
        verifyBackupSnapshot(backup);
        const fingerprint = await backupFingerprint(backup);
        if (retryIfSessionChanged()) return;
        const summary = backupSafetySummary(backup);
        let state = readJson(AUTO_STATE_KEY) || {};
        const meta = await api("/v1/backup/meta");
        if (retryIfSessionChanged()) return;
        const remote = meta.backup;
        state = readJson(AUTO_STATE_KEY) || {};
        let completedSync = readJson(LAST_SYNC_KEY);

        if (canAdoptCompletedSync(completedSync, state, remote)) {
            const saved = await api("/v1/backup");
            if (retryIfSessionChanged()) return;
            if (Number(saved.version) !== Number(remote.version)) {
                scheduleBackup(0);
                return;
            }
            verifyBackupSnapshot(saved.backup);
            const savedFingerprint = await backupFingerprint(saved.backup);
            if (retryIfSessionChanged()) return;
            const latest = readJson(LAST_SYNC_KEY);
            if (latest?.completedAt !== completedSync?.completedAt || latest?.version !== completedSync?.version) {
                scheduleBackup(0);
                return;
            }
            state = saveAutoState({
                version: Number(saved.version),
                fingerprint: savedFingerprint,
                summary: backupSafetySummary(saved.backup),
                updatedAt: remote.updated_at,
                completedAt: completedSync.completedAt,
                status: "synced"
            });
        }

        if (remote && state.fingerprint === fingerprint && Number(state.version) === Number(remote.version)) {
            if (state.status !== "synced") saveAutoState({ ...state, status: "synced" });
            return;
        }

        if (remote && Number(state.version || 0) !== Number(remote.version)) {
            // The server may have committed this device's previous PUT even if
            // iOS suspended the WebView before we received the response.
            const saved = await api("/v1/backup");
            if (retryIfSessionChanged()) return;
            if (Number(saved.version) !== Number(remote.version)) {
                // Another write occurred between metadata and the snapshot read.
                scheduleBackup(0);
                return;
            }
            verifyBackupSnapshot(saved.backup);
            const remoteFingerprint = await backupFingerprint(saved.backup);
            if (retryIfSessionChanged()) return;
            const pending = verifyPendingBackup({ saved, accountId, fingerprint: remoteFingerprint });
            // A restore or manual sync while the request was in flight must win.
            const latest = readJson(LAST_SYNC_KEY);
            if (latest?.completedAt !== completedSync?.completedAt || latest?.version !== completedSync?.version) {
                scheduleBackup(0);
                return;
            }
            if (pending || remoteFingerprint === fingerprint) {
                const completedAt = new Date().toISOString();
                completedSync = {
                    direction: pending ? "automatic-upload-recovered" : "matching-cloud-backup",
                    updatedAt: saved.updatedAt || remote.updated_at,
                    version: Number(saved.version),
                    completedAt
                };
                localStorage.setItem(LAST_SYNC_KEY, JSON.stringify(completedSync));
                state = saveAutoState({
                    version: completedSync.version,
                    fingerprint: remoteFingerprint,
                    summary: backupSafetySummary(saved.backup),
                    updatedAt: completedSync.updatedAt,
                    completedAt,
                    status: "synced"
                });
                // Only forget the receipt after the known version is recorded.
                forgetBackupUpload(pending);
                retryDelayMs = 5_000;
                if (remoteFingerprint === fingerprint) return;
                // We have proved the previous upload was ours; continue using
                // its version as the baseline and upload the newer local data.
            } else {
                saveAutoState({
                    ...state,
                    status: "newer-cloud-backup",
                    remoteVersion: Number(remote.version),
                    checkedAt: new Date().toISOString()
                });
                console.info("Automatic backup paused because a newer cloud version could not be attributed to this device.");
                return;
            }
        }

        const localSafety = assessLocalDataReduction(state.summary, summary);
        if (localSafety.blocked) {
            saveAutoState({
                ...state,
                status: "safety-blocked",
                safety: localSafety,
                checkedAt: new Date().toISOString()
            });
            console.warn("Automatic backup paused because local history changed unexpectedly.", localSafety);
            return;
        }

        if (retryIfSessionChanged()) return;
        const latestSync = readJson(LAST_SYNC_KEY);
        if (latestSync?.completedAt !== completedSync?.completedAt || latestSync?.version !== completedSync?.version) {
            scheduleBackup(0);
            return;
        }
        const expectedVersion = remote ? Number(remote.version) : null;
        const attempt = prepareBackupUpload({ backup, expectedVersion, accountId, fingerprint });
        const result = await api("/v1/backup", {
            method: "PUT",
            body: {
                backup,
                expectedVersion,
                uploadMode: "automatic"
            }
        });

        if (retryIfSessionChanged()) return;
        // Do not let an older PUT response replace a newer manual sync marker.
        const afterUploadSync = readJson(LAST_SYNC_KEY);
        if (afterUploadSync?.completedAt !== completedSync?.completedAt || afterUploadSync?.version !== completedSync?.version) {
            scheduleBackup(0);
            return;
        }
        if (Number(result.version) !== (expectedVersion ?? 0) + 1) throw new Error("Backup confirmation was incomplete; verifying on retry.");
        const completedAt = new Date().toISOString();
        localStorage.setItem(LAST_SYNC_KEY, JSON.stringify({
            direction: "automatic-upload",
            updatedAt: result.updatedAt,
            version: result.version,
            completedAt
        }));
        retryDelayMs = 5_000;
        saveAutoState({
            version: Number(result.version),
            fingerprint,
            summary,
            updatedAt: result.updatedAt,
            completedAt,
            status: "synced"
        });
        forgetBackupUpload(attempt);
    }
    catch (error) {
        if (retryIfSessionChanged()) return;
        if (error.status === 401) {
            // A late response for an old session must not block the new one.
            if (error.sessionToken && error.sessionToken !== getSession()?.token) scheduleBackup(750);
            else markAuthenticationRequired();
        }
        else if (error.code === "backup_safety_block") {
            saveAutoState({
                ...readJson(AUTO_STATE_KEY),
                status: "safety-blocked",
                safety: error.payload?.safety || null,
                remoteVersion: error.payload?.currentVersion || null,
                checkedAt: new Date().toISOString()
            });
            console.warn("Level Up cloud rejected a potentially destructive backup.", error.payload?.safety || error.message);
        }
        else if (error.status === 409) {
            // A 409 is not proof of a different device. Verify the saved receipt first.
            scheduleBackup(0);
            saveAutoState({
                ...readJson(AUTO_STATE_KEY),
                status: "retry-pending",
                checkedAt: new Date().toISOString()
            });
        }
        else {
            saveAutoState({
                ...readJson(AUTO_STATE_KEY),
                status: "retry-pending",
                checkedAt: new Date().toISOString()
            });
            console.warn("Level Up automatic backup was deferred:", error.message);
            scheduleRetryAfterFailure();
        }
    }
    finally {
        backupInFlight = false;
        if (backupRequestedWhileInFlight) {
            backupRequestedWhileInFlight = false;
            const delay = pendingRetryDelayMs ?? 1_000;
            pendingRetryDelayMs = null;
            scheduleBackup(delay);
        }
    }
}

function canAdoptCompletedSync(completedSync, state, remote) {
    if (!completedSync?.version || !remote?.version) return false;
    if (Number(completedSync.version) !== Number(remote.version)) return false;
    const completedAt = Date.parse(completedSync.completedAt || 0);
    const stateAt = Date.parse(state.completedAt || state.updatedAt || 0);
    return Number.isFinite(completedAt) && (
        !Number.isFinite(stateAt) ||
        completedAt > stateAt ||
        (completedAt === stateAt && !state.fingerprint)
    );
}

function assessLocalDataReduction(previous, current) {
    if (!previous || !current) return { blocked: false, reasons: [] };
    const reasons = [];
    compareCount(reasons, "completed workouts", previous.completedWorkouts, current.completedWorkouts, 3, 0.70);
    compareCount(reasons, "weigh-ins", previous.weighIns, current.weighIns, 5, 0.70);
    compareCount(reasons, "food-log days", previous.foodLogDays, current.foodLogDays, 5, 0.70);
    compareCount(reasons, "measurements", previous.measurements, current.measurements, 3, 0.70);
    compareCount(reasons, "sleep entries", previous.sleepEntries, current.sleepEntries, 5, 0.70);
    if (previous.workoutPlans >= 1 && current.workoutPlans === 0) reasons.push("workout plans dropped to zero");

    const previousHistory = majorHistoryCount(previous);
    const currentHistory = majorHistoryCount(current);
    const severeHistoryCollapse = previousHistory >= 10 && currentHistory <= Math.max(2, Math.floor(previousHistory * 0.25));
    if (severeHistoryCollapse) reasons.push("major history collapsed to 25% or less");

    const sectionCollapse = previous.savedSections >= 20 && current.savedSections < Math.ceil(previous.savedSections * 0.65);
    if (sectionCollapse) reasons.push("saved app sections dropped by more than 35%");

    const countCollapseReasons = reasons.filter(reason => (
        reason.includes("completed workouts") ||
        reason.includes("weigh-ins") ||
        reason.includes("food-log days") ||
        reason.includes("measurements") ||
        reason.includes("sleep entries") ||
        reason.includes("workout plans")
    )).length;

    return {
        blocked: severeHistoryCollapse || countCollapseReasons >= 2 || (countCollapseReasons >= 1 && sectionCollapse),
        reasons,
        previous,
        current
    };
}

function compareCount(reasons, label, previous, current, minimumPrevious, retainedFraction) {
    if (Number(previous) < minimumPrevious) return;
    if (Number(current) < Math.ceil(Number(previous) * retainedFraction)) {
        reasons.push(`${label} dropped from ${previous} to ${current}`);
    }
}

function backupSafetySummary(backup) {
    const data = backup?.data || {};
    return {
        savedSections: Object.keys(data).filter(key => ![SESSION_KEY, AUTO_STATE_KEY].includes(key)).length,
        completedWorkouts: arrayLength(data.forge_workout_sessions),
        weighIns: arrayLength(data.forge_weight_entries),
        workoutPlans: arrayLength(data.forge_workout_plans),
        foodLogDays: countFoodLogDays(data.level_up_food_log_v1),
        measurements: arrayLength(data.level_up_body_measurements),
        sleepEntries: arrayLength(data.level_up_sleep_entries),
        nutritionPhases: arrayLength(data.level_up_nutrition_phases)
    };
}

function majorHistoryCount(summary) {
    return Number(summary.completedWorkouts || 0) +
        Number(summary.weighIns || 0) +
        Number(summary.foodLogDays || 0) +
        Number(summary.measurements || 0) +
        Number(summary.sleepEntries || 0);
}

function arrayLength(value) {
    return Array.isArray(value) ? value.length : 0;
}

function countFoodLogDays(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return 0;
    return Object.values(value).filter(day => hasLoggedFood(day)).length;
}

function hasLoggedFood(day) {
    if (Array.isArray(day)) return day.length > 0;
    if (!day || typeof day !== "object") return false;
    return Object.values(day).some(value => {
        if (Array.isArray(value)) return value.length > 0;
        if (value && typeof value === "object") return Object.keys(value).length > 0;
        return Boolean(value);
    });
}

async function withSnapshotDeadline(snapshot, ms) {
    let timer;
    try {
        return await Promise.race([snapshot, new Promise((_, reject) => {
            timer = window.setTimeout(() => reject(new Error("Backup snapshot timed out; retrying.")), ms);
        })]);
    } finally {
        window.clearTimeout(timer);
    }
}

async function api(path, { method = "GET", body } = {}) {
    const token = getSession()?.token;
    if (!token) throw Object.assign(new Error("Sign in required."), { status: 401 });
    const response = await fetch(`${API_URL}${path}`, {
        method,
        signal: AbortSignal.timeout(method === "PUT" ? 90_000 : 45_000),
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        },
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    let payload = {};
    try { payload = await response.json(); } catch {}
    if (!response.ok) {
        throw Object.assign(new Error(payload.error || "Cloud request failed."), {
            status: response.status,
            sessionToken: token,
            code: payload.code || "",
            payload
        });
    }
    return payload;
}

function getSession() {
    const session = readJson(SESSION_KEY);
    if (!session?.token) return null;
    return session;
}

function isRecoveryLaunch() {
    return new URLSearchParams(window.location.search).get(RECOVERY_PARAMETER) === "1";
}

function isLocalDataSandbox() {
    return document.documentElement.dataset.localDataSandbox === "true";
}

function recoverSessionIfChanged() {
    if (!authBlocked) return;
    const currentToken = getSession()?.token || null;
    if (!currentToken) return;
    // A temporary 401 may occur even though a persistent session is still
    // valid. Recheck the exact same token at a bounded interval; the server
    // remains the authority and a revoked token can never upload.
    if (currentToken === rejectedSessionToken && Date.now() < authRetryAt) return;
    authBlocked = false;
    rejectedSessionToken = null;
    authRetryAt = 0;
    retryDelayMs = 5_000;
    scheduleBackup(750);
}

function scheduleRetryAfterFailure() {
    const delay = retryDelayMs;
    retryDelayMs = Math.min(MAX_RETRY_DELAY_MS, retryDelayMs * 2);
    backupRequestedWhileInFlight = true;
    pendingRetryDelayMs = delay;
}

let pendingRetryDelayMs = null;

function markAuthenticationRequired() {
    rejectedSessionToken = getSession()?.token || null;
    authBlocked = true;
    authRetryAt = Date.now() + AUTH_RECHECK_MS;
    window.clearTimeout(backupTimer);
    backupTimer = null;
    backupDueAt = 0;
    saveAutoState({
        ...readJson(AUTO_STATE_KEY),
        status: "auth-required",
        checkedAt: new Date().toISOString()
    });
    console.warn("Level Up cloud authentication needs attention. Local fitness data was left untouched.");
}

function saveAutoState(state) {
    localStorage.setItem(AUTO_STATE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent("levelup:cloud-backup-state-changed", { detail: state }));
    return state;
}

function readJson(key) {
    try { return JSON.parse(localStorage.getItem(key) || "null"); }
    catch { return null; }
}

