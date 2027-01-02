import {reportBasic} from "../privacy/basic-engagement.js";
import { BACKUP_UPLOAD_JOURNAL_KEY, backupAccountId, backupFingerprint, prepareBackupUpload, verifyPendingBackup, forgetBackupUpload } from "./backup-upload-journal.js?v=1";
import {
    createBackupSnapshot,
    verifyBackupSnapshot
} from "../core/backup-manager.js?v=backup-complete-7";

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

let backupTimer = null;
let backupDueAt = 0;
let backupInFlight = false;
let backupRequestedWhileInFlight = false;
let syncStarted = false;
let authBlocked = false;
let rejectedSessionToken = null;
let retryDelayMs = 5_000;
const MAX_RETRY_DELAY_MS = 5 * 60 * 1000;

function initializeCloudBackgroundSync() {
    window.addEventListener("levelup:cloud-session-started", () => {
        authBlocked = false;
        rejectedSessionToken = null;
        startCloudBackgroundSync();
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
        scheduleBackup(CRITICAL_BACKUP_DELAY_MS);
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

    // Report only the presence of a saved weigh-in; server enforces explicit permission.
    window.addEventListener("levelup:weight-updated", () => {
        if (authBlocked || isRecoveryLaunch() || isLocalDataSandbox() || !getSession() || !navigator.onLine) return;
        // Deletion and backdated edits also emit this event; only report if today exists.
        try {
            const date = new Date();
            const today = [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
            const entries = JSON.parse(localStorage.getItem("forge_weight_entries") || "[]");
            if (Array.isArray(entries) && entries.some(row => row?.date === today)) {
                void api("/v1/engagement", { method: "POST", body: { kind: "weight" } }).catch(() => {});
            }
        } catch {}
    });
    bindNativeLifecycleBackup();
    document.addEventListener("change", () => scheduleBackup(BACKUP_DEBOUNCE_MS), true);
    document.addEventListener("click", event => {
        if (event.target.closest?.("button,[data-page]")) scheduleBackup(BACKUP_DEBOUNCE_MS);
    }, true);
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

function scheduleBackup(delay) {
    recoverSessionIfChanged();
    if (authBlocked || isRecoveryLaunch() || isLocalDataSandbox() || !getSession() || !navigator.onLine) return;
    const dueAt = Date.now() + Math.max(0, Number(delay) || 0);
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
        void runAutomaticBackup();
    }, Math.max(0, dueAt - Date.now()));
}

async function recordActivity() {
    if (authBlocked || isRecoveryLaunch() || !navigator.onLine || !getSession()) return;
    try {
        await reportBasic("active");
    }
    catch (error) {
        if (error.status === 401) scheduleBackup(0);
        else console.warn("Level Up activity update was deferred:", error.message);
    }
}

async function runAutomaticBackup() {
    recoverSessionIfChanged();
    if (backupInFlight) {
        backupRequestedWhileInFlight = true;
        return;
    }
    if (authBlocked || isRecoveryLaunch() || isLocalDataSandbox() || !navigator.onLine || !getSession()) return;
    backupInFlight = true;
    const sessionToken = getSession()?.token;
    const accountId = backupAccountId();
    const sameSession = () => getSession()?.token === sessionToken && backupAccountId() === accountId;
    const retryIfSessionChanged = () => { if (sameSession() && !isLocalDataSandbox()) return false; scheduleBackup(750); return true; };

    try {
        if (isLocalDataSandbox()) return;
        const backup = await createBackupSnapshot();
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
            markAuthenticationRequired();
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

async function api(path, { method = "GET", body } = {}) {
    const token = getSession()?.token;
    if (!token) throw Object.assign(new Error("Sign in required."), { status: 401 });
    const response = await fetch(`${API_URL}${path}`, {
        method,
        signal: AbortSignal.timeout(30_000),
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
    if (!currentToken || currentToken === rejectedSessionToken) return;
    authBlocked = false;
    rejectedSessionToken = null;
    retryDelayMs = 5_000;
    scheduleBackup(750);
}

function scheduleRetryAfterFailure() {
    const delay = retryDelayMs;
    retryDelayMs = Math.min(MAX_RETRY_DELAY_MS, retryDelayMs * 2);
    // The retry must be scheduled after the current upload releases its lock.
    backupRequestedWhileInFlight = true;
    pendingRetryDelayMs = delay;
}

let pendingRetryDelayMs = null;

function markAuthenticationRequired() {
    rejectedSessionToken = getSession()?.token || null;
    authBlocked = true;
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
