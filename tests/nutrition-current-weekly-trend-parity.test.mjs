import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { calculateDisplayWeightTrend, calculateVisibleWeightTrend, normalizeWeightEntries } from "../js/core/weight-trend.js";

const source = await readFile(new URL("../js/nutrition/calories-full-adjustment-display.js", import.meta.url), "utf8");
const compact = await readFile(new URL("../js/progress/weight-progress-compact.js", import.meta.url), "utf8");
const fallback = await readFile(new URL("../js/nutrition/calorie-goals-live-fix.js", import.meta.url), "utf8");
const carousel = await readFile(new URL("../js/progress/weight-progress-current-trend.js", import.meta.url), "utf8");

function renderCard(weights, metrics) {
    const label = { textContent: "Actual Since Start" };
    const value = { textContent: "" };
    const status = { textContent: "" };
    const cell = { querySelector: selector => selector === "span" ? label : value };
    const card = { querySelector: selector => selector === ".nutrition-current-phase-grid" ? { children: [cell] } : status };
    const context = {
        calculateDisplayWeightTrend, calculateVisibleWeightTrend, normalizeWeightEntries,
        WEIGHT_KEY: "forge_weight_entries",
        localStorage: { getItem: () => JSON.stringify(weights) },
        document: { getElementById: () => card }, metrics, label, value
    };
    const functions = ["formatRate", "setText", "getVisibleTrend", "syncCurrentPhaseCard"].map(name => {
        const match = source.match(new RegExp("^function " + name + "\\([^]*?^}", "m"));
        assert.ok(match, name);
        return match[0];
    }).join("\n");
    runInNewContext(functions + "\nsyncCurrentPhaseCard(metrics);", context);
    return { label: label.textContent, value: value.textContent };
}

function dateOffset(days) {
    const day = new Date();
    day.setDate(day.getDate() + days);
    return [day.getFullYear(), String(day.getMonth() + 1).padStart(2, "0"), String(day.getDate()).padStart(2, "0")].join("-");
}

test("all current-rate display paths use the visible trend rather than raw regression", () => {
    for (const text of [source, compact, fallback, carousel]) {
        assert.match(text, /calculateVisibleWeightTrend\(/);
        assert.doesNotMatch(text, /calculateDisplayWeightTrend/);
    }
});

test("Goals card matches the smoothed carousel for noisy weigh-ins and ignores future entries", () => {
    const weights = [70, 71, 70, 72, 71, 70, 73, 71, 74].map((weight, index) => ({ date: dateOffset(-20 + index * 2), weight }));
    weights.push({ date: dateOffset(3), weight: 200 });
    const expected = calculateVisibleWeightTrend(weights);
    const raw = calculateDisplayWeightTrend(weights);
    assert.ok(Number.isFinite(expected.weeklyChange));
    assert.notEqual(expected.weeklyChange.toFixed(2), raw.weeklyChange.toFixed(2));
    const formatted = (expected.weeklyChange > 0 ? "+" : expected.weeklyChange < 0 ? "−" : "") + Math.abs(expected.weeklyChange).toFixed(2) + " lb/week";
    assert.deepEqual(renderCard(weights, { status: "ON TRACK", actualRateLbPerWeek: raw.weeklyChange }), { label: "Current Weekly Trend", value: formatted });
});

test("insufficient trend data never falls back to an obsolete rate or fake zero", () => {
    const weights = [{ date: dateOffset(-4), weight: 70 }, { date: dateOffset(0), weight: 71 }];
    assert.equal(calculateVisibleWeightTrend(weights).weeklyChange, null);
    assert.equal(renderCard(weights, { status: "ON TRACK", actualRateLbPerWeek: 0.7 }).value, "Need more data");
    assert.equal(renderCard(weights, { status: "ON TRACK", actualRateLbPerWeek: null }).value, "Need more data");
});

test("future simulation retains its own rate", () => {
    assert.equal(renderCard([], { isFutureTest: true, actualRateLbPerWeek: 0.3, status: "ON TRACK" }).value, "+0.30 lb/week");
});
