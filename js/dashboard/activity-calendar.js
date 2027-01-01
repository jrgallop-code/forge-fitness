import { isSimulatedLocked, compactProLock } from "../core/membership-simulator.js";
import { UNIT_KINDS, formatMass as formatUnitMass } from "../core/unit-system.js?v=granular-units-1";
import { calculateWorkoutVolume } from "../workouts/volume-calculator.js?v=two-dumbbells-1";
import { CHECK_IN_APPLE_SVG, getMonthlyCheckInEvents } from "../nutrition/check-in-calendar.js?v=checkin-calendar-1-weekly-informational-checkin-1";

const WEIGHT_STORAGE_KEY = "forge_weight_entries";
const SESSION_STORAGE_KEY = "forge_workout_sessions";
const PHASE_STORAGE_KEY = "level_up_nutrition_phases";
const CHECK_STATE_KEY = "level_up_weekly_phase_checkin_state";
const HOLD_STORAGE_KEY = "level_up_phase_reassessment_hold";

let viewDate = new Date();
let selectedDate = "";
let viewMode = "month";
let previousOverflow = "";
let previousFocus = null;

function readArray(key) {
    try {
        const parsed = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}

function localDate(date = new Date()) {
    const copy = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return copy.toISOString().slice(0, 10);
}

function normalizeDate(value) {
    if (!value) return "";
    const text = String(value);
    const direct = text.match(/^(\d{4}-\d{2}-\d{2})/);
    if (direct) return direct[1];
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? localDate(date) : "";
}

function workoutDate(session) {
    return normalizeDate(session?.date || session?.completedAt);
}

function completedWorkouts() {
    return readArray(SESSION_STORAGE_KEY).filter(session => {
        if (session?.status && session.status !== "completed" && !session.completedAt) return false;
        return Boolean(workoutDate(session));
    });
}

function weighIns() {
    return readArray(WEIGHT_STORAGE_KEY).filter(entry =>
        Number.isFinite(Number(entry?.weight)) &&
        Number(entry.weight) > 0 &&
        normalizeDate(entry?.date)
    );
}

function monthKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(date) {
    return new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(date);
}

function fullDateLabel(value) {
    return new Intl.DateTimeFormat(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
    }).format(new Date(`${value}T12:00:00`));
}

