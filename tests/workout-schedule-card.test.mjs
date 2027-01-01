import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("Workout schedule card is replaced by an accessible icon",()=>{
  assert.doesNotMatch(read("js/workouts/workout-landing-live.js"),/<section class="workout-live-schedule-section"/);
  assert.match(read("js/workouts/workout-library-separation.js"),/data-workout-calendar-open aria-label="Open workout calendar"/);
  assert.match(read("css/workout-calendar.css"),/\.lu-workout-calendar-icon/);
});
test("Calendar assets and UI ship using refreshed cache keys",()=>{
  assert.match(read("index.html"),/css\/workout-calendar\.css\?v=4/);
  assert.match(read("service-worker.js"),/calendar-20270101-4/);
});
