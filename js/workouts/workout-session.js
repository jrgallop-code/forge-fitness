import { dayIdentity, sessionDayIdentity } from './routine-day-identity.js';
import { cancelNativeAlarm, reconcileNativeRestAlarms } from "../core/native-capabilities.js?v=lock-screen-timers-3";
import { isSetEntryField, focusNextWorkingSet, revealWorkingSetField } from "./logger-set-entry-focus.js?v=next-set-keyboard-1";
import { allowProgramAction } from "./program-access.js";
import { recordedSetDefaults } from "./recorded-set-defaults.js";
import { plannedSessionFields, sessionTargetState } from './routine-builder-model.js';
import { showCompletedWorkoutRecap } from "./workout-complete-recap.js?v=completion-flow-20261012-square-recap-1-social-export-3-stories";
import { isStaticHold, holdTrackingType, holdTarget, holdTimeField, holdLoadControl, holdTimerControl, bindHoldRows, stopHoldTimer } from "./static-holds.js";
import { renderCircuitRounds, bindCircuitRounds } from "./circuit-round-logger.js";
import { showCircuitCompletion } from './circuit-completion.js';
import { ensureCircuitStyles } from './circuit-styles.js';
import { CIRCUIT_PROGRESS_NOTE, isCircuit, readCircuitSessions, sessionStorageKey, tagCircuitSession, circuitPreviousPerformance } from './circuit-history.js';
import { captureSetSong, finishSongCaptures, clearSetSong, watchMusicSession } from "../music/spotify.js";
import { createResumedWorkout, resumeProgressionHistory } from "./workout-resume.js?v=resume-workout-1";
import { getBadgeWeeklyTarget } from '../goals/lifting-goals-engine.js';
import "./exercise-library-expansion.js?v=exercise-library-expansion-1";
import "./machine-profile-ui.js?v=machine-profile-sheet-ios-1-stable-placement-icon-1";

import {
    getExerciseById
}
from "./exercise-library.js?v=exercise-library-catalogue-2";
import { classifyWorkoutSource } from "./workout-source.js?v=workout-source-stats-1";
import { openWorkoutMode } from "./workout-mode.js?v=pinned-header-1";
import { ensureCompactHeader, compactDurationText } from "./logger-compact-header.js?v=pinned-header-1-live-summary-3";
import { refreshLiveWorkoutSummary } from "./logger-live-summary.js?v=live-summary-3";
import {
    UNIT_KINDS,
    canonicalInputValue,
    displayMass,
    formatMass as formatUnitMass,
    massUnit
} from "../core/unit-system.js?v=granular-units-1";

import {
    repairWorkoutSessionList,
    resolveSessionExerciseIdentity
}
from "./session-exercise-identity.js?v=repair-generic-exercise-1";

import {
    getLastEquipmentProfile,
    supportsEquipmentProfiles
}
from "./equipment-profiles.js?v=equipment-profiles-1";


const SESSION_STORAGE_KEY =
    "forge_workout_sessions";

export const ACTIVE_WORKOUT_STORAGE_KEY =
    "level_up_active_workout";

const PLAN_STORAGE_KEY =
    "forge_workout_plans";


// Older cache-busted imports can instantiate this module more than once.
// Keep the real workout clock and listener ownership shared per app window.
const runtime = window.__levelUpWorkoutClockRuntime ??= { interval: null, initialized: false };


export function initializeWorkoutRuntime() {

    if (runtime.initialized) {
        resumeRuntimeTimers();
        return;
    }


    runtime.initialized = true;

    document.addEventListener(
        "visibilitychange",
        () => {
            if (!document.hidden) {
                checkRestTimerExpiry();
                updateTimerDisplays();
            }
        }
    );

    window.addEventListener(
        "focus",
        () => {
            checkRestTimerExpiry();
            updateTimerDisplays();
        }
    );

    window.addEventListener(
        "levelup:units-changed",
        () => {
            if (document.getElementById("workout-session-logger") && getActiveWorkout()) {
                openActiveWorkout();
            }
        }
    );

    resumeRuntimeTimers();

}


export function initializeActiveWorkoutUI() {

    renderActiveWorkoutBanner();

    if (getActiveWorkout()) {
        openActiveWorkout();
    }

    resumeRuntimeTimers();

}


export function getLastWorkoutForPlan(planId) {

    return resumeProgressionHistory(getSavedSessions(), getActiveWorkout())
        .filter(session =>
            session.planId === planId
        )
        .sort(compareSessionsNewest)[0] ||
        null;

}


export function getActiveWorkout() {

    try {
        const parsed =
            JSON.parse(
                localStorage.getItem(
                    ACTIVE_WORKOUT_STORAGE_KEY
                ) ||
                "null"
            );

        return parsed &&
            typeof parsed === "object" &&
            parsed.status === "in_progress"
                ? parsed
                : null;
    }
    catch {
        return null;
    }

}


export function getWorkoutSessions() {
    return [...getSavedSessions(), ...readCircuitSessions()];
}


export function openWorkoutLogger(plan, preferredDayIndex = 0, { startImmediately = Array.isArray(plan?.days) && plan.days.length === 1 && Boolean(plan.days[0]?.exercises?.length) } = {}) {
    if (!allowProgramAction(plan)) return;

    const active =
        getActiveWorkout();


    if (active) {
        const replace =
            window.confirm(
                `You already have "${active.planName || "a workout"}" in progress. Discard it and start another workout?`
            );

        if (!replace) {
            openActiveWorkout();
            return;
        }

        clearActiveWorkout();
    }


    if (startImmediately) {
        const index = Number(preferredDayIndex);
        const day = plan?.days?.[index];
        if (!Number.isInteger(index) || !day?.exercises?.length) return;
        // Create the active session before mounting any logger markup. This
        // avoids rendering the Begin screen or its controls even for one frame.
        const activePlan = !isCircuit(plan) && day.trainingContext === "circuit"
            ? {...plan, trainingContext:"circuit", circuitId:plan.id + ":day:" + index, rounds:day.rounds, circuitRestSeconds:day.circuitRestSeconds}
            : plan;
        const session = createActiveSession(activePlan, null, index);
        renderWorkoutLogger({plan:activePlan, session, editingSessionId:null});
        return;
    }

    renderWorkoutLogger({
        plan,
        session: null,
        editingSessionId: null,
        preferredDayIndex
    });

}


export function openActiveWorkout() {

    const active =
        getActiveWorkout();

    if (!active) {
        return false;
    }


    renderWorkoutLogger({
        plan:
            active.planSnapshot,
        session:
            active,
        editingSessionId:
            null
    });

    return true;

}


export function resumeCompletedWorkout(sessionId) {
    const active = getActiveWorkout();
    if (active) {
        if (active.resumedFromSessionId === sessionId) return openActiveWorkout();
        if (window.confirm(`"${active.planName || "Another workout"}" is already active. Open it instead? Finish or discard it before resuming this workout.`)) openActiveWorkout();
        return false;
    }
    const completed = getWorkoutSessions().find(item => item.id === sessionId);
    if (!completed) return false;
    const plan = getPlanForSession(completed);
    if (!plan?.days?.length) return false;
    const normalized = createEditableSession(completed, plan);
    const resumed = createResumedWorkout(normalized, plan);
    // Keep the original saved record untouched until this active session is completed.
    resumed.resumedCompletedSnapshot = clone(completed);
    saveActiveWorkout(resumed);
    window.dispatchEvent(new CustomEvent("levelup:workout-resumed", { detail: { sessionId } }));
    openActiveWorkout();
    resumeRuntimeTimers();
    return true;
}

export function openCompletedWorkoutForEdit(sessionId) {

    const session =
        getWorkoutSessions()
            .find(item =>
                item.id === sessionId
            );

    if (!session) {
        return false;
    }


    const plan =
        getPlanForSession(session);


    renderWorkoutLogger({
        plan,
        session:
            createEditableSession(
                session,
                plan
            ),
        editingSessionId:
            session.id
    });

    return true;

}


export function deleteCompletedWorkout(sessionId) {

    const session =
        getWorkoutSessions()
            .find(item =>
                item.id === sessionId
            );

    if (!session) {
        return false;
    }


    const confirmed =
        window.confirm(
            `Delete "${session.planName || "this workout"}" from ${formatWorkoutDate(session.date)}? This cannot be undone.`
        );

    if (!confirmed) {
        return false;
    }


    localStorage.setItem(
        sessionStorageKey(session),
        JSON.stringify(
            getWorkoutSessions().filter(item => sessionStorageKey(item) === sessionStorageKey(session))
                .filter(item =>
                    item.id !== sessionId
                )
        )
    );

    return true;

}


export function discardActiveWorkout() {

    const active =
        getActiveWorkout();

    if (!active) {
        return true;
    }


    const confirmed =
        window.confirm(
            active.resumedFromSessionId ? `Discard the changes to "${active.planName || "workout"}"? Your original completed workout will be kept.` : `Discard the unfinished "${active.planName || "workout"}"? The recorded sets will be removed.`
        );

    if (!confirmed) {
        return false;
    }


    for (const exercise of active.exercises || []) for (const set of exercise.sets || []) stopHoldTimer(set);
    clearActiveWorkout();
    return true;

}