function workoutName(session) {
    return String(
        session?.name ||
        session?.workoutName ||
        session?.planName ||
        session?.dayName ||
        "Workout"
    ).trim();
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function hasRecordedValue(value) {
    if (value === null || value === undefined || String(value).trim() === "") return false;
    const number = Number(value);
    return Number.isFinite(number) ? number > 0 : true;
}

function isRecordedSet(set) {
    return Boolean(
        set?.completed ||
        hasRecordedValue(set?.weight) ||
        hasRecordedValue(set?.reps) ||
        hasRecordedValue(set?.duration) ||
        hasRecordedValue(set?.durationMinutes)
    );
}

function recordedExercises(session) {
    return (session?.exercises || []).filter(exercise => {
        if (exercise?.trackingType === "notes") {
            return Number(exercise?.durationMinutes) > 0 ||
                String(exercise?.distance || "").trim() ||
                String(exercise?.notes || "").trim();
        }
        return (exercise?.sets || []).some(isRecordedSet);
    });
}

function recordedSetCount(session) {
    return (session?.exercises || [])
        .flatMap(exercise => exercise?.sets || [])
        .filter(isRecordedSet)
        .length;
}

function formatDuration(session) {
    const milliseconds = Number(session?.durationMs) || Number(session?.durationMinutes) * 60000;
    if (!(milliseconds > 0)) return "";
    const totalMinutes = Math.max(1, Math.round(milliseconds / 60000));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (!hours) return `${minutes} min`;
    return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
}

function workoutSummary(session) {
    const parts = [];
    const name = workoutName(session);
    const trainingDay = String(session?.trainingDayName || session?.dayName || "").trim();
    const duration = formatDuration(session);
    const exercises = recordedExercises(session).length;
    const sets = recordedSetCount(session);
    const volume = calculateWorkoutVolume(session);

    if (trainingDay && trainingDay !== "Workout" && trainingDay !== name) parts.push(trainingDay);
    if (duration) parts.push(duration);
    if (exercises) parts.push(`${exercises} ${exercises === 1 ? "exercise" : "exercises"}`);
    if (sets) parts.push(`${sets} ${sets === 1 ? "set" : "sets"}`);
    if (volume > 0) parts.push(`${formatUnitMass(volume, 0, UNIT_KINDS.LIFTING_WEIGHT)} volume`);
    return parts.join(" · ");
}

function formatWeight(value) {
    return formatUnitMass(value, 1, UNIT_KINDS.BODY_WEIGHT);
}

function weighInChange(entry, weights) {
    const date = normalizeDate(entry?.date);
    const previous = weights
        .filter(candidate => normalizeDate(candidate?.date) < date)
        .sort((a, b) => normalizeDate(b?.date).localeCompare(normalizeDate(a?.date)))[0];
    if (!previous) return "First recorded weigh-in";

    const difference = Number(entry?.weight) - Number(previous?.weight);
    if (!Number.isFinite(difference)) return "";
    if (Math.abs(difference) < 0.05) return "No change from previous weigh-in";
    const sign = difference > 0 ? "+" : "−";
    return `${sign}${formatUnitMass(Math.abs(difference), 1, UNIT_KINDS.BODY_WEIGHT)} from previous weigh-in`;
}

function calendarDays(date) {
    const first = new Date(date.getFullYear(), date.getMonth(), 1, 12);
    const last = new Date(date.getFullYear(), date.getMonth() + 1, 0, 12);
    const days = [];

    for (let blank = 0; blank < first.getDay(); blank += 1) days.push(null);
    for (let day = 1; day <= last.getDate(); day += 1) {
        days.push(new Date(date.getFullYear(), date.getMonth(), day, 12));
    }
    while (days.length % 7) days.push(null);
    return days;
}

function checkInMeta(event) {
    if (event.state === "informational") return "Week 1 informational check-in. Review the early trend and keep calories steady until the first calorie review on Day 14.";
    if (event.state === "handled") return "Weekly calorie review completed.";
    if (event.state === "ready") return "Your calorie review is ready to open in Nutrition → Goals & Plan.";
    if (event.state === "waiting") return "The scheduled review is due, but Level Up still needs enough current nutrition and weight data.";
    if (event.state === "past") return "Scheduled weekly calorie check-in.";
    return "Scheduled weekly calorie check-in. Keep logging nutrition and weigh-ins so it is ready on time.";
}

function dateAtNoon(value) {
    return new Date(`${value}T12:00:00`);
}

function addDays(date, count) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + count, 12);
}

function weekDays(date) {
    const start = addDays(date, -date.getDay());
    return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

function weekLabel(days) {
    const first = days[0], last = days[6];
    const short = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
    const end = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });
    return `${short.format(first)} – ${end.format(last)}`;
}

// A week may straddle two calendar months. Query each visible month once;
// the canonical check-in module alone decides eligibility, state and dates.
function visibleCheckIns(days, locked = isSimulatedLocked()) {
    if (locked) return [];
    const months = new Map();
    days.filter(Boolean).forEach(date => months.set(monthKey(date), date));
    const events = new Map();
    months.forEach(date => getMonthlyCheckInEvents(date).forEach(event => events.set(event.date, event)));
    return [...events.values()];
}

function activityForDate(dateKey, sessions, weights, checkIns) {
    return {
        sessions: sessions.filter(session => workoutDate(session) === dateKey),
        weights: weights.filter(entry => normalizeDate(entry?.date) === dateKey),
        checkIns: checkIns.filter(event => event.date === dateKey)
    };
}

function hasActivity(activity) {
    return Boolean(activity.sessions.length || activity.weights.length || activity.checkIns.length);
}

const WORKOUT_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 9v6m3-8v10m12-10v10m3-8v6M6 12h12"/></svg>';
const WEIGHT_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M7 10a5 5 0 0 1 10 0m-5 2 2.5-3"/></svg>';
const CHEVRON_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m15 18-6-6 6-6"/></svg>';

// Use the same recognizable apple in the date grid, legend and detail rows.
// Check-ins must be distinguishable from workouts and weigh-ins by shape.
function checkInMarker(state = "") {
    return `<i class="lu-activity-check-marker lu-activity-checkin${state ? " is-" + escapeHtml(state) : ""}" aria-hidden="true">${CHECK_IN_APPLE_SVG}</i>`;
}

