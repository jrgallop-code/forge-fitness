import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const bridge = await readFile(new URL("../js/core/native-capabilities.js", import.meta.url), "utf8");
const authority = await readFile(new URL("../js/workouts/rest-timer-authority.js", import.meta.url), "utf8");
const logger = await readFile(new URL("../js/workouts/workout-session.js", import.meta.url), "utf8");
const native = await readFile(new URL("../ios/App/App/LevelUpTimerPlugin.swift", import.meta.url), "utf8");
const store = await readFile(new URL("../ios/App/App/LevelUpTimerAttributes.swift", import.meta.url), "utf8");
const activeKey = "level_up_active_workout";
const moduleURL = src => "data:text/javascript;base64," + Buffer.from(src).toString("base64");
const defer = () => { let resolve; const promise = new Promise(r => resolve = r); return { promise, resolve }; };

test("skipping a rest during an in-flight iOS schedule removes the old native alarm before the next rest", async () => {
    const storage = new Map();
    const pending = new Set(["gym:unrelated"]);
    const events = [];
    const begun = defer(), released = defer();
    globalThis.localStorage = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };
    globalThis.document = { readyState: "loading", addEventListener() {}, documentElement: { dataset: {} } };
    globalThis.CustomEvent = class { constructor(type, options) { this.type = type; this.detail = options?.detail; } };
    globalThis.window = { dispatchEvent() {}, Capacitor: { isNativePlatform: () => true, Plugins: {
        LevelUpTimer: {
            checkPermissions: async () => ({ display: "granted" }),
            schedule: async ({ key }) => {
                events.push("schedule:" + key);
                if (key === "rest:old") { begun.resolve(); await released.promise; }
                pending.add(key);
                return { scheduled: true, liveActivity: true };
            },
            cancel: async ({ key }) => { events.push("cancel:" + key); pending.delete(key); },
            reconcileRest: async ({ keepKey }) => {
                for (const key of pending) if (key.startsWith("rest:") && key !== keepKey) pending.delete(key);
            }
        }
    }}};
    const api = await import(moduleURL(bridge));
    const endAt = new Date(Date.now() + 120000).toISOString();
    const save = id => localStorage.setItem(activeKey, JSON.stringify({
        id: "session", status: "in_progress", restTimer: id ? { timerId: id, status: "running", endAt } : null
    }));
    const schedule = id => api.scheduleNativeAlarm({ key: "rest:" + id, title: "Rest", body: "Next set", at: endAt, kind: "rest" });
    save("old");
    const old = schedule("old");
    await begun.promise;
    save(null);
    const cancel = api.cancelNativeAlarm("rest:old");
    const cleanup = api.reconcileNativeRestAlarms();
    save("new");
    const next = schedule("new");
    released.resolve();
    await Promise.all([old, cancel, cleanup, next]);
    assert.deepEqual([...pending].sort(), ["gym:unrelated", "rest:new"]);
    assert.ok(events.indexOf("cancel:rest:old") < events.indexOf("schedule:rest:new"));
    // Cleanup also handles a native alarm whose web timer ID was lost.
    pending.add("rest:orphan");
    save(null);
    await api.reconcileNativeRestAlarms();
    assert.deepEqual([...pending], ["gym:unrelated"]);
});

test("delayed logger saves preserve the canonical timer, and a cleared workout cannot be resurrected", () => {
    const body = logger.match(/const persist = \(\) => \{[\s\S]*?\n    \};/)[0];
    let latest = { id: "active", restTimer: null };
    const stale = { id: "active", restTimer: { timerId: "old" }, exercises: [] };
    let saved = null;
    const bind = new Function("session", "getActiveWorkout", "saveActiveWorkout", "isCircuit",
        "let draftTimer = null; const editingSessionId = null; " + body + " return persist;");
    const persist = bind(stale, () => latest, value => saved = structuredClone(value), () => false);
    persist();
    assert.equal(saved.restTimer, null);
    latest = null;
    saved = null;
    persist();
    assert.equal(saved, null);
});

test("rest cancellation reconciles native alarms; native cancellation waits for Live Activity cleanup", () => {
    assert.match(authority, /window\.__levelUpRestTimerAuthorityRuntime/);
    assert.match(authority, /syncNativeLifecycle\(null\)/);
    assert.match(authority, /reconcileNativeRestAlarms/);
    assert.match(native, /@objc func reconcileRest/);
    assert.match(native, /hasPrefix\("level-up\.timer\.rest:"\)/);
    assert.match(native, /removeDeliveredNotifications/);
    assert.match(native, /await LevelUpTimerStateStore\.endActivities\(timerID: key\)/);
    assert.match(store, /latest\?\.status == "skipped"/);
});