function renderWorkoutLogger({
    plan,
    session,
    editingSessionId,
    preferredDayIndex = 0
}) {

    if (isCircuit(plan)) ensureCircuitStyles();
    const days =
        Array.isArray(plan?.days)
            ? plan.days
            : [];

    if (!days.length) {
        window.alert(
            "This workout has no training days to log."
        );
        return;
    }


    const previousLogger = document.getElementById("workout-session-logger");
    const previousMode = previousLogger?.closest("#levelup-workout-mode");
    const preserveScroll = Boolean(!editingSessionId && session?.id && previousLogger?.__levelUpSession?.id === session.id && previousMode);
    const previousScroll = preserveScroll ? previousMode.scrollTop : 0;
    const viewportTop = preserveScroll ? previousMode.getBoundingClientRect().top : 0;
    const previousAnchor = preserveScroll ? [...previousLogger.querySelectorAll(".session-exercise-card")].find(card =>
        !card.hidden && card.getBoundingClientRect().bottom > (previousLogger.querySelector('.logger-compact-workout-header')?.getBoundingClientRect().bottom || viewportTop + 100)) : null;
    const anchorIndex = previousAnchor?.dataset.exerciseIndex;
    const anchorId = previousAnchor?.dataset.exerciseId;
    const anchorOffset = previousAnchor ? previousAnchor.getBoundingClientRect().top - viewportTop : null;
    previousLogger?.remove();


    const logger =
        document.createElement("section");

    logger.id =
        "workout-session-logger";
    logger.className =
        "plan-builder workout-session-logger";
    logger.dataset.trainingContext = isCircuit(plan) ? "circuit" : "lifting";
    logger.dataset.editingSessionId =
        editingSessionId || "";


    const initialDayIndex =
        Number(session?.trainingDayIndex ?? preferredDayIndex) || 0;


    logger.innerHTML = `
        <div class="builder-heading">
            <div>
                <span class="eyebrow">
                    ${editingSessionId ? "EDIT WORKOUT" : session ? "ACTIVE WORKOUT" : "START WORKOUT"}
                </span>
                <h3>${escapeHtml(plan.name || "My Workout Plan")}</h3>
                <p>${isCircuit(plan) ? CIRCUIT_PROGRESS_NOTE : editingSessionId ? "Update the saved workout without creating a duplicate." : "Your progress saves automatically on this device."}</p>
            </div>
        </div>

        ${isCircuit(plan) ? `<div class="circuit-session-header"><label class="circuit-rest-control">Rest between rounds<select data-circuit-session-rest>${[0,30,60,90,120,180].map(seconds => `<option value="${seconds}" ${seconds === Number(plan.circuitRestSeconds) ? "selected" : ""}>${seconds ? seconds + " sec" : "Off"}</option>`).join("")}</select></label><p>${plan.rounds} rounds · Complete exercises in order. Rest only after a full round.</p><div class="circuit-progress-note">${CIRCUIT_PROGRESS_NOTE}</div></div>` : ""}
        <div class="workout-session-status">
            <div>
                <span>Workout duration</span>
                <strong id="workout-duration-display">${editingSessionId ? formatDuration(Number(session?.durationMs) || Number(session?.durationMinutes) * 60000 || 0) : "00:00:00"}</strong>
            </div>
            <div class="workout-timer-actions">
                <button id="pause-workout-timer" class="secondary-btn" type="button">Pause</button>
                <button id="resume-workout-timer" class="secondary-btn" type="button" hidden>Resume</button>
            </div>
        </div>

        <div class="workout-start-fields">
            <label>
                Training Day
                <select id="session-day-select" ${session ? "disabled" : ""}>
                    ${days.map((day, index) => `
                        <option value="${index}" ${index === initialDayIndex ? "selected" : ""}>
                            ${escapeHtml((day.name || `Day ${index + 1}`) + (day.trainingContext === "circuit" ? ` · Circuit (${day.rounds} rounds)` : ""))}
                        </option>
                    `).join("")}
                </select>
            </label>

            <label>
                Workout Date
                <input id="session-date" type="date" value="${escapeHtml(session?.date || getLocalDateValue())}">
            </label>
        </div>

        ${session
            ? ""
            : `<button id="begin-session-btn" class="primary-btn" type="button">${isCircuit(plan) ? 'Begin Circuit' : 'Begin Workout'}</button>`}

        <div id="session-exercises"></div>
        <div id="session-message" class="workout-message" aria-live="polite"></div>
    `;


    if (editingSessionId) {
        document
            .querySelector(".workout-page")
            ?.appendChild(logger);
    }
    else {
        // Mount directly into the fixed workout surface. Moving the logger here
        // on a later animation frame caused the underlying Workout page to flash.
        openWorkoutMode(logger);
    }


    logger.querySelector("[data-circuit-session-rest]")?.addEventListener("change", event => {
        plan.circuitRestSeconds = Number(event.target.value);
        const active = getActiveWorkout();
        if (active && !editingSessionId) { active.planSnapshot.circuitRestSeconds = plan.circuitRestSeconds; saveActiveWorkout(active); }
    });
    bindWorkoutTimerButtons(logger);

    logger
        .querySelector("#session-date")
        ?.addEventListener(
            "change",
            event => {
                const active = getActiveWorkout();
                if (active && !editingSessionId) {
                    active.date = event.target.value;
                    saveActiveWorkout(active);
                }
            }
        );


    if (session) {
        renderSessionExercises({
            plan,
            logger,
            session,
            editingSessionId
        });
    }
    else {
        logger
            .querySelector("#begin-session-btn")
            ?.addEventListener(
                "click",
                () => {
                    const selectedIndex = Number(logger.querySelector("#session-day-select")?.value || 0);
                    const selectedDay = plan.days[selectedIndex];
                    if (!isCircuit(plan) && selectedDay?.trainingContext === "circuit") {
                        const circuitPlan = {...plan, trainingContext:"circuit", circuitId:plan.id + ":day:" + selectedIndex, rounds:selectedDay.rounds, circuitRestSeconds:selectedDay.circuitRestSeconds};
                        const created = createActiveSession(circuitPlan, logger);
                        renderWorkoutLogger({plan:circuitPlan,session:created,editingSessionId:null});
                        return;
                    }
                    const created =
                        createActiveSession(
                            plan,
                            logger
                        );
                    renderSessionExercises({
                        plan,
                        logger,
                        session: created,
                        editingSessionId: null
                    });
                }
            );
    }


    updateTimerDisplays();

    if (editingSessionId) {
        const display =
            logger.querySelector("#workout-duration-display");
        if (display) {
            display.textContent =
                formatDuration(
                    Number(session.durationMs) ||
                    Number(session.durationMinutes) * 60000 ||
                    0
                );
        }
    }

    const workoutMode = logger.closest("#levelup-workout-mode");
    if (workoutMode) {
        workoutMode.scrollTop = previousScroll;
        if (preserveScroll) requestAnimationFrame(() => {
            if (!logger.isConnected) return;
            const anchor = [...logger.querySelectorAll(".session-exercise-card")].find(card =>
                card.dataset.exerciseIndex === anchorIndex && card.dataset.exerciseId === anchorId);
            if (anchor && anchorOffset !== null) {
                workoutMode.scrollTop += anchor.getBoundingClientRect().top - workoutMode.getBoundingClientRect().top - anchorOffset;
            } else workoutMode.scrollTop = previousScroll;
        });
    }
    else {
        logger.scrollIntoView({
            behavior: "auto",
            block: "start"
        });
    }

}


function createActiveSession(plan, logger, preferredDayIndex = 0) {

    const dayIndex =
        Number(
            logger?.querySelector("#session-day-select")?.value ??
            preferredDayIndex
        );

    const day =
        plan.days[dayIndex];

    const session = {
        badgeWeeklyTarget: getBadgeWeeklyTarget(),
        badgeLocalStartMinutes: new Date().getHours()*60+new Date().getMinutes(),
        id:
            `active-${Date.now()}`,
        status:
            "in_progress",
        date:
            logger?.querySelector("#session-date")?.value ||
            getLocalDateValue(),
        planId:
            plan.id,
        planName:
            plan.name,
        planSnapshot:
            clone(plan),
        trainingDayIndex:
            dayIndex,
        trainingDayId: day?.routineDayId,
        trainingDayName:
            day?.name ||
            `Day ${dayIndex + 1}`,
        startedAt:
            new Date().toISOString(),
        accumulatedMs:
            0,
        pausedAt:
            null,
        exercises:
            createExerciseState(day),
        currentExerciseIndex:
            0,
        currentSetIndex:
            0,
        restTimer:
            null
    };


    ensureTimedCircuitExercises(plan, session);
    tagCircuitSession(session, plan);
    saveActiveWorkout(session);
    window.dispatchEvent(new CustomEvent("levelup:workout-started", {detail:{sessionId:session.id}}));
    resumeRuntimeTimers();
    return session;

}


// Circuit cardio uses one duration record per round, never the standalone cardio form.
function ensureTimedCircuitExercises(plan, session) {
    const day = plan.days?.[Number(session.trainingDayIndex) || 0];
    if (!day || day.trainingContext !== "circuit") return;
    const rounds = Math.max(1, Number(day.rounds || plan.rounds) || 1);
    for (const [index, planned] of (day.exercises || []).entries()) {
        const definition = getExerciseById(planned.id);
        if (!(definition?.type === "cardio" || definition?.trackingType === "notes" || planned.circuitCardio)) continue;
        const state = session.exercises.find(e => e.exerciseId === planned.id);
        const target = Number(planned.circuitDurationSeconds) || parseInt(planned.reps, 10) || 120;
        const existing = state || {exerciseId: planned.id, ...exerciseStateMetadata(definition, planned)};
        existing.trackingType = "duration";
        existing.circuitCardio = true;
        existing.sets = Array.from({length: rounds}, (_, r) => ({weight:null,reps:null,durationSeconds:null,completed:false,...existing.sets?.[r],targetReps:target + " sec"}));
        if (!state) session.exercises.splice(index,0,existing);
    }
    tagCircuitSession(session,plan);
}

function createExerciseState(day) {

    return (day?.exercises || [])
        .map(plannedExercise => {
            const exercise =
                getExerciseById(
                    plannedExercise.id
                );

            if ((exercise?.trackingType === "notes" || plannedExercise.cardioTarget?.durationMinutes) && plannedExercise.trackingType !== "duration" && !(day.trainingContext === "circuit" && (exercise?.type === "cardio" || plannedExercise.circuitCardio))) {
                return {
                    exerciseId: plannedExercise.id,
                    ...exerciseStateMetadata(exercise, plannedExercise),
                    ...plannedSessionFields(plannedExercise),
                    trackingType: "notes",
                    durationMinutes: null,
                    distance: "",
                    rpe: null,
                    notes: "",
                    sets: []
                };
            }

            const setCount =
                Math.max(
                    1,
                    Number(plannedExercise.sets) || 1
                );

            return {
                exerciseId: plannedExercise.id,
                ...exerciseStateMetadata(exercise, plannedExercise),
                trackingType: day.trainingContext === "circuit" && (exercise?.type === "cardio" || plannedExercise.circuitCardio) ? "duration" : holdTrackingType(plannedExercise),
                notes: "",
                ...getInitialEquipmentProfile(exercise),
                ...plannedSessionFields(plannedExercise),
                warmupSets: (plannedExercise.warmupTargets || []).map(t => ({weight:null,reps:null,completed:false,targetWeight:t.weight,targetReps:t.reps})),
                sets:
                    Array.from(
                        { length: setCount },
                        (_, targetIndex) => ({
                            ...sessionTargetState(plannedExercise, targetIndex),
                            weight: null,
                            reps: null,
                            durationSeconds: null,
                            loadMode: isStaticHold(plannedExercise) ? "bodyweight" : undefined,
                            rir: null,
                            completed: false
                        })
                    )
            };
        });

}