function renderEventRows(activity, allWeights) {
    if (!hasActivity(activity)) {
        return '<div class="lu-activity-empty"><strong>No activity logged</strong><span>No workout, weigh-in or check-in recorded for this day.</span></div>';
    }

    return `<div class="lu-activity-rows">
        ${activity.sessions.map(session => {
            const summary = workoutSummary(session);
            return `<div class="lu-activity-row lu-activity-workout">
                <span class="lu-activity-icon" aria-hidden="true">${WORKOUT_ICON}</span>
                <div class="lu-activity-row-copy"><small>Workout</small><strong>${escapeHtml(workoutName(session))}</strong>
                ${summary ? `<p>${escapeHtml(summary)}</p>` : ""}</div>
                <span class="lu-activity-completed">Done</span>
            </div>`;
        }).join("")}
        ${activity.weights.map(entry => `<div class="lu-activity-row lu-activity-weight">
            <span class="lu-activity-icon" aria-hidden="true">${WEIGHT_ICON}</span>
            <div class="lu-activity-row-copy"><small>Weigh-in</small><strong>${escapeHtml(formatWeight(entry?.weight))}</strong>
            <p>${escapeHtml(weighInChange(entry, allWeights))}</p></div>
        </div>`).join("")}
        ${activity.checkIns.map(event => `<div class="lu-activity-row lu-activity-checkin is-${escapeHtml(event.state)}">
            <span class="lu-activity-icon" aria-hidden="true">${CHECK_IN_APPLE_SVG}</span>
            <div class="lu-activity-row-copy"><small>Calorie check-in</small><strong>${escapeHtml(event.label)}</strong>
            <p>${escapeHtml(checkInMeta(event))}</p></div>
        </div>`).join("")}
    </div>`;
}

function renderDetails(dateKey, sessions, weights, checkIns, days, mode) {
    const selected = activityForDate(dateKey, sessions, weights, checkIns);
    let html = `<section class="lu-activity-day-group">
        <h2>${escapeHtml(fullDateLabel(dateKey))}</h2>
        ${renderEventRows(selected, weights)}
    </section>`;

    if (mode === "week") {
        const otherDays = days.filter(Boolean).map(localDate).filter(key => key !== dateKey)
            .sort((a, b) => b.localeCompare(a))
            .map(key => ({ key, activity: activityForDate(key, sessions, weights, checkIns) }))
            .filter(({ activity }) => hasActivity(activity));
        if (otherDays.length) {
            html += '<h2 class="lu-activity-feed-heading">Other activity this week</h2>' +
                otherDays.map(({ key, activity }) => `<section class="lu-activity-day-group">
                    <h3>${escapeHtml(fullDateLabel(key))}</h3>
                    ${renderEventRows(activity, weights)}
                </section>`).join("");
        }
    }
    return html;
}

