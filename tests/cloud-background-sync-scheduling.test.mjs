import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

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

test("backup recovers when a renewed cloud token is observed", () => {
    assert.match(source, /function recoverSessionIfChanged\(\)/);
    assert.match(source, /currentToken === rejectedSessionToken/);
});

test("transient errors automatically request a bounded retry", () => {
    assert.match(source, /scheduleRetryAfterFailure\(\)/);
    assert.match(source, /pendingRetryDelayMs \?\? 1_000/);
});

test("remote versions require matching contents or a verified pending upload receipt", () => {
    assert.match(source, /remoteFingerprint === fingerprint/);
    assert.match(source, /verifyPendingBackup\(\{ saved, accountId, fingerprint: remoteFingerprint \}\)/);
    assert.match(source, /if \(pending \|\| remoteFingerprint === fingerprint\)/);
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

test("a retained workout logger cannot prevent automatic backups indefinitely", () => {
    assert.match(source, /logger\.getClientRects\(\)\.length > 0/);
    assert.match(source, /Date\.now\(\) - loggerDeferredAt < 60_000/);
});

test("authentication failures are rechecked without bypassing server authentication", () => {
    assert.match(source, /currentToken === rejectedSessionToken && Date\.now\(\) < authRetryAt/);
    assert.match(source, /authRetryAt = Date\.now\(\) \+ AUTH_RECHECK_MS/);
    assert.match(source, /error\.sessionToken !== getSession\(\)\?\.token/);
});

test("snapshot hangs release the automatic backup and uploads have more time", () => {
    assert.match(source, /withSnapshotDeadline\(createBackupSnapshot\(\), 60_000\)/);
    assert.match(source, /Promise\.race/);
    assert.match(source, /method === "PUT" \? 90_000 : 45_000/);
});

test("same-session authentication retry respects cooldown then resumes automatically", () => {
    const helper = source.slice(source.indexOf("function recoverSessionIfChanged()"), source.indexOf("function scheduleRetryAfterFailure()"));
    let now = 1000, scheduled = [];
    const context = vm.createContext({authBlocked:true, rejectedSessionToken:"persisted", authRetryAt:301000, retryDelayMs:10000, Date:{now:()=>now}, getSession:()=>({token:"persisted"}), scheduleBackup:d=>scheduled.push(d)});
    vm.runInContext(helper+"\nrecoverSessionIfChanged()", context);
    assert.equal(context.authBlocked,true);
    now=301000;
    vm.runInContext("recoverSessionIfChanged()",context);
    assert.equal(context.authBlocked,false);
    assert.deepEqual(scheduled,[750]);
});

test("a logger hidden in the DOM does not defer backups", () => {
    const helper=source.slice(source.indexOf("function workoutLoggerVisible()"),source.indexOf("function scheduleBackup("));
    const logger={closest:()=>null,getClientRects:()=>[]};
    const ctx=vm.createContext({document:{visibilityState:"visible",querySelector:()=>logger},window:{getComputedStyle:()=>({visibility:"visible"})}});
    assert.equal(vm.runInContext(helper+"\nworkoutLoggerVisible()",ctx),false);
    logger.getClientRects=()=>[{}];
    assert.equal(vm.runInContext("workoutLoggerVisible()",ctx),true);
});
