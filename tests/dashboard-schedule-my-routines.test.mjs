import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
const read = p => readFile(new URL("../"+p,import.meta.url),"utf8");
test("dashboard schedule requests My Routines before navigating; Start Workout remains independent",async()=>{
 const [s,l]=await Promise.all([read("js/workouts/workout-schedule.js"),read("js/workouts/workout-library-separation.js")]);
 assert.match(s,/\.schedule-dashboard-card \[data-schedule-open\][\s\S]*addEventListener\("click", openMyRoutinesSchedule\)/);
 assert.match(s,/function openMyRoutinesSchedule\(\)[\s\S]*sessionStorage\.setItem\("level_up_open_my_routines_v1", "1"\)[\s\S]*openWorkoutTab\(\)/);
 assert.match(l,/OPEN_ROUTINES_KEY = "level_up_open_my_routines_v1"/);
 assert.match(l,/requestedView = "routines"/);
 assert.match(s,/sessionStorage\.setItem\(START_FLAG,[\s\S]*openWorkoutTab\(\)/);
});