function renderCalendar() {
    const page = document.querySelector("[data-activity-calendar-page]");
    if (!page) return;

    const sessions = completedWorkouts();
    const weights = weighIns();
    const days = viewMode === "week" ? weekDays(viewDate) : calendarDays(viewDate);
    const locked = isSimulatedLocked();
    const checkIns = visibleCheckIns(days, locked);
    const workoutDates = new Set(sessions.map(workoutDate));
    const weightDates = new Set(weights.map(entry => normalizeDate(entry?.date)));
    const checkInDates = new Map(checkIns.map(event => [event.date, event]));
    const today = localDate();

    page.dataset.activityViewMode = viewMode;
    page.querySelector("[data-activity-calendar-month-label]").textContent = viewMode === "week" ? weekLabel(days) : monthLabel(viewDate);
    page.querySelector("[data-activity-calendar-month-input]").value = monthKey(viewDate);
    page.querySelector("[data-activity-calendar-previous]").setAttribute("aria-label", `Previous ${viewMode}`);
    page.querySelector("[data-activity-calendar-next]").setAttribute("aria-label", `Next ${viewMode}`);
    page.querySelectorAll("[data-activity-calendar-mode]").forEach(button => {
        button.setAttribute("aria-pressed", String(button.dataset.activityCalendarMode === viewMode));
    });

    page.querySelector("[data-activity-calendar-grid]").innerHTML = days.map(date => {
        if (!date) return '<span class="lu-activity-date is-empty" aria-hidden="true"></span>';
        const key = localDate(date);
        const hasWorkout = workoutDates.has(key);
        const hasWeight = weightDates.has(key);
        const checkIn = checkInDates.get(key);
        const state = checkIn?.state || "";
        const description = fullDateLabel(key) + (hasWorkout ? ", workout logged" : "") +
            (hasWeight ? ", weigh-in logged" : "") + (checkIn ? `, ${checkIn.label}` : "");
        return `<button type="button"
            class="lu-activity-date ${hasWorkout || hasWeight || checkIn ? "has-activity" : ""} ${key === today ? "is-today" : ""} ${key === selectedDate ? "is-selected" : ""}"
            data-activity-calendar-date="${key}" aria-label="${escapeHtml(description)}"
            aria-pressed="${key === selectedDate}" ${key === today ? 'aria-current="date"' : ""}>
            <span class="lu-activity-number">${date.getDate()}</span>
            <span class="lu-activity-markers" aria-hidden="true">
                ${hasWorkout ? '<i class="lu-activity-dot lu-activity-workout"></i>' : ""}
                ${hasWeight ? '<i class="lu-activity-dot lu-activity-weight"></i>' : ""}
                ${checkIn ? checkInMarker(state) : ""}
            </span>
        </button>`;
    }).join("");

    // Keep the existing entitlement rule; the locked check-in history is
    // never read or included in date badges, summaries, or the weekly feed.
    const legend = page.querySelector("[data-activity-calendar-legend]");
    legend.innerHTML = `<span><i class="lu-activity-dot lu-activity-workout"></i>Workout</span>
        <span><i class="lu-activity-dot lu-activity-weight"></i>Weigh-in</span>
        ${locked ? "" : `<span>${checkInMarker()}Check-in</span>`}
        ${!locked && days.some(date => date && checkInDates.get(localDate(date))?.state === "waiting") ? `<span>${checkInMarker("waiting")}Due</span>` : ""}`;
    const lockHost = page.querySelector("[data-activity-calendar-lock]");
    if (locked && !lockHost.firstElementChild) {
        const lock = compactProLock("Weekly check-ins");
        lock.setAttribute("aria-label", "Upgrade to Pro for weekly check-ins");
        lockHost.appendChild(lock);
    } else if (!locked && lockHost.firstElementChild) {
        lockHost.replaceChildren();
    }
    page.querySelector("[data-activity-calendar-details]").innerHTML =
        renderDetails(selectedDate, sessions, weights, checkIns, days, viewMode);
}

function movePeriod(direction) {
    if (viewMode === "week") {
        viewDate = addDays(dateAtNoon(selectedDate), direction * 7);
    } else {
        const current = dateAtNoon(selectedDate);
        const target = new Date(viewDate.getFullYear(), viewDate.getMonth() + direction, 1, 12);
        const last = new Date(target.getFullYear(), target.getMonth() + 1, 0, 12).getDate();
        viewDate = new Date(target.getFullYear(), target.getMonth(), Math.min(current.getDate(), last), 12);
    }
    selectedDate = localDate(viewDate);
    renderCalendar();
}

function closeActivityCalendar() {
    document.querySelector("[data-activity-calendar-page]")?.remove();
    document.body.style.overflow = previousOverflow;
    if (previousFocus?.isConnected) previousFocus.focus?.({ preventScroll: true });
    previousFocus = null;
}