function exerciseStateMetadata(definition, plannedExercise = {}) {
    const name = definition?.name || plannedExercise?.name || plannedExercise?.exerciseName || "";
    return {
        name,
        exerciseName: name,
        supersetGroup: plannedExercise.supersetGroup || null,
        muscleGroup: definition?.muscleGroup || plannedExercise?.muscleGroup || "",
        type: definition?.type || plannedExercise?.type || "",
        equipment: definition?.equipment || plannedExercise?.equipment || ""
    };
}

function enrichCompletedExercise(exercise, plannedExercise = {}) {
    const identity = resolveSessionExerciseIdentity(exercise, plannedExercise);
    return {
        ...exercise,
        ...identity,
        supersetGroup: plannedExercise.supersetGroup || null,
        sets: (exercise?.sets || []).map(normalizeSavedSet)
    };
}

function normalizeRirValue(value) {
    if (value === null || value === "" || value === undefined) return null;
    const numeric = Number(value);
    return Number.isFinite(numeric)
        ? Math.min(4, Math.max(0, Math.round(numeric)))
        : null;
}

function normalizeSavedSet(set = {}) {
    return {
        ...set,
        rir: normalizeRirValue(set.rir)
    };
}


function renderSessionExercises({
    plan,
    logger,
    session,
    editingSessionId
}) {

    logger
        .querySelector("#begin-session-btn")
        ?.remove();

    const dayIndex =
        Number(session.trainingDayIndex) || 0;
    const day =
        plan.days[dayIndex] ||
        { exercises: [] };
    const container =
        logger.querySelector("#session-exercises");

    if (!container) {
        return;
    }

    if (isCircuit(plan) && day.trainingContext === "circuit") {
        ensureTimedCircuitExercises(plan, session);
        if (!editingSessionId) saveActiveWorkout(session);
    }

    // Runtime controls use this in-memory session for both an active workout and
    // a completed workout being edited. Completed edits are only written back
    // when the user presses Update Saved Workout.
    logger.__levelUpSession = session;
    // Bind Finish before optional logger enhancements can fail. Both visible
    // Finish buttons use this one delegated handler, even if their DOM changes.
    bindWorkoutCompletion({ plan, logger, session, editingSessionId });
    // Build the header in the same render as the logger, before scroll restoration.
    ensureCompactHeader(logger);
    logger.__levelUpPlan = plan;
    logger.__levelUpEquipmentContext = {
        plan,
        session,
        editingSessionId
    };
    bindEquipmentProfileEvents(logger);

    const previousHistory = String(plan.id).startsWith('level-up-circuit-') ? null :
        previousPerformanceHistory(plan.id, dayIndex, editingSessionId || session.resumedFromSessionId, dayIdentity(day,dayIndex));

    container.innerHTML = `
        ${editingSessionId ? "" : renderRestTimerPanel(session)}

        ${(day.exercises || []).map((plannedExercise, exerciseIndex) => {
            const exercise =
                getExerciseById(plannedExercise.id);
            const state =
                session.exercises?.[exerciseIndex] ||
                createExerciseState({ exercises: [plannedExercise] })[0];
            const previous =
                getPreviousPerformance(
                    plan.id,
                    dayIndex,
                    plannedExercise.id,
                    state.equipmentProfileId,
                    editingSessionId || session.resumedFromSessionId,
                    previousHistory
                );

            if (isStaticHold(plannedExercise)) state.trackingType = "duration";
            if (state.trackingType === "notes") {
                return `
                    <article class="session-exercise-card cardio-session-card" data-exercise-index="${exerciseIndex}" data-exercise-id="${escapeHtml(plannedExercise.id || "")}" data-tracking-type="notes">
                        <h4>${escapeHtml(exercise?.name || "Cardio")}</h4>
                        <p class="session-target">${plannedExercise.cardioTarget?.durationMinutes ? `Target: ${escapeHtml(plannedExercise.cardioTarget.durationMinutes)} min${plannedExercise.cardioTarget.distance ? ` · ${escapeHtml(plannedExercise.cardioTarget.distance)}` : ""}` : "Record your cardio time, with optional distance, effort and notes."}</p>${plannedExercise.notes ? `<div class="session-routine-note"><small>ROUTINE NOTE</small><br>${escapeHtml(plannedExercise.notes)}</div>` : ""}${plannedExercise.cardioTarget?.details ? `<p class="session-planned-extras">${escapeHtml(plannedExercise.cardioTarget.details)}</p>` : ""}
                        <div class="previous-performance"><strong>Previous workout</strong><span>${escapeHtml(formatCardioPrevious(previous))}</span></div>
                        <div class="cardio-metrics-grid cardio-metrics-grid-with-rpe">
                            <label>Time (minutes)
                                <input class="session-cardio-duration" type="number" inputmode="decimal" min="0" step="0.1" value="${state.durationMinutes ?? ""}" placeholder="${escapeHtml(plannedExercise.cardioTarget?.durationMinutes || 20)}">
                            </label>
                            <label>Distance (optional)
                                <input class="session-cardio-distance" type="text" maxlength="40" value="${escapeHtml(state.distance || "")}" placeholder="${escapeHtml(plannedExercise.cardioTarget?.distance || "5 km, 3 mi or 1500 m")}">
                            </label>
                            <label>Effort (RPE)
                                <input class="session-cardio-rpe" type="number" inputmode="decimal" min="1" max="10" step="0.5" value="${state.rpe ?? ""}" placeholder="${escapeHtml(plannedExercise.cardioTarget?.rpe || "1–10")}">
                            </label>
                        </div>
                        <label class="cardio-notes-label">Notes (optional)
                            <textarea class="session-cardio-notes" maxlength="500" placeholder="Pace, resistance, intervals…">${escapeHtml(state.notes || "")}</textarea>
                        </label>
                    </article>
                `;
            }

            return `
                <article class="session-exercise-card" data-exercise-index="${exerciseIndex}" data-exercise-id="${escapeHtml(plannedExercise.id || "")}" data-equipment-profile-id="${escapeHtml(state.equipmentProfileId || "default")}" data-tracking-type="${isStaticHold(plannedExercise) ? "duration" : "reps"}">
                    <h4>${escapeHtml(exercise?.name || "Exercise")}</h4>
                    <p class="session-target">Target: ${state.sets.length} ${isCircuit(plan) ? "rounds" : "sets"} × ${escapeHtml(isStaticHold(plannedExercise) ? holdTarget(plannedExercise.reps, "—") : (plannedExercise.reps || "—") + " reps")}</p>
                    ${plannedExercise.notes ? `<div class="session-routine-note"><small>ROUTINE NOTE</small><br>${escapeHtml(plannedExercise.notes)}</div>` : ""}
                    ${(plannedExercise.warmupTargets || []).length ? `<p class="session-planned-extras">${plannedExercise.warmupTargets.length} warm-up sets planned</p>` : ""}
                    <div class="session-lifting-note ${String(state.notes || "").trim() ? "has-note" : ""}">
                        <button class="session-note-preview" type="button" aria-expanded="false">
                            <span class="session-note-empty-icon" aria-hidden="true">+</span>
                            <svg class="session-note-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h8l3 3v14H6.5z"></path><path d="M14.5 3.5v4h4M9 12h6M9 15.5h6"></path></svg>
                            <span class="session-note-copy">${String(state.notes || "").trim() ? escapeHtml(String(state.notes).trim()) : "Add exercise note"}</span>
                            <span class="session-note-empty-hint">Optional</span>
                            <svg class="session-note-edit-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 16.5-1 3.5 3.5-1L18 8.5 14.5 5zM13.5 6l3.5 3.5"></path></svg>
                        </button>
                        <div class="session-note-editor" hidden>
                            <textarea class="session-rep-notes" maxlength="500" placeholder="Technique, setup, machine setting, pain, cues…">${escapeHtml(state.notes || "")}</textarea>
                            <div class="session-note-editor-actions"><small>Saved automatically</small><button class="session-note-done" type="button">Done</button></div>
                        </div>
                    </div>
                    <div class="previous-performance"><strong>Previous workout</strong><span>${formatPrevious(previous)}</span></div>
                    ${isStaticHold(plannedExercise) ? holdLoadControl(state) : ""}
                    <div class="session-set-header"><span>Set</span><span>Last Workout</span><span>Weight (${massUnit(UNIT_KINDS.LIFTING_WEIGHT)})</span><span>${isStaticHold(plannedExercise) ? "Time (sec)" : "Reps"}</span></div>
                    ${state.sets.map((set, setIndex) => {
                        const previousSet =
                            previous?.sets?.[setIndex];
                        return `
                            <div class="session-set-row ${set.completed ? "completed" : ""}" data-set-index="${setIndex}" data-routine-target-weight="${set.targetWeight ?? ""}" data-routine-target-reps="${escapeHtml(set.targetReps || "")}" ${isStaticHold(plannedExercise) ? `data-hold-set="${setIndex}"` : ""}>
                                <strong>${setIndex + 1}</strong>
                                <span class="previous-set-value">${previousSet ? formatPreviousSet(previousSet) : "Hasn't started"}</span>
                                <input class="session-weight" type="number" inputmode="decimal" min="0" step="0.5" value="${set.weight ?? ""}" placeholder="${set.targetWeight ?? previousSet?.weight ?? "Weight"}" aria-label="Set ${setIndex + 1} weight">
                                ${isStaticHold(plannedExercise) ? holdTimeField(set, setIndex) : `<input class="session-reps" type="number" inputmode="numeric" min="0" step="1" value="${set.reps ?? ""}" placeholder="${escapeHtml(set.targetReps || previousSet?.reps || "Reps")}" aria-label="Set ${setIndex + 1} reps">`}
                                <button class="complete-set-btn secondary-btn" type="button">${set.completed ? "✓ Completed" : "Complete Set"}</button>
                            </div>
                        `;
                    }).join("")}
                    ${isStaticHold(plannedExercise) ? holdTimerControl() : ""}
                </article>
            `;
        }).join("")}

        <div class="session-completion-actions">
            <button id="save-session-btn" class="primary-btn" type="button">
                ${editingSessionId ? "Update Saved Workout" : "Complete Workout"}
            </button>
            ${editingSessionId ? "" : '<button id="discard-session-btn" class="secondary-btn" type="button">Discard Workout</button>'}
        </div>
    `;


    if (isCircuit(plan)) {
        container.innerHTML = `${editingSessionId ? '' : renderRestTimerPanel(session)}${renderCircuitRounds({plan, session, exerciseName:id=>getExerciseById(id)?.name || 'Exercise', unit:massUnit(UNIT_KINDS.LIFTING_WEIGHT)})}<div class="session-completion-actions"><button id="save-session-btn" class="primary-btn" type="button">${editingSessionId ? 'Update Saved Circuit' : 'Complete Circuit'}</button>${editingSessionId ? '' : '<button id="discard-session-btn" class="secondary-btn" type="button">Discard Circuit</button>'}</div>`;
        bindCircuitRounds({container,session,editing:Boolean(editingSessionId),inputValue:canonicalInputValue,startRest:startRestTimer,restSeconds:()=>Number(getActiveWorkout()?.planSnapshot?.circuitRestSeconds ?? plan.circuitRestSeconds)||0,persist:()=>{
            if (!editingSessionId) {
                const latest=getActiveWorkout(); if(latest?.id!==session.id)return;
                session.restTimer=latest.restTimer;session.planSnapshot=latest.planSnapshot;
                saveActiveWorkout(session);
            }
        }});
    } else {
    bindSessionInputs({
        logger,
        session,
        editingSessionId
    });

    }

    if (editingSessionId && !isCircuit(plan)) {
        bindEditWorkoutExerciseControls({
            plan,
            logger,
            session,
            editingSessionId
        });
    }

    if (!editingSessionId) {
        bindRestTimerControls(logger);
    }

    logger
        .querySelector("#discard-session-btn")
        ?.addEventListener(
            "click",
            () => {
                if (discardActiveWorkout()) {
                    logger.remove();
                    renderActiveWorkoutBanner();
                }
            }
        );

    updateTimerDisplays();

}


