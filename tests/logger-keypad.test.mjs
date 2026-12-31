import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { editBuffer, adjustBuffer, defaultStep } from '../js/workouts/logger-keypad.js';
const read = path => readFile(new URL('../'+path,import.meta.url),'utf8');
test('keypad entry preserves decimal edits, replacement, integer reps and backspace',()=>{
    assert.equal(editBuffer('45','2','weight',true),'2');
    assert.equal(editBuffer('2','.','weight'),'2.');
    assert.equal(editBuffer('2.','5','weight'),'2.5');
    assert.equal(editBuffer('2.5','delete','weight'),'2.');
    assert.equal(editBuffer('45','.','weight',true),'0.');
    assert.equal(editBuffer('10','.','reps'),'10');
    assert.equal(editBuffer('10','delete','reps',true),'');
    assert.equal(editBuffer('2.55','1','weight'),'2.55');
});
test('increments are unit aware, and minus cannot create negative loads or reps',()=>{
    assert.equal(defaultStep('weight','lb'),5);
    assert.equal(defaultStep('weight','kg'),2.5);
    assert.equal(defaultStep('reps','kg'),1);
    assert.equal(defaultStep('duration','lb'),5);
    assert.equal(adjustBuffer('22.5',2.5),'25');
    assert.equal(adjustBuffer('1',-5),'0');
    assert.equal(adjustBuffer('9',5,0,10),'10');
});
test('native live RIR routes through existing set storage; history and web keep their existing menu',async()=>{
    const runtime=await read('js/workouts/drop-set-runtime.js');
    assert.match(runtime,/menu\.innerHTML = usesLoggerKeypad\(row\) \? .*Add Drop Set/);
    assert.match(runtime,/levelup:keypad-set-rir/);
    assert.match(runtime,/document\.documentElement\.dataset\.levelupLoggerKeypadReady === "1"/);
    assert.match(runtime,/!row\.closest\("#workout-session-logger"\)\?\.dataset\.editingSessionId/);
    assert.match(runtime,/levelup:set-rir-changed/);
    const keypad=await read('js/workouts/logger-keypad.js');
    assert.match(keypad,/root\.dataset\.levelupLoggerKeypadReady = "1"/);
    assert.doesNotMatch(keypad,/root\.dataset\.levelupLoggerKeypad\b/);
    assert.match(keypad,/getPlatform\?\.\(\) !== "ios"/);
    assert.match(keypad,/setAttribute\("inputmode", "none"\)/);
    assert.match(keypad,/field\.dispatchEvent\(new Event\("input", \{ bubbles: true \}\)\)/);
    assert.match(await read('js/core/unit-system.js'),/if \(event\.target\.closest\("\[data-levelup-logger-keypad\]"\)\) return;/);
    assert.match(await read('index.html'),/logger-keypad\.css\?v=3/);
    assert.match(await read('service-worker.js'),/logger-keypad\.js\?v=4/);
});

test('RIR help is optional and returns without setting a value; completion follows the checked row',async()=>{
    const keypad=await read('js/workouts/logger-keypad.js');
    assert.match(keypad,/aria-label="What is RIR\?"/);
    assert.match(keypad,/Logging RIR is completely optional/);
    assert.match(keypad,/key === "rir-info-back"\) \{ showChoices\("rir"\); return;/);
    assert.match(keypad,/completionTap = \{ row, previous: field \}/);
    assert.match(keypad,/rows\.slice\(rows\.indexOf\(completed\) \+ 1\)/);
});

test('RIR help navigation cannot bubble to outside dismissal and live fields activate on the first released tap',async()=>{
    const keypad=await read('js/workouts/logger-keypad.js');
    assert.match(keypad,/panel.addEventListener\("click",[\s\S]*?event.stopPropagation\(\);[\s\S]*?const key/);
    assert.match(keypad,/event.composedPath\(\).includes\(panel\)/);
    assert.match(keypad,/document.addEventListener\("pointerup"/);
    assert.match(keypad,/tap.activated = true;\s*activateField\(tap.input\)/);
    assert.match(keypad,/document.addEventListener\("pointercancel"/);
    assert.match(keypad,/if \(event.target !== tap.input\) \{\s*event.preventDefault\(\);\s*event.stopImmediatePropagation\(\);/);
});
