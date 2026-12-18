import { getExerciseById } from "../workouts/exercise-library.js";
import { createGeneratedExerciseGuide } from "../workouts/exercise-guide-generator.js?v=full-library-guides-1";

const SESSION_STORAGE_KEY = "forge_workout_sessions";
const RANGE_STORAGE_KEY = "level_up_training_analytics_range";
const SECONDARY_SET_CREDIT = 0.5;

const RANGE_OPTIONS = {
    "1w": { label: "1W", days: 7 },
    "1m": { label: "1M", days: 30 },
    "3m": { label: "3M", days: 90 },
    "6m": { label: "6M", days: 180 },
    "1y": { label: "1Y", days: 365 },
    all: { label: "ALL", days: 0 }
};


function readRange() {
    const key = String(localStorage.getItem(RANGE_STORAGE_KEY) || "3m").toLowerCase();
    return RANGE_OPTIONS[key] ? key : "3m";
}

function getSessions() {
    try {
        const parsed = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || "[]");
        return Array.isArray(parsed)
            ? parsed.filter(session => session && /^\d{4}-\d{2}-\d{2}$/.test(String(session.date || "")))
            : [];
    }
    catch {
        return [];
    }
}

function localDateValue(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function shiftDate(dateValue, days) {
    const date = new Date(`${dateValue}T12:00:00`);
    date.setDate(date.getDate() + days);
    return localDateValue(date);
}

function getRangeWindow(range, sessions) {
    const option = RANGE_OPTIONS[range] || RANGE_OPTIONS["3m"];
    const endDate = localDateValue();

    if (!option.days) {
        const dates = sessions.map(session => String(session.date)).sort();
        return { range, option, startDate: dates[0] || endDate, endDate };
    }

    return {
        range,
        option,
        startDate: shiftDate(endDate, -(option.days - 1)),
        endDate
    };
}

function normalizeMuscle(value) {
    const text = String(value || "").trim();
    if (!text || /cardio|other/i.test(text)) return "";

    const aliases = {
        Quadriceps: "Quads",
        Hamstring: "Hamstrings",
        Shoulder: "Shoulders",
        Glute: "Glutes",
        Calf: "Calves",
        Forearm: "Forearms",
        "Front Delts": "Shoulders",
        "Side Delts": "Shoulders",
        Lats: "Back",
        "Upper Back": "Back",
        "Spinal Erectors": "Back",
        "Rectus Abdominis": "Core",
        Obliques: "Core",
        "Deep Core": "Core",
        Abs: "Core",
        Abdominals: "Core"
    };

    return aliases[text] || text;
}

function getExerciseImpacts(exercise) {
    const definition = getExerciseById(exercise?.exerciseId || exercise?.id);
    let primary = [];
    let secondary = [];

    try {
        const guide = definition ? createGeneratedExerciseGuide(definition) : null;
        primary = Array.isArray(guide?.primary) ? guide.primary : [];
        secondary = Array.isArray(guide?.secondary) ? guide.secondary : [];
    }
    catch {
        primary = [];
        secondary = [];
    }

    if (!primary.length && !secondary.length) {
        const fallback = normalizeMuscle(definition?.muscleGroup || exercise?.muscleGroup);
        return fallback ? new Map([[fallback, 1]]) : new Map();
    }

    const impacts = new Map();
    secondary.forEach(muscle => {
        const group = normalizeMuscle(muscle);
        if (group) impacts.set(group, SECONDARY_SET_CREDIT);
    });
    primary.forEach(muscle => {
        const group = normalizeMuscle(muscle);
        if (group) impacts.set(group, 1);
    });
    return impacts;
}

function completedSetCount(exercise) {
    if (!Array.isArray(exercise?.sets)) return 0;
    return exercise.sets.filter(set => Number(set?.reps) > 0 || set?.completed === true).length;
}

export function calculateSelectedVolume(range = readRange(), sessions = getSessions()) {
    const window = getRangeWindow(range, sessions);
    const volume = new Map();

    sessions.forEach(session => {
        const date = String(session.date || "");
        if (date < window.startDate || date > window.endDate) return;

        (session.exercises || []).forEach(exercise => {
            const completedSets = completedSetCount(exercise);
            if (!completedSets) return;

            getExerciseImpacts(exercise).forEach((credit, muscle) => {
                volume.set(muscle, (volume.get(muscle) || 0) + completedSets * credit);
            });
        });
    });

    const entries = [...volume.entries()].filter(([, sets]) => sets > 0).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0]));
    return { range, window, volume, entries };

}


export function formatSets(value) {
    const rounded = Math.round(Number(value || 0) * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
export function publishedMuscleVolume(sessions) {
    if (!Array.isArray(sessions)) return null;
    const valid = sessions.filter(session => session && /^\\d{4}-\\d{2}-\\d{2}$/.test(String(session.date || "")));
    const {window, entries} = calculateSelectedVolume("1w",valid);
    return {range:window.option.label,startDate:window.startDate,endDate:window.endDate,primaryCredit:1,secondaryCredit:SECONDARY_SET_CREDIT,rows:entries.map(([muscle,sets])=>({muscle,sets,display:formatSets(sets)+" sets"}))};
}