// Supersets toggle completion in their own set handler. Keep the rendered
// set flags in sync for the current workout before the single canonical save.
// Never copy rows from a different exercise or an outdated logger.
function reconcileSupersetCompletion(session, plan, logger) {
    const day = plan?.days?.[Number(session.trainingDayIndex) || 0];
    if (isCircuit(plan) || !day?.exercises?.some(item => item?.supersetGroup)) return;
    for (const card of logger.querySelectorAll(".session-exercise-card[data-exercise-index]")) {
        const exercise = session.exercises?.[Number(card.dataset.exerciseIndex)];
        if (!exercise || String(exercise.exerciseId) !== String(card.dataset.exerciseId)) continue;
        for (const row of card.querySelectorAll(".session-set-row[data-set-index]")) {
            const set = exercise.sets?.[Number(row.dataset.setIndex)];
            if (set && row.querySelector(".complete-set-btn")) set.completed = row.classList.contains("completed");
        }
    }
}

// Every re-render replaces the completion handler; a stale listener must not
// finalize an older snapshot after a resume, update, or equipment change.
function bindWorkoutCompletion({ plan, logger, session, editingSessionId }) {
    if (logger.__levelUpCompletionHandler) {
        logger.removeEventListener("levelup:complete-workout-requested", logger.__levelUpCompletionHandler);
    }
    // A new render can replace the logger during an asynchronous native music
    // callback. Lock by session across all cache-busted module instances.
    const completionLocks = window.__levelUpWorkoutCompletionLocks ??= new Set();
    const lockKey = editingSessionId || session.id;
    const currentLogger = () => {
        const mounted = document.getElementById("workout-session-logger");
        return mounted?.__levelUpSession?.id === session.id ? mounted : logger;
    };
    const report = text => {
        const target = currentLogger();
        const message = target.querySelector("#session-message");
        if (message && target.isConnected) {
            message.textContent = text;
            const header = target.querySelector(".logger-compact-workout-header");
            if (header) header.after(message);
        } else if (typeof window.alert === "function") window.alert(text);
    };
    const completeWorkout = async () => {
        if (completionLocks.has(lockKey)) return;
        completionLocks.add(lockKey);
        try {
            const target = currentLogger();
            target.__levelUpFlushWorkoutDraft?.();
            const active = editingSessionId ? session : getActiveWorkout();
            if (!active || (!editingSessionId && active.id !== session.id)) {
                report("This workout is no longer the active session. Resume your workout or check History.");
                return;
            }
            const activePlan = editingSessionId ? plan : active.planSnapshot || plan;
            if (!editingSessionId && isCircuit(activePlan) && activePlan.days?.[Number(active.trainingDayIndex)||0]?.trainingContext === "circuit") {
                if (active.exercises.some(e => !e.sets?.length || e.sets.some(s => !s.completed))) {
                    report("Finish all exercises in every round before saving this circuit.");
                    return;
                }
            }
            // Capture completion flags before a timer, superset transition or
            // async music plugin can replace this logger. The durable history
            // write does not depend on any optional native/plugin operation.
            if (!editingSessionId) reconcileSupersetCompletion(active, activePlan, target);
            saveCompletedSession({ plan: activePlan, logger: target, session: active, editingSessionId });
            // Already captured tracks are in the snapshot above; late optional
            // metadata must not delay, undo, or resurrect a completed workout.
            try { Promise.resolve(finishSongCaptures()).catch(error => console.warn("Optional song capture failed", error)); }
            catch (error) { console.warn("Optional song capture failed", error); }
        } catch (error) {
            console.error("Workout completion failed", error);
            report(editingSessionId || getActiveWorkout()?.id === session.id
                ? "Could not finish saving. Your workout has not been discarded. Tap Finish to retry."
                : "Could not open the completed workout. Check History before starting another workout.");
        } finally {
            completionLocks.delete(lockKey);
        }
    };
    logger.__levelUpCompletionHandler = completeWorkout;
    logger.addEventListener("levelup:complete-workout-requested", completeWorkout);
    if (!logger.__levelUpFinishClickBound) {
        logger.__levelUpFinishClickBound = true;
        logger.addEventListener("click", event => {
            const button = event.target.closest?.(".logger-list-finish, #save-session-btn");
            if (!button || button.disabled) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            // The optional coach may cancel only if it actually opened a
            // feedback screen (or exited a deliberate deload preview).
            const before = new CustomEvent("levelup:before-workout-completion", { bubbles: true, cancelable: true });
            if (logger.dispatchEvent(before)) void logger.__levelUpCompletionHandler();
        }, true);
    }
}

function bindEquipmentProfileEvents(logger) {
    if (logger.dataset.equipmentProfileEventsBound === "true") return;
    logger.dataset.equipmentProfileEventsBound = "true";
    logger.addEventListener("levelup:equipment-profile-selected", event => {
        const context = logger.__levelUpEquipmentContext;
        const exerciseIndex = Number(event.detail?.exerciseIndex);
        const profile = event.detail?.profile;
        const state = context?.session?.exercises?.[exerciseIndex];
        if (!context || !state || !profile?.id) return;

        state.equipmentProfileId = profile.id;
        state.equipmentProfileName = profile.name || "Default machine";
        context.session.currentExerciseIndex = exerciseIndex;
        if (!context.editingSessionId) saveActiveWorkout(context.session);

        renderSessionExercises({
            plan: context.plan,
            logger,
            session: context.session,
            editingSessionId: context.editingSessionId
        });
    });
}


function bindEditWorkoutExerciseControls({
    plan,
    logger,
    session,
    editingSessionId
}) {

    const dayIndex =
        Number(session.trainingDayIndex) || 0;
    const day =
        plan.days[dayIndex];

    if (!day) {
        return;
    }

    const rerender = () => {
        session.planSnapshot = clone(plan);
        renderSessionExercises({ plan, logger, session, editingSessionId });
    };

    logger.__levelUpEditApi = {
        rerender,
        addExercise(exerciseId) {
            const exercise = getExerciseById(exerciseId);
            if (!exercise) return false;
            const plannedExercise = {
                id: exercise.id,
                name: exercise.name,
                exerciseName: exercise.name,
                muscleGroup: exercise.muscleGroup || "",
                type: exercise.type || "",
                equipment: exercise.equipment || "",
                trackingType: exercise.trackingType || "reps",
                sets: exercise.trackingType === "notes" ? 1 : 3,
                reps: exercise.recommendedReps || "8-12"
            };
            day.exercises.push(plannedExercise);
            session.exercises.push(createExerciseState({ exercises: [plannedExercise] })[0]);
            session.currentExerciseIndex = session.exercises.length - 1;
            session.currentSetIndex = 0;
            rerender();
            return true;
        },
        addSet(exerciseIndex) {
            const state = session.exercises?.[exerciseIndex];
            const plannedExercise = day.exercises?.[exerciseIndex];
            if (!state?.sets || !plannedExercise) return false;
            state.sets.push({ weight: null, reps: null, rir: null, completed: false });
            plannedExercise.sets = state.sets.length;
            session.currentExerciseIndex = exerciseIndex;
            session.currentSetIndex = state.sets.length - 1;
            rerender();
            return true;
        },
        removeSet(exerciseIndex, setIndex) {
            const state = session.exercises?.[exerciseIndex];
            const set = state?.sets?.[setIndex];
            if (!state?.sets || state.sets.length <= 1 || !set) return false;
            const hasRir = set.rir !== null && set.rir !== "" && set.rir !== undefined;
            const hasData = set.durationSeconds != null || set.weight !== null || set.reps !== null || hasRir || set.completed || (set.dropSets || []).length;
            if (hasData && !window.confirm(`Remove set ${setIndex + 1} and its recorded data?`)) return false;
            stopHoldTimer(set);
            state.sets.splice(setIndex, 1);
            day.exercises[exerciseIndex].sets = state.sets.length;
            session.currentExerciseIndex = exerciseIndex;
            session.currentSetIndex = Math.max(0, Math.min(setIndex, state.sets.length - 1));
            rerender();
            return true;
        },
        removeExercise(exerciseIndex) {
            const plannedExercise = day.exercises?.[exerciseIndex];
            if (!plannedExercise || day.exercises.length <= 1) return false;
            const exerciseName = getExerciseById(plannedExercise.id)?.name || "this exercise";
            if (!window.confirm(`Remove ${exerciseName} and its recorded data from this workout?`)) return false;
            for (const set of session.exercises[exerciseIndex]?.sets || []) stopHoldTimer(set);
            day.exercises.splice(exerciseIndex, 1);
            session.exercises.splice(exerciseIndex, 1);
            session.currentExerciseIndex = Math.max(0, Math.min(exerciseIndex, session.exercises.length - 1));
            session.currentSetIndex = 0;
            rerender();
            return true;
        }
    };

}


