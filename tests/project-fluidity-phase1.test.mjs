import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("disabled nutrition overrides native tab display and uses four columns", () => {
    const css = read("css/ios-quick-log.css");
    assert.match(css, /html\[data-nutrition-enabled="false"\] \.bottom-nav\.ios-quick-log-nav-enabled\s*\{\s*grid-template-columns:repeat\(4,minmax\(0,1fr\)\)!important;/);
    assert.match(css, /html\[data-nutrition-enabled="false"\] \.bottom-nav\.ios-quick-log-nav-enabled > \.nav-btn\[data-page="energy"\]\s*\{\s*display:none!important;/);
    const nav = read("js/components/navbar.js");
    assert.match(nav, /levelup:app-features-updated", schedule/);
    assert.match(nav, /page === "energy" && document.documentElement.dataset.nutritionEnabled === "false"/);
    assert.doesNotMatch(nav, /void button.offsetWidth/);
});

test("icon scheduler deduplicates callbacks and preserves work queued during a flush", () => {
    const frames = [];
    const context = vm.createContext({ requestAnimationFrame: cb => frames.push(cb), console });
    vm.runInContext(read("js/core/icon-decoration-scheduler.js").replace("export function", "function"), context);
    const schedule = context.scheduleIconDecoration;
    const calls = [];
    const next = () => calls.push("next");
    const first = () => { calls.push("first"); schedule(next); };
    schedule(first);
    schedule(first);
    assert.equal(frames.length, 1);
    frames.shift()();
    assert.deepEqual(calls, ["first"]);
    assert.equal(frames.length, 1);
    frames.shift()();
    assert.deepEqual(calls, ["first", "next"]);
});