export function openActivityCalendar() {
    if (document.querySelector("[data-activity-calendar-page]")) return;
    viewDate = new Date();
    selectedDate = localDate(viewDate);
    viewMode = "month";
    previousFocus = document.activeElement;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const page = document.createElement("section");
    page.id = "lu-activity-calendar";
    page.className = "activity-calendar-page lu-activity-calendar";
    page.dataset.activityCalendarPage = "true";
    page.setAttribute("role", "dialog");
    page.setAttribute("aria-modal", "true");
    page.setAttribute("aria-label", "Activity Calendar");
    page.innerHTML = `
        <header class="lu-activity-header">
            <button type="button" class="lu-activity-round" data-activity-calendar-close aria-label="Close Activity Calendar">${CHEVRON_ICON}</button>
            <h1>Activity Calendar</h1>
            <button type="button" class="lu-activity-today" data-activity-calendar-today>Today</button>
        </header>
        <div class="lu-activity-content">
            <div class="lu-activity-modes" role="group" aria-label="Calendar view">
                <button type="button" data-activity-calendar-mode="month" aria-pressed="true">Month</button>
                <button type="button" data-activity-calendar-mode="week" aria-pressed="false">Week</button>
            </div>
            <div class="lu-activity-period">
                <button type="button" class="lu-activity-round" data-activity-calendar-previous aria-label="Previous month">${CHEVRON_ICON}</button>
                <label class="lu-activity-period-label">
                    <span data-activity-calendar-month-label></span>
                    <input type="month" data-activity-calendar-month-input aria-label="Jump to month">
                </label>
                <button type="button" class="lu-activity-round lu-activity-next" data-activity-calendar-next aria-label="Next month">${CHEVRON_ICON}</button>
            </div>
            <div class="lu-activity-calendar-body">
                <div class="lu-activity-weekdays" aria-hidden="true">
                    <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
                </div>
                <div class="lu-activity-grid" data-activity-calendar-grid></div>
                <div class="lu-activity-legend" data-activity-calendar-legend></div>
                <div class="lu-activity-lock" data-activity-calendar-lock></div>
            </div>
            <div class="lu-activity-details" aria-live="polite" data-activity-calendar-details></div>
        </div>`;
    document.body.appendChild(page);

    page.addEventListener("click", event => {
        if (event.target.closest("[data-activity-calendar-close]")) {
            closeActivityCalendar();
            return;
        }
        if (event.target.closest("[data-activity-calendar-today]")) {
            viewDate = new Date();
            selectedDate = localDate(viewDate);
        } else if (event.target.closest("[data-activity-calendar-previous]")) {
            movePeriod(-1);
            return;
        } else if (event.target.closest("[data-activity-calendar-next]")) {
            movePeriod(1);
            return;
        } else {
            const mode = event.target.closest("[data-activity-calendar-mode]");
            const day = event.target.closest("[data-activity-calendar-date]");
            if (mode) {
                viewMode = mode.dataset.activityCalendarMode;
                viewDate = dateAtNoon(selectedDate);
            } else if (day) {
                selectedDate = day.dataset.activityCalendarDate;
                viewDate = dateAtNoon(selectedDate);
            } else return;
        }
        renderCalendar();
    });

    page.addEventListener("change", event => {
        const input = event.target.closest("[data-activity-calendar-month-input]");
        if (!input?.value) return;
        const [year, month] = input.value.split("-").map(Number);
        if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) return;
        viewDate = new Date(year, month - 1, 1, 12);
        selectedDate = localDate(viewDate);
        renderCalendar();
    });
    page.addEventListener("keydown", event => {
        if (event.key === "Escape") closeActivityCalendar();
    });

    // Horizontal swipes change one week/month; vertical gestures always
    // remain free to scroll the calendar and the selected day's details.
    const grid = page.querySelector("[data-activity-calendar-grid]");
    let touchOrigin = null;
    grid.addEventListener("touchstart", event => {
        touchOrigin = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    }, { passive: true });
    grid.addEventListener("touchcancel", () => { touchOrigin = null; }, { passive: true });
    grid.addEventListener("touchend", event => {
        const start = touchOrigin;
        touchOrigin = null;
        const end = event.changedTouches[0];
        if (!start || !end) return;
        const dx = end.clientX - start.x, dy = end.clientY - start.y;
        if (Math.abs(dx) < 55 || Math.abs(dx) <= Math.abs(dy) * 1.5) return;
        if (event.cancelable) event.preventDefault();
        movePeriod(dx < 0 ? 1 : -1);
    }, { passive: false });

    renderCalendar();
    page.querySelector("[data-activity-calendar-close]")?.focus?.({ preventScroll: true });
}

[
    "levelup:nutrition-phase-updated",
    "levelup:maintenance-check-in-updated",
    "levelup:weekly-calorie-review-readiness",
    "levelup:calorie-target-applied",
    "levelup:workout-history-updated",
    "levelup:weight-updated"
].forEach(name => window.addEventListener(name, renderCalendar));

window.addEventListener("storage", event => {
    if ([WEIGHT_STORAGE_KEY, SESSION_STORAGE_KEY, PHASE_STORAGE_KEY, CHECK_STATE_KEY, HOLD_STORAGE_KEY].includes(event.key)) renderCalendar();
});