function renderRestTimerPanel(session) {

    return `
        <section class="rest-timer-panel">
            <div>
                <span class="eyebrow">REST TIMER</span>
                <strong id="rest-timer-display">Ready</strong>
            </div>
            <label>Rest length
                <select id="rest-duration-select">
                    <option value="60">60 seconds</option>
                    <option value="90" selected>90 seconds</option>
                    <option value="120">2 minutes</option>
                    <option value="180">3 minutes</option>
                    <option value="custom">Custom</option>
                </select>
            </label>
            <input id="custom-rest-seconds" type="number" min="5" max="1800" step="5" placeholder="Seconds" hidden>
            <button id="start-rest-timer" class="primary-btn" type="button">Start Rest</button>
            <button id="pause-rest-timer" class="secondary-btn" type="button">Pause</button>
            <button id="resume-rest-timer" class="secondary-btn" type="button">Resume</button>
            <button id="dismiss-rest-timer" class="secondary-btn" type="button">Dismiss</button>
            <button id="enable-rest-notifications" class="secondary-btn" type="button">Enable Notifications</button>
            <p id="notification-support-note">
                Alerts work while the web app is running. Fully closed-app alerts are not guaranteed without a push service.
            </p>
        </section>
    `;

}


function bindSessionInputs({
    logger,
    session,
    editingSessionId
}) {

    watchMusicSession(session);
    // Capture the completion tap while the numeric field still has focus.
    // Preserve keyboard focus and hand it to the next set on a successful log.
    if (!editingSessionId && !isCircuit(session) && !logger.__levelUpSetScrollBound) {
        logger.__levelUpSetScrollBound = true;
        let anchor = null;
        let generation = 0;
        let startY = null;
        const cancel = () => { generation++; anchor = null; };
        logger.__levelUpCancelSetScrollRestore = cancel;
        logger.addEventListener("pointerdown", event => {
            const row = event.target.closest(".complete-set-btn")?.closest(".session-set-row");
            const mode = logger.closest("#levelup-workout-mode");
            if (!row || !mode) { cancel(); return; }
            const input = document.activeElement;
            const entryField = isSetEntryField(input, row) ? input : null;
            anchor = { row, mode, top: row.getBoundingClientRect().top, input: entryField, at: performance.now() };
            generation++;
            // Touch WebKit may otherwise focus the checkmark and dismiss the IME.
            // Cancelling pointerdown preserves the trusted click (no synthetic click).
            if (entryField && event.isPrimary !== false && event.button === 0 && event.cancelable) event.preventDefault();
        }, true);
        logger.__levelUpContinueSetEntry = row => {
            const saved = anchor;
            const input = saved?.row === row && performance.now() - saved.at <= 1000 ? saved.input : document.activeElement;
            if (!isSetEntryField(input, row)) return false;
            const target = focusNextWorkingSet(row, input);
            if (!target) return false;
            // Focus has already moved synchronously inside the validated checkmark click.
            // Stop the completed-row scroll restore and reveal only the new field.
            cancel();
            const token = generation;
            const mode = logger.closest("#levelup-workout-mode");
            const header = logger.querySelector(".logger-compact-workout-header");
            const reveal = () => {
                if (generation !== token || document.activeElement !== target) return;
                revealWorkingSetField(target, mode, header);
            };
            reveal();
            requestAnimationFrame(reveal);
            // The inline rest timer may mount after the click. Do not refocus.
            setTimeout(reveal, 120);
            return true;
        };
        // Prevent the completion control stealing focus from a numeric field.
        logger.addEventListener("mousedown", event => {
            if (anchor?.input && event.target.closest(".complete-set-btn")) event.preventDefault();
        }, true);
        logger.addEventListener("touchstart", event => { startY = event.touches[0]?.clientY ?? null; }, {passive:true});
        logger.addEventListener("touchmove", event => {
            if (startY !== null && Math.abs((event.touches[0]?.clientY ?? startY) - startY) > 8) cancel();
        }, {passive:true});
        logger.addEventListener("wheel", cancel, {passive:true});
        logger.addEventListener("click", event => {
            const row = event.target.closest(".complete-set-btn")?.closest(".session-set-row");
            const saved = anchor;
            if (!saved || saved.row !== row || performance.now() - saved.at > 1000) return;
            const token = generation;
            const restore = () => {
                if (token !== generation || !saved.row.isConnected || !saved.mode.isConnected ||
                    (saved.row.closest(".session-exercise-card")?.hidden || saved.row.closest(".session-exercise-card")?.dataset.exerciseCollapsed === "true")) return;
                const delta = saved.row.getBoundingClientRect().top - saved.top;
                if (Math.abs(delta) > 1) saved.mode.scrollTop += delta;
            };
            // Cover synchronous row changes, the deferred progression message,
            // and the short native keyboard transition. No observer or interval.
            requestAnimationFrame(restore);
            setTimeout(restore, 120);
            setTimeout(restore, 350);
            setTimeout(() => { if (token === generation) anchor = null; }, 420);
        }, true);
    }
    let draftTimer = null;
    const persist = () => {
        if(draftTimer !== null){clearTimeout(draftTimer);draftTimer=null;}
        if (editingSessionId) return;
        const latest = getActiveWorkout();
        if (latest?.id !== session.id) return;
        // A logger snapshot (including delayed draft/music saves) must never
        // resurrect a skipped timer or overwrite the timer's current deadline.
        session.restTimer = latest.restTimer;
        if (isCircuit(session)) {
            session.planSnapshot = latest.planSnapshot;
            session.exercises.forEach((exercise, i) => exercise.sets?.forEach((set, j) => { set.completed = latest.exercises?.[i]?.sets?.[j]?.completed ?? set.completed; }));
        }
        saveActiveWorkout(session);
    };

    // Keep keystrokes on the in-memory session; commit once after a short typing pause.
    const queueDraft = () => {
        if(editingSessionId)return;
        clearTimeout(draftTimer);
        draftTimer=setTimeout(()=>{draftTimer=null;if(logger.isConnected && getActiveWorkout()?.id===session.id)persist();},180);
    };
    const flushDraft=()=>{if(draftTimer!==null)persist();};
    logger.__levelUpFlushWorkoutDraft = flushDraft;
    logger.addEventListener('focusout',flushDraft);
    logger.addEventListener('pointerdown',event=>{if(!event.target.closest('input,textarea'))flushDraft();},true);
    const flushOnHide=()=>{if(document.hidden&&logger.isConnected)flushDraft();};
    document.addEventListener('visibilitychange',flushOnHide);
    window.addEventListener('pagehide',()=>{if(logger.isConnected)flushDraft();},{once:true});
    logger.addEventListener("levelup:drop-sets-changed", event => {
        const exerciseIndex = Number(event.detail?.exerciseIndex);
        const setIndex = Number(event.detail?.setIndex);
        const set = session.exercises?.[exerciseIndex]?.sets?.[setIndex];
        if (!set || !Array.isArray(event.detail?.dropSets)) return;
        set.dropSets = event.detail.dropSets.map(drop => ({ ...drop }));
        session.currentExerciseIndex = exerciseIndex;
        session.currentSetIndex = setIndex;
        persist();
    });

    logger.addEventListener("levelup:set-rir-changed", event => {
        const detail = event.detail || {};
        const exerciseIndex = Number(detail.exerciseIndex);
        const setIndex = Number(detail.setIndex);
        const set = session.exercises?.[exerciseIndex]?.sets?.[setIndex];
        if (!set) return;
        const hasValue = detail.value !== null && detail.value !== "" && detail.value !== undefined;
        const value = hasValue ? Number(detail.value) : null;
        set.rir = Number.isFinite(value) ? Math.min(4, Math.max(0, value)) : null;
        session.currentExerciseIndex = exerciseIndex;
        session.currentSetIndex = setIndex;
        persist();
    });


    logger
        .querySelectorAll(".session-exercise-card")
        .forEach(card => {
            const exerciseIndex =
                Number(card.dataset.exerciseIndex);

            const noteShell = card.querySelector(".session-lifting-note");
            const noteToggle = noteShell?.querySelector(".session-note-preview");
            const noteEditor = noteShell?.querySelector(".session-note-editor");
            const noteTextarea = noteShell?.querySelector(".session-rep-notes");
            const noteCopy = noteShell?.querySelector(".session-note-copy");
            const noteDone = noteShell?.querySelector(".session-note-done");

            const syncNotePreview = () => {
                const note = String(noteTextarea?.value || "").trim();
                noteShell?.classList.toggle("has-note", Boolean(note));
                if (noteCopy) noteCopy.textContent = note || "Add exercise note";
                if (noteToggle) noteToggle.setAttribute("aria-label", note ? "Edit exercise note" : "Add exercise note");
                const menuNoteLabel = card.querySelector('[data-session-overflow-action="note"] span');
                if (menuNoteLabel) menuNoteLabel.textContent = note ? "Edit Note" : "Add Note";
            };

            const closeNoteEditor = () => {
                if (!noteShell || !noteEditor || !noteToggle) return;
                noteShell.classList.remove("is-editing");
                noteEditor.hidden = true;
                noteToggle.setAttribute("aria-expanded", "false");
                noteTextarea?.blur();
                syncNotePreview();
            };

            noteToggle?.addEventListener("click", () => {
                if (!noteShell || !noteEditor) return;
                noteShell.classList.add("is-editing");
                noteEditor.hidden = false;
                noteToggle.setAttribute("aria-expanded", "true");
                window.requestAnimationFrame(() => noteTextarea?.focus());
            });
            noteDone?.addEventListener("click", closeNoteEditor);
            noteTextarea?.addEventListener("keydown", event => {
                if (event.key === "Escape") closeNoteEditor();
            });
            syncNotePreview();

            card
                .querySelector(".session-rep-notes")
                ?.addEventListener(
                    "input",
                    event => {
                        session.exercises[exerciseIndex].notes = event.target.value;
                        session.currentExerciseIndex = exerciseIndex;
                        syncNotePreview();
                        queueDraft();
                    }
                );

            card
                .querySelector(".session-cardio-duration")
                ?.addEventListener(
                    "input",
                    event => {
                        session.exercises[exerciseIndex].durationMinutes =
                            event.target.value === ""
                                ? null
                                : Number(event.target.value);
                        session.currentExerciseIndex =
                            exerciseIndex;
                        queueDraft();
                    }
                );

            card
                .querySelector(".session-cardio-distance")
                ?.addEventListener(
                    "input",
                    event => {
                        session.exercises[exerciseIndex].distance =
                            event.target.value;
                        session.currentExerciseIndex =
                            exerciseIndex;
                        queueDraft();
                    }
                );

            card
                .querySelector(".session-cardio-notes")
                ?.addEventListener(
                    "input",
                    event => {
                        session.exercises[exerciseIndex].notes =
                            event.target.value;
                        session.currentExerciseIndex =
                            exerciseIndex;
                        queueDraft();
                    }
                );

            card
                .querySelector(".session-cardio-rpe")
                ?.addEventListener(
                    "input",
                    event => {
                        const value = Number(event.target.value);
                        session.exercises[exerciseIndex].rpe =
                            event.target.value === "" || value < 1 || value > 10
                                ? null
                                : value;
                        session.currentExerciseIndex = exerciseIndex;
                        queueDraft();
                    }
                );

            if (isStaticHold(session.exercises[exerciseIndex])) bindHoldRows(card, session.exercises[exerciseIndex], persist);
            card
                .querySelectorAll(".session-set-row")
                .forEach(row => {
                    const setIndex =
                        Number(row.dataset.setIndex);
                    const set =
                        session.exercises[exerciseIndex].sets[setIndex];

                    row
                        .querySelector(".session-weight")
                        ?.addEventListener(
                            "input",
                            event => {
                                set.weight = canonicalInputValue(event.target);
                                session.currentExerciseIndex = exerciseIndex;
                                session.currentSetIndex = setIndex;
                                queueDraft();
                            }
                        );

                    row
                        .querySelector(".session-reps")
                        ?.addEventListener(
                            "input",
                            event => {
                                set.reps =
                                    event.target.value === ""
                                        ? null
                                        : Number(event.target.value);
                                session.currentExerciseIndex = exerciseIndex;
                                session.currentSetIndex = setIndex;
                                queueDraft();
                            }
                        );

                    row
                        .querySelector(".complete-set-btn")
                        ?.addEventListener(
                            "click",
                            () => {
                                if (!set.completed && !isStaticHold(session.exercises[exerciseIndex])) {
                                    const exercise = session.exercises[exerciseIndex];
                                    const weightInput = row.querySelector(".session-weight");
                                    const repsInput = row.querySelector(".session-reps");
                                    // Only consult history when a field actually needs a default.
                                    let defaults = null;
                                    if (weightInput?.value === "" || repsInput?.value === "") {
                                        const history = resumeProgressionHistory(getSavedSessions(), session)
                                            .filter(saved => saved.id !== editingSessionId && saved.id !== session.id &&
                                                saved.adaptiveGuidance?.isDeload !== true)
                                            .sort(compareSessionsNewest)
                                            .map(saved => saved.exercises?.find(item =>
                                                item.exerciseId === exercise.exerciseId &&
                                                (item.equipmentProfileId || "default") === (exercise.equipmentProfileId || "default")))
                                            .find(item => item?.sets?.some(s => s.completed !== false &&
                                                Number.isFinite(s.weight) && s.weight >= 0 && Number.isFinite(s.reps) && s.reps > 0));
                                        defaults = recordedSetDefaults(exercise.sets, setIndex, history?.sets);
                                    }
                                    const weight = weightInput?.value === "" ? defaults?.weight : canonicalInputValue(weightInput);
                                    const reps = repsInput?.value === "" ? defaults?.reps : Number(repsInput?.value);
                                    if (!Number.isFinite(weight) || weight < 0 || !Number.isFinite(reps) || reps <= 0) {
                                        const message = logger.querySelector("#session-message");
                                        if (message) message.textContent = "Enter weight and reps before completing this set.";
                                        (weightInput?.value === "" ? weightInput : repsInput)?.focus();
                                        return;
                                    }
                                    set.weight = weight;
                                    set.reps = reps;
                                    if (weightInput) weightInput.value = String(displayMass(weight, 2, UNIT_KINDS.LIFTING_WEIGHT));
                                    if (repsInput) repsInput.value = String(reps);
                                    const message = logger.querySelector("#session-message");
                                    if (message) message.textContent = "";
                                }
                                set.completed =
                                    !set.completed;
                                if (!editingSessionId) {
                                    if (set.completed) captureSetSong(set, persist, () => getActiveWorkout()?.id === session.id);
                                    else clearSetSong(set);
                                }
                                row.classList.toggle(
                                    "completed",
                                    set.completed
                                );
                                row.querySelector(".complete-set-btn").textContent =
                                    set.completed
                                        ? "✓ Completed"
                                        : "Complete Set";
                                session.currentExerciseIndex = exerciseIndex;
                                session.currentSetIndex = setIndex;
                                if (set.completed && !editingSessionId) logger.__levelUpContinueSetEntry?.(row);
                                persist();

                                if (set.completed && !editingSessionId) {
                                    // The rest timer authority starts the per-set countdown after completion.
                                    // Retain the legacy fallback if that module is not loaded.
                                    if (!window.__levelUpRestTimerAuthorityRuntime?.installed) {
                                        startRestTimer(getSelectedRestSeconds(logger));
                                    }
                                    // Wait until the existing set/timer handlers finish.
                                    queueMicrotask(() => {
                                        if (card.isConnected && row.classList.contains('completed')) logger.__levelUpAdvanceExercise?.(card);
                                    });
                                }
                                logger.__levelUpRefreshExercise?.(card);
                            }
                        );

                });
        });

}


