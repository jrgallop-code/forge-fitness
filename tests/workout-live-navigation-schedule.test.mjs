import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("manual build Back returns through the real close-builder control", async () => {
  const polish = await read("js/workouts/workout-landing-live-polish.js");
  assert.match(polish, /data-workout-live-create-action=\\"manual\\"/);
  assert.match(polish, /workoutLiveManualEntry/);
  assert.match(polish, /data-manual-back/);
  assert.match(polish, /#close-plan-builder-btn/);
  assert.match(polish, /queueMicrotask/);
});

test("Workout landing uses a single calendar icon, not a schedule card", async () => {
  const [landing, library, styles] = await Promise.all([
    read("js/workouts/workout-landing-live.js"),
    read("js/workouts/workout-library-separation.js"),
    read("css/workout-calendar.css")
  ]);
  assert.doesNotMatch(landing, /<section class="workout-live-schedule-section"/);
  assert.doesNotMatch(library, /data-routine-create-shortcut="schedule"/);
  assert.match(library, /data-workout-calendar-open/);
  assert.match(styles, /\.lu-workout-calendar-icon/);
});
test("Calendar month and week use distinct statuses and no rest cards", async () => {
  const [calendar, styles] = await Promise.all([
    read("js/workouts/workout-calendar.js"),read("css/workout-calendar.css")
  ]);
  assert.match(calendar, /lu-cal-month-marker/);
  assert.match(calendar, /lu-cal-agenda-day/);
  assert.doesNotMatch(calendar, /Recovery day|Rest day|<select\b/);
  assert.match(styles, /\.lu-cal-month-marker\.is-completed/);
  assert.match(styles, /var\(--accent-soft/);
});
test("Workout polish does not install a second navigation MutationObserver", async () => {
  const polish = await read("js/workouts/workout-landing-live-polish.js");
  assert.doesNotMatch(polish, /new MutationObserver/);
  assert.match(polish, /main Workout landing already owns surface navigation/);
});
test("All Plans yields back to the current filter before opening its picker", async () => {
  const polish = await read("js/workouts/workout-landing-live-polish.js");
  assert.match(polish, /data-workout-live-show-matches/);
  assert.match(polish, /data-workout-live-filter/);
  assert.match(polish, /showMatches\.click\(\)/);
  assert.match(polish, /requestAnimationFrame/);
  assert.match(polish, /event\.stopImmediatePropagation\(\)/);
});

test("Workout New Plan flows hide the fixed bottom navigation", async () => {
  const styles = await read("css/workout-landing-live-polish.css");
  assert.match(styles, /data-workout-live-sheet/);
  assert.match(styles, /data-smart-build-wizard/);
  assert.match(styles, /data-routine-import-wizard/);
  assert.match(styles, /#plan-builder/);
  assert.match(styles, /display:none!important/);
  assert.match(styles, /padding-bottom:calc\(72px \+ env\(safe-area-inset-bottom\)\)/);
});

test("saved user plans restore a compact delete action", async () => {
  const [polish, styles, workouts] = await Promise.all([
    read("js/workouts/workout-landing-live-polish.js"),
    read("css/workout-landing-live-polish.css"),
    read("js/workouts/workouts.js")
  ]);
  assert.match(polish, /data-workout-live-delete-saved-plan/);
  assert.match(polish, /Delete saved workout plan/);
  assert.match(polish, /deleteSavedPlanFromLiveCard/);
  assert.match(polish, /delete plan/i);
  assert.match(styles, /\.workout-live-row-delete/);
  assert.match(styles, /#ff453a/);
  assert.match(workouts, /Delete Plan/);
});

test("saved workout Modify opens the editor directly instead of replaying a hidden card click", async () => {
  const [details, workouts] = await Promise.all([
    read("js/workouts/workout-plan-details.js"),
    read("js/workouts/workouts.js")
  ]);
  assert.match(details, /import \{ editSavedWorkoutPlan \} from "\.\/workouts\.js\?v=saved-plan-edit-2"/);
  assert.match(details, /editSavedWorkoutPlan\(plan\.id\)/);
  assert.doesNotMatch(details, /levelup:edit-saved-workout-plan/);
  assert.doesNotMatch(details, /find\(button => \/edit plan\/i/);
  assert.match(workouts, /function editSavedPlan\(plan\)/);
  assert.match(workouts, /export function editSavedWorkoutPlan\(planId\)/);
  assert.match(workouts, /getSavedPlans\(\)[\s\S]*String\(savedPlan\?\.id/);
  assert.match(workouts, /\[data-workout-live-landing\]/);
});

test("Modify Workout builder uses semantic theme tokens in every appearance", async () => {
  const styles = await read("css/workout-landing-live-polish.css");
  assert.match(styles, /html\[data-theme\] \.workout-live-page #plan-builder/);
  assert.match(styles, /\.exercise-recommendation strong\{[^}]*color:var\(--heading\)!important/);
  assert.match(styles, /\.builder-exercise-guide\{[^}]*background:var\(--accent-soft\)!important;[^}]*color:var\(--accent-text\)!important/);
  assert.match(styles, /\.remove-exercise-btn\{[^}]*color:var\(--danger-text\)!important/);
  assert.match(styles, /\.workout-day-card\{[^}]*background:var\(--surface-raised\)!important/);
  assert.match(styles, /\.exercise-builder-row\{[^}]*background:var\(--card\)!important/);
  assert.match(styles, /-webkit-text-fill-color:var\(--text\)!important/);
});

test("Workout polish loads the catalogue Modify form-guide bridge", async () => {
  const [polish, bridge] = await Promise.all([
    read("js/workouts/workout-landing-live-polish.js"),
    read("js/workouts/manual-form-guide-fix.js")
  ]);
  assert.match(polish, /manual-form-guide-fix\.js\?v=catalogue-modify-form-guide-1/);
  assert.match(bridge, /#plan-builder\.manual-catalogue \.builder-exercise-guide/);
  assert.match(bridge, /levelup:open-exercise-guide/);
  assert.match(bridge, /sourceSelector: "#plan-builder"/);
});

test("Workout polish cache-busts its refreshed stylesheet", async () => {
  const polish = await read("js/workouts/workout-landing-live-polish.js");
  assert.match(polish, /workout-landing-live-polish\.css\?v=workout-landing-live-polish-7/);
});

