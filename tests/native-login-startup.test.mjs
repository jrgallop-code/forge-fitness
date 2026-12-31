import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

function mockNativeStore(loadStore, replaceStore) {
    globalThis.Storage = class {
        constructor() { this.entries = new Map(); }
        get length() { return this.entries.size; }
        key(index) { return [...this.entries.keys()][index] ?? null; }
        getItem(key) { return this.entries.get(key) ?? null; }
        setItem(key, value) { this.entries.set(String(key), String(value)); }
        removeItem(key) { this.entries.delete(key); }
        clear() { this.entries.clear(); }
    };
    globalThis.localStorage = new Storage();
    globalThis.window = {
        Capacitor: { getPlatform: () => "ios", Plugins: { LevelUpSQLiteStore: { loadStore, replaceStore } } },
        addEventListener() {}, dispatchEvent() {}, setTimeout, clearTimeout
    };
    globalThis.document = { documentElement: { dataset: {} }, addEventListener() {} };
    globalThis.__levelUpSQLiteStorageHooks = false;
}

test("startup restores data and resolves even if the mirror write never returns", async () => {
    let started = false;
    mockNativeStore(
        async () => ({ entries: { forge_workout_sessions: '[{"id":"saved"}]' }, count: 1 }),
        () => { started = true; return new Promise(() => {}); }
    );
    const { initializeNativeSQLiteStore } = await import("../js/core/native-sqlite-store.js?write-stall");
    const result = await initializeNativeSQLiteStore({ readTimeoutMs: 100 });
    assert.equal(result.restored, 1);
    assert.equal(started, true);
    assert.equal(document.documentElement.dataset.nativeSqlite, "ready");
    assert.match(localStorage.getItem("forge_workout_sessions"), /saved/);
});

test("a stalled native recovery read times out and cannot apply a late reply", async () => {
    let finish;
    let writes = 0;
    mockNativeStore(
        () => new Promise(resolve => { finish = resolve; }),
        async () => { writes++; return {}; }
    );
    const { initializeNativeSQLiteStore } = await import("../js/core/native-sqlite-store.js?read-stall");
    const result = await initializeNativeSQLiteStore({ readTimeoutMs: 20 });
    assert.match(result.error, /Saved device data could not be checked/);
    assert.equal(document.documentElement.dataset.nativeSqlite, "error");
    finish({ entries: { forge_workout_sessions: '[{"id":"late"}]' } });
    await Promise.resolve();
    assert.equal(localStorage.getItem("forge_workout_sessions"), null);
    assert.equal(writes, 0);
});

test("first launch exposes a safe loading surface and does not permit account changes before recovery", () => {
    const login = readFileSync("js/account/first-launch-login.js", "utf8");
    assert.match(login, /nativeLoginStorageState = isNativeIOS\(\) \? "checking" : "ready"/);
    assert.match(login, /function checkNativeLoginStorage\(\) \{[\s\S]*?initializeFirstLaunchLogin\(\);/);
    assert.match(login, /button\.disabled = !ready/);
    assert.match(login, /async function activateSession\(payload\) \{\s*requireNativeLoginStorageReady\(\)/);
    assert.match(login, /No data was erased/);
    assert.match(login, /nativeLoginReady\.then\(\(\) => handleNativeGoogleAuthReturn\(rawUrl\)\)/);
});


test("native recovery can be retried after a failed or stalled read without a reload", async () => {
    let reads=0;
    mockNativeStore(
        async () => { if (++reads===1) throw new Error("Bridge temporarily unavailable"); return {entries:{"forge_workout_sessions":"[{}]"},count:1}; },
        async () => ({count:1})
    );
    const { initializeNativeSQLiteStore } = await import("../js/core/native-sqlite-store.js?recovery-retry");
    assert.match((await initializeNativeSQLiteStore()).error,/Bridge temporarily unavailable/);
    const restored=await initializeNativeSQLiteStore();
    assert.equal(restored.restored,1);
    assert.equal(reads,2);
    assert.equal(document.documentElement.dataset.nativeSqlite,"ready");
});