function bindWorkoutTimerButtons(logger) {

    logger
        .querySelector("#pause-workout-timer")
        ?.addEventListener(
            "click",
            pauseWorkoutTimer
        );

    logger
        .querySelector("#resume-workout-timer")
        ?.addEventListener(
            "click",
            resumeWorkoutTimer
        );

}


function bindRestTimerControls(logger) {

    const select =
        logger.querySelector("#rest-duration-select");
    const custom =
        logger.querySelector("#custom-rest-seconds");

    select?.addEventListener(
        "change",
        () => {
            if (custom) {
                custom.hidden =
                    select.value !== "custom";
            }
        }
    );

    logger
        .querySelector("#start-rest-timer")
        ?.addEventListener(
            "click",
            () =>
                startRestTimer(
                    getSelectedRestSeconds(logger)
                )
        );

    logger
        .querySelector("#pause-rest-timer")
        ?.addEventListener("click", pauseRestTimer);
    logger
        .querySelector("#resume-rest-timer")
        ?.addEventListener("click", resumeRestTimer);
    logger
        .querySelector("#dismiss-rest-timer")
        ?.addEventListener("click", dismissRestTimer);
    logger
        .querySelector("#enable-rest-notifications")
        ?.addEventListener("click", requestNotificationPermission);

}


function getSelectedRestSeconds(logger) {

    const select =
        logger.querySelector("#rest-duration-select");

    if (select?.value === "custom") {
        return Math.max(
            5,
            Number(
                logger.querySelector("#custom-rest-seconds")?.value
            ) || 90
        );
    }

    if (!select) {
        return 90;
    }

    const seconds = Number(select.value);
    return Number.isFinite(seconds)
        ? Math.max(0, seconds)
        : 90;

}


