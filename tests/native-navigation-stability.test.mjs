import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const router = readFileSync("js/core/router.js", "utf8");
const session = readFileSync("js/workouts/workout-session.js", "utf8");
const workoutMode = readFileSync("js/workouts/workout-mode.js", "utf8");
const styles = readFileSync("css/styles.css", "utf8");

test("route changes reset document scrolling before rendering", () => {
    const start = router.indexOf("const finishRouteChange = beginRouteChange(content)");
    const render = router.indexOf("switch (page)", start);
    assert.ok(start >= 0);
    assert.ok(render > start);
    assert.match(router, /root\.style\.scrollBehavior = "auto"/);
    assert.match(router, /window\.scrollTo\(\{ top: 0, left: 0, behavior: "auto" \}\)/);
    assert.match(router, /history\.scrollRestoration = "manual"/);
});

test("route replacement is hidden only during the synchronous render transaction", () => {
    assert.match(router, /classList\.add\("levelup-route-changing"\)/);
    assert.match(router, /finally \{\s*finishRouteChange\(routeDestination\);[\s\S]*?\}/s);
    assert.match(styles, /html\.levelup-route-changing #content\s*\{\s*visibility:hidden;/s);
    assert.match(styles, /#content\s*\{[^}]*overflow-anchor:none;/s);
});

test("the workout logger mounts directly in its final full-screen surface", () => {
    assert.match(workoutMode, /export function openWorkoutMode\(logger\)/);
    assert.match(session, /else \{\s*\/\/ Mount directly[\s\S]*?openWorkoutMode\(logger\);\s*\}/);
    assert.doesNotMatch(session, /logger\.scrollIntoView\(\{\s*behavior: "smooth"/s);
});

test("performance regression guards for repeated Progress visits", () => {
    const strength = readFileSync("js/progress/overall-strength-index.js", "utf8");
    const cardio = readFileSync("js/progress/cardio-analytics.js", "utf8");
    const recovery = readFileSync("js/progress/recovery-secondary-muscles.js", "utf8");
    const volume = readFileSync("js/progress/weekly-muscle-volume.js", "utf8");
    assert.match(strength, /if \(!strengthResizeBound\)/);
    assert.match(strength, /canvas\.closest\("\[hidden\]"\)/);
    assert.match(cardio, /if \(!cardioGlobalListenersBound\)/);
    assert.match(recovery, /list\.__levelUpRecoveryMarkup !== markup/);
    assert.match(recovery, /node\.textContent !== text/);
    assert.match(volume, /volumeBoundNodes\.has\(node\)/);
});

test("Weight first paint uses the range-aware graph, not the legacy canvas", () => {
    const ui = readFileSync("js/progress/progress-ui.js", "utf8");
    const trend = readFileSync("js/progress/weight-trend-chart.js", "utf8");
    const tracker = readFileSync("js/progress/weight-tracker.js", "utf8");
    assert.ok(ui.includes('id="weight-chart" hidden'));
    assert.ok(router.includes('["Weight trend first paint", enhanceWeightChart]'));
    assert.ok(tracker.includes('canvas.hidden || canvas.closest(".progress-page")'));
    assert.ok(trend.indexOf("if (canvas.__levelUpWeightDrawKey === key) return;") < trend.indexOf("const trendSeries = calculateTrendWeightSeries(entries);", trend.indexOf("export function enhanceWeightChart")));
    assert.ok(!trend.includes("window.setTimeout(schedule, 220)"));
});
test("Weight and workout navigation avoid hidden work and dispose route listeners", () => {
    const chart = readFileSync("js/progress/weight-chart-carousel-v3.js", "utf8");
    const landing = readFileSync("js/workouts/workout-landing-live.js", "utf8");
    const history = readFileSync("js/progress/weight-visible-trend-sync-v2.js", "utf8");
    assert.ok(chart.includes('card.dataset.weightGraphView !== "carbs"'));
    assert.ok(chart.includes("resizeObserver?.disconnect()"));
    assert.ok(router.includes("disposeWeightCarbsChartV3();"));
    assert.ok(landing.includes("const queuedLandingRatings = new WeakSet()"));
    assert.ok(landing.includes("requestIdleCallback(run"));
    assert.ok(history.includes("historyMetrics.clear()"));
});

test("exercise viewport uses adaptive axes and preserves extrema in dense histories", async () => {
    const {exerciseAxis} = await import("../js/progress/exercise-chart-viewport.js");
    for (const values of [[80,82.5,85],[1000,12345,90000],[0,0],[.1,.2]]) {
        const scale=exerciseAxis(values);
        assert.ok(scale.min<=Math.min(...values));
        assert.ok(scale.max>=Math.max(...values));
        assert.ok(scale.ticks.length<=6);
    }
    const chart=readFileSync("js/progress/exercise-chart-viewport.js","utf8");
    assert.ok(chart.includes("requestAnimationFrame"));
    assert.ok(chart.includes("touchmove"));
    assert.ok(chart.includes("resize?.disconnect()"));
});

test("machine comparison uses independent baselines and supports declines", async () => {
    const {exerciseAxis, normalizedSeries}=await import("../js/progress/exercise-chart-viewport.js");
    const points=normalizedSeries([{group:"a",value:100},{group:"b",value:50},{group:"a",value:80},{group:"b",value:60}]);
    assert.ok(Math.abs(points[2].value+20)<1e-8);
    assert.ok(Math.abs(points[3].value-20)<1e-8);
    assert.equal(points[0].value,0);
    assert.equal(points[1].value,0);
    const scale=exerciseAxis(points.map(p=>p.value));
    assert.ok(scale.min<=-20 && scale.max>=20);
    assert.ok(scale.ticks.length<=6);
    const chart=readFileSync("js/progress/exercise-chart-viewport.js","utf8");
    assert.ok(chart.includes('.training-analytics-range-control{display:none!important}'));
});

test("routine details reset the native app scrollport before showing details", () => {
    const details=readFileSync("js/workouts/workout-plan-details.js","utf8");
    const landing=readFileSync("js/workouts/workout-landing-live.js","utf8");
    assert.ok(details.includes('if (app) app.scrollTop = 0;'));
    assert.ok(details.includes('app.scrollTop = returnScroll'));
    assert.ok(landing.includes('landing.__planReturnScroll = document.getElementById("app")?.scrollTop'));
});
