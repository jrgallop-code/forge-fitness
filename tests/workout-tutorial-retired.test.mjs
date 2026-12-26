import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("the broken interactive workout tutorial and its dashboard prompt are disabled at startup", async () => {
    const [startup, index, worker] = await Promise.all([
        read("js/core/pwa-startup-safeguard.js"),
        read("index.html"),
        read("service-worker.js")
    ]);
    assert.match(startup, /const workoutTutorialEnabled = false;/);
    assert.match(startup, /if \(workoutTutorialEnabled\) \{\s*installInteractiveWorkoutTutorial\(\);\s*installWorkoutTutorialPrompt\(\);\s*\}/);
    assert.match(index, /pwa-startup-safeguard\.js\?v=workout-tutorial-retired-1/);
    assert.doesNotMatch(index, /<script[^>]+src="[^"]*(?:interactive-workout-tutorial|workout-tutorial-prompt)/);
    assert.doesNotMatch(worker, /(?:interactive-workout-tutorial-v5|workout-tutorial-prompt)\.js/);
});

test("the archived workout tutorial still restores interrupted practice sessions without launching", async () => {
    const [startup, tutorial, prompt] = await Promise.all([
        read("js/core/pwa-startup-safeguard.js"),
        read("js/more/interactive-workout-tutorial-v5.js"),
        read("js/dashboard/workout-tutorial-prompt.js")
    ]);
    assert.match(startup, /sessionStorage\.getItem\("level_up_interactive_workout_tutorial_restore_v5"\)/);
    assert.match(startup, /installInteractiveWorkoutTutorial\(true\)/);
    assert.match(tutorial, /if \(new URL\(import\.meta\.url\)\.searchParams\.has\("recoveryOnly"\)\) recoverInterruptedTutorial\(\);\s*else install\(\);/);
    assert.match(tutorial, /function startTutorial\(\)/);
    assert.match(prompt, /Start tutorial/);
});
