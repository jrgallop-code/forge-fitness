import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { calculateGoalTimeline, getActiveGoalTimeline } from "../js/core/goal-timeline.js";

const dashboard = await readFile(new URL("../js/dashboard/dashboard-goal-timeline.js", import.meta.url), "utf8");
const styles = await readFile(new URL("../css/goal-timeline.css", import.meta.url), "utf8");
const serviceWorker = await readFile(new URL("../service-worker.js", import.meta.url), "utf8");
const index = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("goal timeline uses remaining weight divided by the actual weekly rate, not the original target", () => {
    const timeline = calculateGoalTimeline({
        startWeight: 180,
        currentWeight: 182.4,
        goalWeight: 190,
        selectedRateLbPerWeek: 0.25,
        actualRateLbPerWeek: 0.5,
        today: new Date("2026-09-12T12:00:00")
    });

    assert.equal(timeline.status, "scheduled");
    assert.equal(timeline.weeks, 16);
    assert.equal(timeline.estimatedDate, "2026-12-28");
    assert.equal(Math.round(timeline.percent), 24);
    assert.ok(Math.abs(timeline.remainingLb - 7.6) < 0.0001);
});

test("goal timeline handles fat loss, maintenance, reached goals, and a mismatched rate", () => {
    const cut = calculateGoalTimeline({ startWeight: 200, currentWeight: 195, goalWeight: 180, selectedRateLbPerWeek: -0.5, actualRateLbPerWeek: -0.5 });
    const maintenance = calculateGoalTimeline({ startWeight: 180, currentWeight: 181, goalWeight: 190, selectedRateLbPerWeek: 0.5, actualRateLbPerWeek: 0 });
    const reached = calculateGoalTimeline({ startWeight: 200, currentWeight: 179.9, goalWeight: 180, selectedRateLbPerWeek: -0.5, actualRateLbPerWeek: -0.5 });
    const mismatch = calculateGoalTimeline({ startWeight: 180, currentWeight: 182, goalWeight: 190, selectedRateLbPerWeek: 0.25, actualRateLbPerWeek: -0.25 });
    const missingRate = calculateGoalTimeline({ startWeight: 180, currentWeight: 182, goalWeight: 190, selectedRateLbPerWeek: 0.5 });

    assert.equal(cut.status, "scheduled");
    assert.equal(cut.weeks, 30);
    assert.equal(maintenance.status, "maintenance");
    assert.equal(maintenance.estimatedDate, null);
    assert.equal(reached.status, "reached");
    assert.equal(reached.percent, 100);
    assert.equal(mismatch.status, "wrong_direction");
    assert.equal(missingRate.status, "rate_missing");
});

test("goal timeline stays inside See More and opens one detailed view", () => {
    assert.doesNotMatch(dashboard, /dashboard-goal-timeline-card/);
    assert.doesNotMatch(dashboard, /weight-goal-timeline-strip/);
    assert.match(dashboard, /goalTimelinePreviewMarkup/);
    assert.match(dashboard, /data-goal-timeline-open/);
    assert.match(dashboard, /Estimated goal date/);
    assert.match(dashboard, /Original target pace/);
    assert.match(dashboard, /Current trend/);
    assert.match(dashboard, /Trend-based estimate/);
    assert.match(dashboard, /Plateaus, water-weight changes, missed targets/);
    assert.match(dashboard, /data-goal-timeline-edit/);
    assert.match(styles, /\.goal-timeline-screen/);
    assert.match(styles, /z-index:\s*31050/);
    assert.match(styles, /bottom:\s*calc\(12px \+ env\(safe-area-inset-bottom\)\)/);
});

test("the PWA preloads and cache-busts goal timeline assets", () => {
    assert.match(serviceWorker, /pwa-actual-goal-projection-20261222-1/);
    assert.match(serviceWorker, /dashboard-goal-timeline\.js\?v=goal-timeline-2/);
    assert.match(serviceWorker, /goal-timeline\.css\?v=goal-timeline-2/);
    assert.match(index, /dashboard-command-center\.css\?v=goal-timeline-2/);
    assert.match(index, /dashboard-weight-trend-card\.js\?v=goal-timeline-2/);
});

test("screenshot numbers project from the current trend on December 22", () => {
    const model = calculateGoalTimeline({startWeight:160.1,currentWeight:170.4,goalWeight:175,selectedRateLbPerWeek:.5,actualRateLbPerWeek:.48,today:new Date("2026-12-22T12:00:00")});
    assert.equal(model.estimatedDate,"2027-02-28");
    assert.equal(model.projectionStartDate,"2026-12-22");
    assert.equal(model.projectionRateLbPerWeek,.48);
    assert.equal(model.selectedRateLbPerWeek,.5);
    assert.equal(calculateGoalTimeline({...model,actualRateStatus:"insufficient"}).estimatedDate,null);
});

test("active goal timeline shares the visible trend and ignores future weigh-ins", () => {
    const weights = Array.from({length:22},(_,i)=>({date:new Date(Date.UTC(2026,11,i+1)).toISOString().slice(0,10),weight:160+i*.08}));
    const data = {forge_weight_entries:JSON.stringify([...weights,{date:"2026-12-30",weight:300}]),level_up_nutrition_phases:JSON.stringify([{startDate:"2026-12-01",startWeight:160,goalWeight:175,targetWeeklyRate:.5}])};
    const storage={getItem:key=>data[key]??null};
    const model=getActiveGoalTimeline({storage,today:new Date("2026-12-22T12:00:00")});
    assert.equal(model.status,"scheduled");
    assert.equal(model.projectionRateLbPerWeek,model.actualRateLbPerWeek);
    assert.equal(model.trendSeries.at(-1).weight,model.currentWeight);
    assert.equal(model.trendSeries.at(-1).date,"2026-12-22");
});
test("all goal date surfaces use the same model and legacy sync cannot overwrite it",async()=>{
    for(const path of ["../js/dashboard/dashboard-goal-timeline.js","../js/progress/goal-trajectory-card.js","../js/core/current-goal.js","../js/nutrition/goal-projection.js","../js/nutrition/nutrition-phases-v2.js"]){
        assert.match(await readFile(new URL(path,import.meta.url),"utf8"),/getActiveGoalTimeline/);
    }
    assert.doesNotMatch(await readFile(new URL("../js/nutrition/manual-goal-sync.js",import.meta.url),"utf8"),/projection-date|projection-weeks|projection-weekly-rate/);
});
