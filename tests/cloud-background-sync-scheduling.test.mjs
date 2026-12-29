import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const source = fs.readFileSync("js/account/cloud-background-sync.js", "utf8");

test("an earlier backup cannot be postponed by later UI activity", () => {
    assert.match(source, /backupDueAt <= dueAt\) return/);
    assert.match(source, /const CRITICAL_BACKUP_DELAY_MS = 350/);
    assert.match(source, /"levelup:food-log-updated"/);
    assert.match(source, /"levelup:nutrition-updated"/);
    assert.match(source, /"levelup:weight-updated"/);
    assert.match(source, /"levelup:measurements-updated"/);
    assert.match(source, /"levelup:sleep-updated"/);
    assert.match(source, /scheduleBackup\(CRITICAL_BACKUP_DELAY_MS\)/);
});

test("changes made during an upload trigger a follow-up backup", () => {
    assert.match(source, /backupRequestedWhileInFlight = true/);
    assert.match(source, /if \(backupRequestedWhileInFlight\)/);
    assert.match(source, /scheduleBackup\(delay\)/);
});

test("backgrounding starts backup immediately instead of relying on a timer", () => {
    assert.match(source, /visibilitychange/);
    assert.match(source, /pagehide/);
    assert.match(source, /appStateChange/);
    assert.match(source, /else \{[\s\S]*void runAutomaticBackup\(\)/);
});

test("a renewed cloud session can resume automatic backups after a 401", () => {
    assert.match(source, /function recoverSessionIfChanged\(\)/);
    assert.match(source, /currentToken === rejectedSessionToken/);
    assert.match(source, /rejectedSessionToken = getSession\(\)\?\.token/);
    assert.match(source, /recoverSessionIfChanged\(\);/);
});

test("transient backup failures request an exponential-backoff retry", () => {
    assert.match(source, /scheduleRetryAfterFailure\(\);/);
    assert.match(source, /Math\.min\(MAX_RETRY_DELAY_MS, retryDelayMs \* 2\)/);
    assert.match(source, /pendingRetryDelayMs \?\? 1_000/);
});

test("remote versions require matching contents or a verified pending upload receipt", () => {
    assert.match(source, /remoteFingerprint === fingerprint/);
    assert.match(source, /verifyPendingBackup\(\{ saved, accountId, fingerprint: remoteFingerprint \}\)/);
    assert.match(source, /if \(pending \|\| remoteFingerprint === fingerprint\)/);
    assert.match(source, /status: "newer-cloud-backup"/);
    assert.match(source, /verifyBackupSnapshot\(saved\.backup\)/);
});


test("persistent writes trigger backup only after successful changed values", () => {
    assert.match(source, /Storage.prototype/);
    assert.match(source, /originalSet.apply\(this, arguments\)/);
    assert.match(source, /before !== this.getItem\(key\)/);
    assert.match(source, /originalRemove.apply\(this, arguments\)/);
    assert.match(source, /NON_TRIGGER_KEYS = new Set\(\[SESSION_KEY, ACCOUNT_KEY, LAST_SYNC_KEY, AUTO_STATE_KEY/);
});

test("manual success resumes blocked automatic sync", () => {
    assert.match(source, /"levelup:cloud-sync-complete", \(\) => \{\s*authBlocked = false;/);
    assert.match(source, /latestSync\?\.completedAt !== completedSync\?\.completedAt/);
});

test("activity endpoint does not disable backup authentication", () => {
    const activity = source.slice(source.indexOf("async function recordActivity()"), source.indexOf("async function runAutomaticBackup()"));
    assert.doesNotMatch(activity, /markAuthenticationRequired\(/);
});
