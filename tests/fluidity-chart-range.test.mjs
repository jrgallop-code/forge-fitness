import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("expenditure timeframe changes retain the existing page and chart", () => {
    const stats = read("js/nutrition/calorie-stats.js");
    const start = stats.indexOf('panel.querySelectorAll("[data-tdee-chart-range]").forEach(button');
    assert.ok(start >= 0);
    const handler = stats.slice(start, stats.indexOf('panel.querySelectorAll("[data-calorie-meal-column]")', start));
    assert.doesNotMatch(handler, /renderStats\(panel\)|innerHTML/);
    assert.match(handler, /aria-pressed/);
    assert.match(handler, /levelup:tdee-range-changed/);
});

test("energy charts share a cache and avoid unconditional canvas allocation", () => {
    for (const file of ["tdee-live-daily-expenditure", "tdee-calorie-expenditure-carousel", "tdee-energy-balance-summary"]) {
        assert.match(read("js/nutrition/" + file + ".js"), /energy-balance-state\.js\?v=adaptive-flux-2/);
    }
    assert.match(read("js/progress/analytics-chart-zoom.js"), /if \(canvas.width !== pixelWidth\)/);
    assert.match(read("js/nutrition/tdee-expenditure-swipe-card.js"), /if \(scrollFrame\) return/);
});
