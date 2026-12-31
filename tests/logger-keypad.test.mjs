import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { editBuffer, adjustBuffer, defaultStep, fieldKind, parseCardioDistance } from '../js/workouts/logger-keypad.js';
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
    assert.match(await read('index.html'),/logger-keypad\.css\?v=4/);
    assert.match(await read('service-worker.js'),/logger-keypad\.js\?v=5/);
});

test('RIR help is optional and returns without setting a value; completion follows the checked row',async()=>{
    const keypad=await read('js/workouts/logger-keypad.js');
    assert.match(keypad,/aria-label="What is RIR\?"/);
    assert.match(keypad,/Logging RIR is completely optional/);
    assert.match(keypad,/key === "rir-info-back"\) \{ if \(rowForRir\(\)\) showChoices\("rir"\); return;/);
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

test('cardio keypad preserves decimal time and effort and accepts common distance units',()=>{
    for(const [cls,kind] of [['.session-cardio-duration','cardio-minutes'],['.session-cardio-distance','cardio-distance'],['.session-cardio-rpe','cardio-rpe']]){
        assert.equal(fieldKind({matches:selector=>selector===cls}),kind);
        assert.equal(editBuffer('7','.',kind),'7.');
        assert.equal(editBuffer('7.','5',kind),'7.5');
    }
    assert.deepEqual(parseCardioDistance('1500 m'),{amount:'1500',unit:'m'});
    assert.deepEqual(parseCardioDistance('5.25KM'),{amount:'5.25',unit:'km'});
    assert.deepEqual(parseCardioDistance('2 mi'),{amount:'2',unit:'mi'});
    assert.deepEqual(parseCardioDistance('20'),{amount:'20',unit:''});
    assert.deepEqual(parseCardioDistance(''),{amount:'',unit:''});
    assert.equal(parseCardioDistance('2 x 500 m'),null);
    assert.equal(defaultStep('cardio-minutes','lb'),1);
    assert.equal(defaultStep('cardio-rpe','lb'),0.5);
    assert.equal(defaultStep('cardio-distance','m'),100);
    assert.equal(defaultStep('cardio-distance','km'),0.1);
    assert.equal(defaultStep('cardio-distance','mi'),0.1);
    assert.equal(adjustBuffer('9.8',0.5,1,10),'10');
    assert.equal(adjustBuffer('1',-0.5,1,10),'1');
});

test('cardio uses the same live keypad, never exposes RIR and keeps existing distance storage',async()=>{
    const keypad=await read('js/workouts/logger-keypad.js');
    const logger=await read('js/workouts/workout-session.js');
    for(const cls of ['session-cardio-duration','session-cardio-distance','session-cardio-rpe']){
        assert.match(keypad,new RegExp(cls));
        assert.match(logger,new RegExp('class="'+cls+'"'));
    }
    assert.match(keypad,/rirButton.hidden = cardio/);
    assert.match(keypad,/if \(!field \|\| isCardioKind\(kind\(\)\)\) return null/);
    assert.match(keypad,/manualDistance.add\(target\)/);
    assert.match(logger,/session.exercises\[exerciseIndex\].distance =\s*event.target.value/);
});