function saveCompletedSession({
    plan,
    logger,
    session,
    editingSessionId
}) {

    const date =
        logger.querySelector("#session-date")?.value ||
        session.date ||
        getLocalDateValue();

    for (const exercise of session.exercises || []) for (const set of exercise.sets || []) stopHoldTimer(set);
    const durationMs =
        editingSessionId
            ? Number(session.durationMs) || 0
            : getWorkoutElapsedMs(session);

    const completedDay = plan.days?.[Number(session.trainingDayIndex) || 0];
    const completed = {
        ...clone(session.resumedCompletedSnapshot || {}),
        id:
            editingSessionId ||
            session.id.replace(/^active-/, "session-"),
        date,
        planId:
            session.planId || plan.id,
        planName:
            session.planName || plan.name,
        planSnapshot:
            clone(plan),
        workoutSource:
            classifyWorkoutSource(plan),
        trainingDayIndex:
            Number(session.trainingDayIndex) || 0,
        trainingDayId: session.trainingDayId || completedDay?.routineDayId,
        trainingDayName:
            session.trainingDayName ||
            plan.days?.[session.trainingDayIndex]?.name ||
            "Workout",
        startedAt:
            session.resumedCompletedSnapshot?.startedAt || session.startedAt || null,
        badgeWeeklyTarget: session.resumedCompletedSnapshot?.badgeWeeklyTarget ?? session.badgeWeeklyTarget ?? null,
        badgeLocalStartMinutes: session.resumedCompletedSnapshot?.badgeLocalStartMinutes ?? session.badgeLocalStartMinutes ?? null,
        completedAt:
            editingSessionId
                ? session.completedAt || new Date().toISOString()
                : new Date().toISOString(),
        durationMs,
        durationMinutes:
            Math.round(durationMs / 60000),
        exercises:
            clone((session.exercises || []).map((exercise, index) =>
                enrichCompletedExercise(exercise, completedDay?.exercises?.[index])
            ))
    };

    tagCircuitSession(completed, plan);
    const storageKey = sessionStorageKey(completed);
    // Read the original history without a repair write. If storage is invalid,
    // fail safely rather than replacing the user's history with an empty array.
    const sessions = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (!Array.isArray(sessions)) throw new Error("Workout history is not an array");
    const index =
        sessions.findIndex(item =>
            item.id === completed.id
        );

    if (index >= 0) {
        sessions[index] = completed;
    }
    else {
        sessions.push(completed);
    }

    localStorage.setItem(
        storageKey,
        JSON.stringify(sessions)
    );

    if (!editingSessionId) {
        clearActiveWorkout();
        const workingSets = completed.exercises.reduce((total, exercise) => total + (exercise.sets || []).filter(set => (Number(set.reps) > 0 || Number(set.durationSeconds) > 0)).length, 0);
        window.dispatchEvent(new CustomEvent("levelup:workout-completed", { detail: { sessionId: completed.id, planId: completed.planId, workoutSource: completed.workoutSource, workingSets, durationMinutes: completed.durationMinutes } }));
    }

    const message =
        logger.querySelector("#session-message");
    if (message) {
        message.textContent =
            editingSessionId
                ? "Saved workout updated."
                : "Workout completed and saved.";
    }

    try { renderActiveWorkoutBanner(); }
    catch (error) { console.warn("Workout saved, but active banner could not refresh", error); }
    if (!editingSessionId && isCircuit(completed)) {
        try { showCircuitCompletion(completed); }
        catch (error) {
            console.error("Circuit saved, but recap could not open", error);
            if (message) message.textContent = "Circuit saved. Return to workouts to continue.";
        }
        if (plan.days?.[Number(session.trainingDayIndex)||0]?.trainingContext === "circuit") {
            const button = logger.querySelector("#save-session-btn");
            if (button) {
                button.textContent = "Circuit saved";
                button.disabled = true;
            }
        }
    }
    else if (!editingSessionId) {
        const showSummary = () => {
            try {
                showCompletedWorkoutRecap(completed, sessions, { resumeWorkout: resumeCompletedWorkout });
                logger.querySelector("[data-retry-workout-summary]")?.remove();
            } catch (error) {
                console.error("Workout saved, but summary could not render", error);
                if (message) {
                    message.textContent = "Workout saved. Your summary couldn't open. Tap below to retry.";
                    logger.querySelector(".logger-compact-workout-header")?.after(message);
                }
                if (!logger.querySelector("[data-retry-workout-summary]")) {
                    const retry = document.createElement("button");
                    retry.type = "button";
                    retry.className = "primary-btn";
                    retry.dataset.retryWorkoutSummary = "true";
                    retry.textContent = "Open workout summary";
                    retry.addEventListener("click", showSummary);
                    if (message?.after) message.after(retry);
                    else logger.appendChild(retry);
                }
            }
        };
        showSummary();
    }

}


function saveActiveWorkout(session) {
    tagCircuitSession(session);

    session.updatedAt =
        new Date().toISOString();
    localStorage.setItem(
        ACTIVE_WORKOUT_STORAGE_KEY,
        JSON.stringify(session)
    );
    const logger = document.getElementById("workout-session-logger");
    if (logger?.__levelUpSession?.id === session.id) refreshLiveWorkoutSummary(logger, session);

}


// The early save authority has already verified the history write and cleared
// the active record. Optional native alarms and recap cannot affect that save.
window.__levelUpAfterRecoveredWorkout = (completed, history, active, logger) => {
    clearInterval(runtime.interval);
    runtime.interval = null;
    try {
        if (active.restTimer?.timerId) void cancelNativeAlarm(`rest:${active.restTimer.timerId}`);
        for (const exercise of active.exercises || []) for (const set of exercise.sets || []) if (set?.holdTimerKey) void cancelNativeAlarm(set.holdTimerKey);
        void reconcileNativeRestAlarms();
        window.dispatchEvent(new CustomEvent("levelup:rest-timer-dismissed"));
    } catch (error) { console.warn("Recovered workout saved; timer cleanup failed", error); }
    try { renderActiveWorkoutBanner(); } catch (error) { console.warn("Recovered workout saved; banner refresh failed", error); }
    try {
        if (isCircuit(completed)) showCircuitCompletion(completed);
        else showCompletedWorkoutRecap(completed, history, { resumeWorkout: resumeCompletedWorkout });
    } catch (error) { console.warn("Recovered workout saved; recap could not render", error); }
    if (logger?.isConnected) logger.remove();
};

function clearActiveWorkout() {

    const timerId = getActiveWorkout()?.restTimer?.timerId;
    localStorage.removeItem(
        ACTIVE_WORKOUT_STORAGE_KEY
    );
    clearInterval(runtime.interval);
    runtime.interval = null;
    if (timerId) void cancelNativeAlarm(`rest:${timerId}`);
    void reconcileNativeRestAlarms();
    window.dispatchEvent(new CustomEvent("levelup:rest-timer-dismissed"));

}


function renderActiveWorkoutBanner() {

    document
        .getElementById("active-workout-banner")
        ?.remove();

    const active =
        getActiveWorkout();

    if (!active) {
        return;
    }

    const banner =
        document.createElement("section");
    banner.id =
        "active-workout-banner";
    banner.className =
        "section-card active-workout-banner";
    banner.innerHTML = `
        <div>
            <span class="eyebrow">WORKOUT IN PROGRESS</span>
            <h3>${escapeHtml(active.planName || "Active Workout")}</h3>
            <p>${escapeHtml(active.trainingDayName || "Training day")} • <span data-active-duration>${formatDuration(getWorkoutElapsedMs(active))}</span></p>
        </div>
        <div class="builder-footer">
            <button id="resume-active-workout" class="primary-btn" type="button">Resume Workout</button>
            <button id="discard-active-workout" class="secondary-btn" type="button">Discard</button>
        </div>
    `;

    const page =
        document.querySelector(".workout-page");
    page?.prepend(banner);

    banner
        .querySelector("#resume-active-workout")
        ?.addEventListener("click", openActiveWorkout);
    banner
        .querySelector("#discard-active-workout")
        ?.addEventListener(
            "click",
            () => {
                if (discardActiveWorkout()) {
                    renderActiveWorkoutBanner();
                }
            }
        );

}


function pauseWorkoutTimer() {

    const active = getActiveWorkout();
    if (!active || active.pausedAt) {
        return;
    }
    active.accumulatedMs =
        getWorkoutElapsedMs(active);
    active.pausedAt =
        new Date().toISOString();
    active.startedAt = null;
    saveActiveWorkout(active);
    updateTimerDisplays();

}


function resumeWorkoutTimer() {

    const active = getActiveWorkout();
    if (!active || !active.pausedAt) {
        return;
    }
    active.startedAt =
        new Date().toISOString();
    active.pausedAt = null;
    saveActiveWorkout(active);
    resumeRuntimeTimers();

}


function getWorkoutElapsedMs(session) {

    const accumulated =
        Number(session?.accumulatedMs) || 0;
    if (!session?.startedAt || session?.pausedAt) {
        return accumulated;
    }
    return accumulated +
        Math.max(
            0,
            Date.now() - new Date(session.startedAt).getTime()
        );

}


function startRestTimer(seconds) {

    const active = getActiveWorkout();
    const durationSeconds = Number(seconds);
    if (!active || !Number.isFinite(durationSeconds) || durationSeconds <= 0) {
        return;
    }
    if (active.restTimer?.timerId) void cancelNativeAlarm(`rest:${active.restTimer.timerId}`);
    active.restTimer = {
        status: "running",
        durationSeconds,
        endAt:
            new Date(Date.now() + durationSeconds * 1000).toISOString(),
        remainingMs:
            durationSeconds * 1000,
        notified: false
    };
    saveActiveWorkout(active);
    resumeRuntimeTimers();
    updateTimerDisplays();

}


function pauseRestTimer() {

    const active = getActiveWorkout();
    const timer = active?.restTimer;
    if (!timer || timer.status !== "running") {
        return;
    }
    timer.remainingMs =
        Math.max(
            0,
            new Date(timer.endAt).getTime() - Date.now()
        );
    timer.status = "paused";
    timer.endAt = null;
    saveActiveWorkout(active);
    updateTimerDisplays();

}


function resumeRestTimer() {

    const active = getActiveWorkout();
    const timer = active?.restTimer;
    if (!timer || timer.status !== "paused") {
        return;
    }
    timer.status = "running";
    timer.endAt =
        new Date(
            Date.now() + (Number(timer.remainingMs) || 0)
        ).toISOString();
    saveActiveWorkout(active);
    resumeRuntimeTimers();

}


function dismissRestTimer() {

    const active = getActiveWorkout();
    if (!active) {
        return;
    }
    const timerId = active.restTimer?.timerId;
    active.restTimer = null;
    saveActiveWorkout(active);
    if (timerId) void cancelNativeAlarm(`rest:${timerId}`);
    void reconcileNativeRestAlarms();
    window.dispatchEvent(new CustomEvent("levelup:rest-timer-dismissed"));
    updateTimerDisplays();

}


function resumeRuntimeTimers() {

    clearInterval(runtime.interval);
    runtime.interval = null;

    if (!getActiveWorkout()) {
        return;
    }

    // The rest-timer tick already refreshes the elapsed workout clock.
    // One timer loop, rather than overlapping timers in multiple modules.
    runtime.interval = setInterval(checkRestTimerExpiry, 500);
    checkRestTimerExpiry();

}


function updateTimerDisplays() {

    const active = getActiveWorkout();
    if (!active) {
        return;
    }

    const duration =
        formatDuration(
            getWorkoutElapsedMs(active)
        );

    document
        .querySelectorAll("[data-active-duration]")
        .forEach(element => {
            if (element.textContent !== duration) element.textContent = duration;
        });

    const durationDisplay =
        document.getElementById("workout-duration-display");
    if (durationDisplay) {
        const text = durationDisplay.closest('.logger-compact-workout-header') ? compactDurationText(duration) : duration;
        if (durationDisplay.textContent !== text) durationDisplay.textContent = text;
    }

    const pause =
        document.getElementById("pause-workout-timer");
    const resume =
        document.getElementById("resume-workout-timer");
    if (pause) {
        if (pause.hidden !== Boolean(active.pausedAt)) pause.hidden = Boolean(active.pausedAt);
    }
    if (resume) {
        if (resume.hidden !== !active.pausedAt) resume.hidden = !active.pausedAt;
    }

    const restDisplay =
        document.getElementById("rest-timer-display");
    if (restDisplay) {
        const timer = active.restTimer;
        if (!timer) {
            if (restDisplay.textContent !== "Ready") restDisplay.textContent = "Ready";
        }
        else {
            const remaining =
                timer.status === "running"
                    ? Math.max(0, new Date(timer.endAt).getTime() - Date.now())
                    : Math.max(0, Number(timer.remainingMs) || 0);
            const label =
                timer.status === "finished"
                    ? "Rest complete"
                    : `${timer.status === "paused" ? "Paused • " : ""}${formatCountdown(remaining)}`;
            if (restDisplay.textContent !== label) restDisplay.textContent = label;
        }
    }

}


