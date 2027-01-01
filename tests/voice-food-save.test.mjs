import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import * as data from "../js/nutrition/food-log-data.js";

const source = readFileSync(new URL("../js/nutrition/food-log.js", import.meta.url), "utf8");
const saveDraft = source.slice(source.indexOf("function saveMealDraft()"), source.indexOf("\nfunction renderSavedMeals()"));

test("voice confirmation appends only reviewed rows to the existing food log", () => {
    const storage = new Map();
    const events = [];
    globalThis.localStorage = {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, String(value)),
        removeItem: key => storage.delete(key)
    };
    globalThis.window = { dispatchEvent: event => events.push(event) };
    globalThis.CustomEvent = class { constructor(type, options) { this.type = type; this.detail = options?.detail; } };
    const date = "2027-01-01";
    const otherDate = "2026-12-31";
    const makeEntry = (name, calories, meal) => {
        const food = { source: "custom", name, portions: [{ label: "1 serving", nutrition: { calories, protein: 10, carbs: 10, fat: 5 } }] };
        return data.createLogEntry({ meal, food, portion: food.portions[0], quantity: 1 });
    };
    const existing = [makeEntry("Oatmeal", 300, "Breakfast"), makeEntry("Chicken", 250, "Lunch")];
    const yesterday = makeEntry("Rice", 200, "Dinner");
    data.saveEntries(date, existing);
    data.saveEntry(otherDate, yesterday);
    data.setFoodDayComplete(date, true);
    const sandbox = {
        selectedDate: date, selectedMeal: "Snacks", mealDraft: null,
        entriesForDate: data.entriesForDate, saveEntries: data.saveEntries,
        closeFoodSheet: () => { sandbox.mealDraft = null; }, showFoodToast() {}
    };
    vm.createContext(sandbox);
    vm.runInContext(saveDraft + "\nglobalThis.confirm = saveMealDraft;", sandbox);
    const confirm = items => {
        sandbox.mealDraft = { voiceMode: true, items, importUnresolved: [], importing: false, voiceListening: false, voiceQueueRunning: false };
        sandbox.confirm();
    };

    const first = makeEntry("Banana", 105, "Breakfast");
    confirm([first]);
    let logged = data.entriesForDate(date);
    assert.deepEqual(logged.map(e => e.id), [...existing.map(e => e.id), first.id]);
    assert.equal(data.summarizeEntries(logged).calories, 655);
    assert.deepEqual(logged.slice(0, 2), existing);
    assert.equal(logged.at(-1).meal, "Snacks");
    assert.equal(events.at(-1).detail.count, 1);
    assert.deepEqual(events.at(-1).detail.entryIds, [first.id]);
    assert.equal(data.isFoodDayComplete(date), false);

    // A second voice save may intentionally log the same food again,
    // but must never re-add the previous entries or change other dates.
    const second = makeEntry("Banana", 105, "Breakfast");
    const third = makeEntry("Greek yogurt", 120, "Breakfast");
    confirm([second, third]);
    logged = data.entriesForDate(date);
    assert.deepEqual(logged.map(e => e.id), [...existing.map(e => e.id), first.id, second.id, third.id]);
    assert.equal(data.summarizeEntries(logged).calories, 880);
    assert.equal(new Set(logged.map(e => e.id)).size, logged.length);
    assert.equal(events.at(-1).detail.count, 2);
    assert.deepEqual(data.entriesForDate(otherDate), [yesterday]);
});
