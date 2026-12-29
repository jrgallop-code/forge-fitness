// A local write-ahead receipt for a cloud upload. Never include this journal
// in a backup, transfer it to another device, or use it as an authentication token.
export const BACKUP_UPLOAD_JOURNAL_KEY = "level_up_cloud_pending_uploads";
const ACCOUNT_KEY = "level_up_cloud_account";
const LAST_SYNC_KEY = "level_up_cloud_last_sync";
const AUTO_STATE_KEY = "level_up_cloud_auto_backup_state";
const MAX_ATTEMPTS = 8;

export function backupAccountId(storage = localStorage) {
    try {
        const id = JSON.parse(storage.getItem(ACCOUNT_KEY) || "null")?.id;
        return typeof id === "string" && id ? id : null;
    } catch { return null; }
}

function readAttempts(storage) {
    try {
        const value = JSON.parse(storage.getItem(BACKUP_UPLOAD_JOURNAL_KEY) || "[]");
        return Array.isArray(value) ? value.filter(a => a && typeof a.id === "string").slice(-MAX_ATTEMPTS) : [];
    } catch { return []; }
}

export async function backupFingerprint(backup) {
    const normalizedData = { ...backup.data };
    delete normalizedData[ACCOUNT_KEY];
    delete normalizedData[LAST_SYNC_KEY];
    delete normalizedData[AUTO_STATE_KEY];
    delete normalizedData[BACKUP_UPLOAD_JOURNAL_KEY];
    const keys = Object.keys(normalizedData).sort();
    const normalized = { ...backup, exportedAt: null, storageKeyCount: keys.length, coverage: { ...backup.coverage, localStorage: { ...backup.coverage?.localStorage, keys, keyCount: keys.length } }, summary: { ...backup.summary, savedSections: keys.length }, data: normalizedData };
    delete normalized.uploadAttemptId;
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(normalized)));
    return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

// Save the receipt before dispatching PUT. The server stores the supplied
// snapshot unchanged and still enforces expectedVersion atomically.
export function prepareBackupUpload({ backup, expectedVersion, accountId, fingerprint }, storage = localStorage) {
    if (!accountId) return null; // Legacy sessions without a verified local account marker retain the old safe behavior.
    if (expectedVersion !== null && (!Number.isSafeInteger(expectedVersion) || expectedVersion < 1)) throw new Error("Invalid backup version.");
    if (typeof fingerprint !== "string" || !/^[a-f0-9]{64}$/.test(fingerprint)) throw new Error("Invalid backup fingerprint.");
    const id = [...crypto.getRandomValues(new Uint8Array(16))].map(byte => byte.toString(16).padStart(2,"0")).join("");
    const attempt = { id, accountId, nextVersion: (expectedVersion ?? 0) + 1, fingerprint };
    const attempts = [...readAttempts(storage), attempt].slice(-MAX_ATTEMPTS);
    // If persistence fails, do not upload without the recovery receipt.
    storage.setItem(BACKUP_UPLOAD_JOURNAL_KEY, JSON.stringify(attempts));
    backup.uploadAttemptId = id;
    return attempt;
}

export function verifyPendingBackup({ saved, accountId, fingerprint }, storage = localStorage) {
    if (!accountId || !saved?.backup?.uploadAttemptId || !Number.isSafeInteger(Number(saved.version))) return null;
    return readAttempts(storage).find(a => a.accountId === accountId &&
        a.id === saved.backup.uploadAttemptId && a.nextVersion === Number(saved.version) &&
        a.fingerprint === fingerprint) || null;
}

export function forgetBackupUpload(attempt, storage = localStorage) {
    if (!attempt) return;
    const rest = readAttempts(storage).filter(a => a.id !== attempt.id);
    if (rest.length) storage.setItem(BACKUP_UPLOAD_JOURNAL_KEY, JSON.stringify(rest));
    else storage.removeItem(BACKUP_UPLOAD_JOURNAL_KEY);
}

export function invalidateBackupUploadJournal(storage = localStorage) {
    storage.removeItem(BACKUP_UPLOAD_JOURNAL_KEY);
}