function checkRestTimerExpiry() {

    const active = getActiveWorkout();
    const timer = active?.restTimer;
    if (!timer || timer.status !== "running" || !timer.endAt) {
        updateTimerDisplays();
        return;
    }

    if (Date.now() < new Date(timer.endAt).getTime()) {
        updateTimerDisplays();
        return;
    }

    // Identified timers have exactly one expiry owner.
    if (timer.timerId) return;
    timer.status = "finished";
    timer.remainingMs = 0;
    timer.endAt = null;
    saveActiveWorkout(active);
    updateTimerDisplays();

    if (!timer.notified) {
        timer.notified = true;
        saveActiveWorkout(active);
        notifyRestComplete();
    }

}


async function requestNotificationPermission() {

    if (!("Notification" in window)) {
        window.alert(
            "Notifications are not supported in this browser. The in-app timer will still work."
        );
        return;
    }

    const permission =
        await Notification.requestPermission();
    window.alert(
        permission === "granted"
            ? "Rest-timer notifications enabled while supported by your browser."
            : "Notifications were not enabled. The in-app timer will still work."
    );

}


async function notifyRestComplete() {

    if (navigator.vibrate) {
        navigator.vibrate([180, 100, 180]);
    }

    if (
        "Notification" in window &&
        Notification.permission === "granted"
    ) {
        try {
            const registration =
                await navigator.serviceWorker?.ready;
            if (registration) {
                await registration.showNotification(
                    "Rest complete",
                    {
                        body: "Your rest timer has finished.",
                        tag: "level-up-rest-timer",
                        renotify: true
                    }
                );
                return;
            }
            new Notification(
                "Rest complete",
                {
                    body: "Your rest timer has finished."
                }
            );
        }
        catch {
            // The in-app message below remains the fallback.
        }
    }

    const message =
        document.getElementById("session-message");
    if (message) {
        message.textContent =
            "Rest complete — ready for the next set.";
    }

}


function previousPerformanceHistory(planId, dayIndex, excludedSessionId, identity = "legacy-day-" + dayIndex) {
    return resumeProgressionHistory(getSavedSessions(), getActiveWorkout())
            .filter(session =>
                session.id !== excludedSessionId &&
                session.planId === planId &&
                session.adaptiveGuidance?.isDeload !== true &&
                sessionDayIdentity(session) === identity
            )
            .sort(compareSessionsNewest);
}


function getPreviousPerformance(
    planId,
    dayIndex,
    exerciseId,
    equipmentProfileId = "default",
    excludedSessionId = null,
    preparedHistory = null
) {

    if (String(planId).startsWith('level-up-circuit-')) return circuitPreviousPerformance(planId, exerciseId, excludedSessionId);
    const sessions = preparedHistory || previousPerformanceHistory(planId, dayIndex, excludedSessionId);

    for (const session of sessions) {
        const performance =
            session.exercises?.find(exercise =>
                exercise.exerciseId === exerciseId &&
                (exercise.equipmentProfileId || "default") === equipmentProfileId
            );
        if (performance) {
            return performance;
        }
    }
    return null;

}


function getInitialEquipmentProfile(exercise) {
    if (!supportsEquipmentProfiles(exercise)) return {};
    const previousExercise = getSavedSessions()
        .sort(compareSessionsNewest)
        .map(session => session.exercises?.find(item => item.exerciseId === exercise.id))
        .find(Boolean);
    if (previousExercise) {
        return {
            equipmentProfileId: previousExercise.equipmentProfileId || "default",
            equipmentProfileName: previousExercise.equipmentProfileName || "Default machine"
        };
    }
    const profile = getLastEquipmentProfile(exercise.id);
    return {
        equipmentProfileId: profile.id,
        equipmentProfileName: profile.name
    };
}


function getSavedSessions() {

    try {
        const parsed =
            JSON.parse(
                localStorage.getItem(
                    SESSION_STORAGE_KEY
                ) ||
                "[]"
            );
        if (!Array.isArray(parsed)) return [];
        const repaired = repairWorkoutSessionList(parsed);
        if (repaired.changed) {
            localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(repaired.sessions));
        }
        return repaired.sessions;
    }
    catch {
        return [];
    }

}


function getPlanForSession(session) {

    if (session.planSnapshot?.days?.length) {
        return clone(session.planSnapshot);
    }

    const plans =
        getStoredPlans();
    const plan =
        plans.find(item =>
            item.id === session.planId
        );
    if (plan) {
        const index = Number(session.trainingDayIndex)||0;
        const day = plan.days?.[index];
        if (day && (!day.routineDayId || day.routineDayId === (session.trainingDayId || 'legacy-day-' + index))) return clone(plan);
    }

    const trainingDayIndex =
        Math.max(
            0,
            Number(session.trainingDayIndex) || 0
        );

    const fallbackDay = {
        routineDayId: session.trainingDayId || "legacy-day-" + trainingDayIndex,
        name: session.trainingDayName || "Workout",
        exercises:
            (session.exercises || []).map(exercise => ({
                id: exercise.exerciseId,
                sets:
                    Math.max(1, exercise.sets?.length || 1),
                reps: "—"
            }))
    };

    return {
        id: session.planId || `history-plan-${session.id}`,
        name: session.planName || "Saved Workout",
        days:
            Array.from(
                { length: trainingDayIndex + 1 },
                (_, index) =>
                    index === trainingDayIndex
                        ? fallbackDay
                        : {
                            name: `Day ${index + 1}`,
                            exercises: []
                        }
            )
    };

}


function getStoredPlans() {
    try {
        const parsed =
            JSON.parse(
                localStorage.getItem(PLAN_STORAGE_KEY) || "[]"
            );
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}


function createEditableSession(session, plan) {

    return {
        ...clone(session),
        status: "completed",
        planSnapshot: clone(plan),
        accumulatedMs:
            Number(session.durationMs) ||
            Number(session.durationMinutes) * 60000 ||
            0,
        pausedAt: null,
        restTimer: null,
        exercises:
            (session.exercises || []).map(exercise => ({
                ...exercise,
                sets:
                    (exercise.sets || []).map(set => ({
                        ...normalizeSavedSet(set),
                        completed:
                            set.completed ??
                            (set.weight !== null || set.reps !== null)
                    }))
            }))
    };

}


function compareSessionsNewest(a, b) {
    return String(
        b.completedAt || b.updatedAt || b.date || ""
    ).localeCompare(
        String(a.completedAt || a.updatedAt || a.date || "")
    );
}


function formatCardioPrevious(previous) {
    if (!previous) {
        return "Hasn't started";
    }

    const details = [];

    if (Number(previous.durationMinutes) > 0) {
        details.push(`${previous.durationMinutes} min`);
    }

    if (String(previous.distance || "").trim()) {
        details.push(String(previous.distance).trim());
    }

    if (Number(previous.rpe) >= 1 && Number(previous.rpe) <= 10) {
        details.push(`RPE ${previous.rpe}`);
    }

    if (String(previous.notes || "").trim()) {
        details.push(String(previous.notes).trim());
    }

    return details.length
        ? details.join(" • ")
        : "No previous details recorded.";
}


function formatPrevious(previous) {
    const sets =
        previous?.sets
            ?.filter(set =>
                set.weight !== null || set.reps !== null
            )
            .map(set => {
                const rir = normalizeRirValue(set.rir);
                if (set.durationSeconds != null) return formatPreviousSet(set);
                return `${formatPreviousWeight(set.weight)} × ${set.reps ?? "—"}${rir === null ? "" : ` · RIR ${rir >= 4 ? "4+" : rir}`}`;
            }) || [];
    return sets.length
        ? sets.join(" • ")
        : "No previous performance recorded.";
}

function formatPreviousSet(set) {
    if (set.durationSeconds != null) return `${Number(set.weight) > 0 ? formatPreviousWeight(set.weight) + " added" : "Bodyweight"} · ${set.durationSeconds} sec`;
    const rir = normalizeRirValue(set.rir);
    const main = `${formatPreviousWeight(set.weight)} × ${set.reps ?? "—"}${rir === null ? "" : ` · RIR ${rir >= 4 ? "4+" : rir}`}`;
    const drops = (Array.isArray(set.dropSets) ? set.dropSets : [])
        .filter(drop => drop.weight !== null || drop.reps !== null)
        .map((drop, index) => `Drop ${index + 1}: ${formatPreviousWeight(drop.weight)} × ${drop.reps ?? "—"}`);
    return drops.length ? `${main}<small class="previous-drop-values">↳ ${drops.join(" · ")}</small>` : main;
}

function formatPreviousWeight(value) {
    return value === null || value === undefined || value === ""
        ? "—"
        : formatUnitMass(value, 1, UNIT_KINDS.LIFTING_WEIGHT);
}


function formatDuration(milliseconds) {
    const totalSeconds =
        Math.max(0, Math.floor(milliseconds / 1000));
    const hours =
        String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
    const minutes =
        String(Math.floor(totalSeconds % 3600 / 60)).padStart(2, "0");
    const seconds =
        String(totalSeconds % 60).padStart(2, "0");
    return `${hours}:${minutes}:${seconds}`;
}


function formatCountdown(milliseconds) {
    const totalSeconds =
        Math.max(0, Math.ceil(milliseconds / 1000));
    const minutes =
        String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const seconds =
        String(totalSeconds % 60).padStart(2, "0");
    return `${minutes}:${seconds}`;
}


function formatWorkoutDate(value) {
    if (!value) {
        return "Unknown date";
    }
    return new Date(`${value}T12:00:00`)
        .toLocaleDateString(
            undefined,
            { year: "numeric", month: "short", day: "numeric" }
        );
}


function getLocalDateValue() {
    const now = new Date();
    return new Date(
        now.getTime() - now.getTimezoneOffset() * 60000
    )
    .toISOString()
    .slice(0, 10);
}


function clone(value) {
    return JSON.parse(JSON.stringify(value));
}


function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
