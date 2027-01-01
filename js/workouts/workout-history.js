import { isCircuit, CIRCUIT_PROGRESS_NOTE, circuitRoundsCompleted } from './circuit-history.js';
import { navigate } from "../core/router.js?v=native-navigation-stability-1";
import "./exercise-library-expansion.js?v=exercise-library-expansion-1";
import { calculatePrCounts } from "./workout-pr-badges.js?v=workout-pr-badges-2";
import { deleteCompletedWorkout, discardActiveWorkout, getActiveWorkout, getWorkoutSessions, openActiveWorkout, openCompletedWorkoutForEdit, resumeCompletedWorkout } from "./workout-session.js?v=history-rir-edit-1";
import { calculateWorkoutVolume } from "./volume-calculator.js?v=two-dumbbells-1";
import { resolveSessionExerciseIdentity } from "./session-exercise-identity.js?v=repair-generic-exercise-1";
import { exerciseThumbnail } from "./exercise-thumbnails.js";
import { UNIT_KINDS, formatMass as formatUnitMass } from "../core/unit-system.js?v=granular-units-1";

export function renderWorkoutHistory() {
    const active = getActiveWorkout();
    const sessions = getWorkoutSessions().filter(session => session.id !== active?.resumedFromSessionId).sort((a, b) => String(b.completedAt || b.date || "").localeCompare(String(a.completedAt || a.date || "")));

    return `
        <section class="workout-history-page">
        <header class="workout-history-heading"><h2>Workout History</h2></header>
        ${active ? `<section class="section-card history-active-workout"><span class="eyebrow">${isOneOff(active) ? "ONE-OFF WORKOUT • IN PROGRESS" : "IN PROGRESS"}</span><h3>${escapeHtml(active.planName || "Active Workout")}</h3><p>${escapeHtml(active.trainingDayName || "Training day")} • ${formatDate(active.date)}</p><p>${formatProgress(active)} recorded • ${formatDuration(getActiveDuration(active))}</p><div class="builder-footer"><button id="history-resume-active" class="primary-btn" type="button">Resume Workout</button><button id="history-discard-active" class="secondary-btn" type="button">Discard</button></div></section>` : ""}
        <section class="history-workout-grid" aria-label="Completed workouts">${sessions.length ? sessions.map((session, index) => renderHistoryCard(session, index)).join("") : `<div class="workout-empty-state"><h4>No completed workouts yet</h4><p>Completed sessions will appear here automatically.</p></div>`}</section>
        </section>`;
}

export function initializeWorkoutHistory() {
    document.getElementById("history-resume-active")?.addEventListener("click", () => { navigate("workout"); openActiveWorkout(); });
    document.getElementById("history-discard-active")?.addEventListener("click", () => { if (discardActiveWorkout()) refreshHistory(); });

    document.querySelectorAll(".history-workout-card[data-session-id]").forEach(card => {
        const open = card.querySelector("[data-history-open]");
        open?.addEventListener("click", () => openWorkoutPreview(card.dataset.sessionId, open));
        // The rest of the session is also tappable; keep its dedicated Delete
        // control separate from the accessible details button.
        card.addEventListener("click", event => {
            if (event.target.closest("button")) return;
            openWorkoutPreview(card.dataset.sessionId, open);
        });
    });

    document.querySelectorAll(".delete-history-workout").forEach(button => button.addEventListener("click", event => {
        event.stopPropagation();
        if (deleteCompletedWorkout(button.dataset.sessionId)) refreshHistory();
    }));
}

export function openWorkoutPreview(sessionId, opener) {
    const allSessions = getWorkoutSessions();
    const session = allSessions.find(item => String(item.id) === String(sessionId));
    if (!session) return;
    const prCount = calculatePrCounts(allSessions).get(String(session.id)) || 0;
    document.getElementById("workout-history-preview")?.remove();
    document.body.classList.add("workout-history-preview-open");
    document.body.insertAdjacentHTML("beforeend", renderWorkoutPreview(session, prCount));
    const modal = document.getElementById("workout-history-preview");
    const close = (restoreFocus = true) => {
        modal?.remove();
        document.body.classList.remove("workout-history-preview-open");
        if (restoreFocus && opener?.isConnected) opener.focus({ preventScroll: true });
    };
    modal?.querySelector("[data-preview-close]")?.addEventListener("click", () => close());
    modal?.addEventListener("click", event => { if (event.target === modal) close(); });
    modal?.addEventListener("keydown", event => {
        if (event.key === "Escape") { event.preventDefault(); close(); }
        if (event.key === "Tab") {
            const controls = [...modal.querySelectorAll("button:not([disabled])")];
            const first = controls[0], last = controls[controls.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }
    });
    modal?.querySelector("[data-preview-close]")?.focus({ preventScroll: true });
    modal?.querySelector("[data-preview-resume]")?.addEventListener("click", () => {
        close(false);
        navigate("workout");
        if (resumeCompletedWorkout(session.id)) {
            const landing = document.querySelector("[data-workout-live-landing]");
            if (landing) landing.hidden = true;
        }
    });
    modal?.querySelector("[data-preview-edit]")?.addEventListener("click", () => {
        close(false);
        openWorkoutHistoryEditor(session.id);
    });
}

function openWorkoutHistoryEditor(sessionId) {
    navigate("workout");

    if (!openCompletedWorkoutForEdit(sessionId)) {
        return false;
    }

    const landing = document.querySelector("[data-workout-live-landing]");
    if (landing) {
        landing.hidden = true;
    }

    document
        .getElementById("workout-session-logger")
        ?.scrollIntoView({ behavior: "auto", block: "start" });

    return true;
}

function renderWorkoutPreview(session, prCount) {
    const recordedExercises = (session.exercises || []).filter(hasRecordedExerciseData);
    const identity = getSessionDisplayIdentity(session);
    return `<div class="workout-history-preview-backdrop" id="workout-history-preview" role="dialog" aria-modal="true" aria-labelledby="workout-preview-title">
        <section class="workout-history-preview-sheet">
            <header class="workout-preview-header">
                <button class="workout-preview-close" data-preview-close type="button" aria-label="Back to workout history">${historyChevron("back")}</button>
                <h2 id="workout-preview-title">Workout details</h2>
                <button class="workout-preview-edit" data-preview-edit type="button">Edit</button>
            </header>
            <div class="workout-preview-content">
                <section class="workout-preview-overview">
                    <p class="history-session-date">${formatDate(session.date)}${sessionStatus(session) ? ` · ${sessionStatus(session)}` : ""}</p>
                    <h3 class="workout-preview-session-title">${escapeHtml(identity.title)}</h3>
                    ${identity.subtitle ? `<p class="history-session-subtitle">${escapeHtml(identity.subtitle)}</p>` : ""}
                    <div class="workout-preview-stats">${renderSessionMetrics(session)}${isCircuit(session) ? "" : `<div class="workout-preview-pr-stat"><span>Records</span><strong>${prCount > 0 ? `${trophyIcon()} ${prCount}` : "—"}</strong></div>`}</div>
                    <button class="secondary-btn workout-preview-resume" data-preview-resume type="button">Resume workout</button>
                    ${isCircuit(session) ? `<p class="workout-preview-circuit">${escapeHtml(CIRCUIT_PROGRESS_NOTE)} · ${circuitRoundsCompleted(session)} complete rounds</p>` : ""}
                </section>
                <h3 class="workout-preview-section-title">Exercises <span>${recordedExercises.length}</span></h3>
                <div class="workout-preview-exercises">${recordedExercises.length ? recordedExercises.map((exercise, index) => renderPreviewExercise(exercise, index)).join("") : `<p class="workout-preview-empty">No recorded exercise data in this workout.</p>`}</div>
            </div>
        </section>
    </div>`;
}

function renderPreviewExercise(exercise, index = 0) {
    const details = resolveExerciseDetails(exercise);
    const cardio = exercise.trackingType === "notes" || details.trackingType === "notes";
    const heading = `<div class="workout-preview-exercise-heading">${exerciseThumbnail(details, { loading: index < 4 ? "eager" : "lazy" })}<div><h3>${escapeHtml(details.name)}</h3><p class="workout-preview-exercise-meta">${escapeHtml(formatExerciseMeta(details, cardio))}</p></div></div>`;
    if (cardio) {
        const cardioDetails = [Number(exercise.durationMinutes) > 0 ? `${Number(exercise.durationMinutes)} min` : "", String(exercise.distance || "").trim(), String(exercise.notes || "").trim()].filter(Boolean);
        return `<section class="workout-preview-exercise">${heading}<p class="workout-preview-cardio">${cardioDetails.map(escapeHtml).join(" • ") || "Recorded"}</p></section>`;
    }
    const sets = getPreviewSets(exercise);
    return `<section class="workout-preview-exercise">${heading}<div class="workout-preview-set-columns" aria-hidden="true"><span>Set</span><span>Recorded result</span></div><div class="workout-preview-set-list">${sets.map((set, index) => renderPreviewSet(set, index)).join("") || `<p>No completed sets</p>`}</div></section>`;
}

function getPreviewSets(exercise) {
    // Preserve the detail view's existing recorded-set selection, including
    // timed holds and drop sets; the list uses the same selection.
    return (exercise.sets || []).filter(set => set.completed || Number(set.durationSeconds) > 0 || set.weight !== null || set.reps !== null).filter(set => Number.isFinite(Number(set.weight)) || Number.isFinite(Number(set.reps)));
}

function renderPreviewSet(set, index) {
    const drops = (Array.isArray(set.dropSets) ? set.dropSets : [])
        .filter(drop => drop.weight !== null || drop.reps !== null);
    return `<div class="workout-preview-parent-set"><span>${index + 1}</span><strong>${escapeHtml(formatSet(set))}</strong>${drops.length ? `<div class="workout-preview-drop-list">${drops.map((drop, dropIndex) => `<small>↳ Drop ${dropIndex + 1}</small><b>${escapeHtml(formatSet(drop))}</b>`).join("")}</div>` : ""}</div>`;
}

function resolveExerciseDetails(exercise) {
    const resolved = resolveSessionExerciseIdentity(exercise);
    return resolved.trackingType === "notes" && resolved.name === "Exercise"
        ? { ...resolved, name: "Cardio", type: resolved.type || "cardio" }
        : resolved;
}

function formatExerciseMeta(details, cardio) {
    const parts = [];
    if (details.muscleGroup) parts.push(details.muscleGroup);
    if (details.equipment) parts.push(details.equipment);
    if (!parts.length) parts.push(cardio ? "Cardio exercise" : "Resistance exercise");
    return parts.join(" • ");
}

function trophyIcon() {
    return `<svg class="workout-pr-trophy" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v3.5c0 3.2-1.7 5.5-4 5.5s-4-2.3-4-5.5V4Z"/><path d="M8 6H4.5v1.3c0 2.4 1.5 4.2 3.9 4.5M16 6h3.5v1.3c0 2.4-1.5 4.2-3.9 4.5"/><path d="M12 13v4M8.5 20h7M10 17h4"/></svg>`;
}

function getSessionDisplayIdentity(session) {
    const plan = String(session.planName || "").trim();
    const day = String(session.trainingDayName || "").trim();
    const title = day || plan || "Workout";
    return { title, subtitle: plan && plan !== title ? plan : "" };
}

function sessionStatus(session) {
    return isCircuit(session) ? "Circuit · separate progress" : isOneOff(session) ? "One-Off Workout" : "";
}

function historyChevron(direction = "forward") {
    return `<svg class="history-chevron" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${direction === "back" ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"}"/></svg>`;
}

function renderSessionMetrics(session) {
    const volume = calculateWorkoutVolume(session);
    const dropSetCount = countRecordedDropSets(session);
    return `<div><span>Duration</span><strong>${formatSavedDuration(session)}</strong></div>
        <div><span>Volume</span><strong>${volume > 0 ? formatUnitMass(volume, 0, UNIT_KINDS.LIFTING_WEIGHT) : "—"}</strong></div>
        <div><span>Completed</span><strong>${formatProgress(session)}</strong></div>
        ${dropSetCount ? `<div><span>Drop sets</span><strong>${dropSetCount}</strong></div>` : ""}`;
}

function renderHistoryExercise(exercise, loading) {
    const details = resolveExerciseDetails(exercise);
    const cardio = exercise.trackingType === "notes" || details.trackingType === "notes";
    const sets = getPreviewSets(exercise).length;
    const detail = cardio ? [Number(exercise.durationMinutes) > 0 ? `${Number(exercise.durationMinutes)} min` : "", String(exercise.distance || "").trim()].filter(Boolean).join(" · ") || "Cardio entry" : `${sets} ${sets === 1 ? "set" : "sets"}`;
    return `<li class="history-exercise-row">${exerciseThumbnail(details, { loading })}<div class="history-exercise-copy"><strong>${escapeHtml(details.name)}</strong><small>${escapeHtml(detail)}</small></div></li>`;
}

function renderHistoryCard(session, index = 0) {
    const identity = getSessionDisplayIdentity(session);
    const recordedExercises = (session.exercises || []).filter(hasRecordedExerciseData);
    const loading = index < 2 ? "eager" : "lazy";
    const status = sessionStatus(session);
    return `<article class="history-workout-card history-workout-card-clickable" data-session-id="${escapeHtml(session.id)}">
        <header class="history-workout-card-top">
            <button type="button" class="history-session-open" data-history-open aria-label="View ${escapeHtml(identity.title)} on ${escapeHtml(formatDate(session.date))}">
                <span class="history-session-identity">
                    <span class="history-session-date"><time datetime="${escapeHtml(session.date || "")}">${formatDate(session.date)}</time>${status ? ` · ${status}` : ""}</span>
                    <strong class="history-session-title">${escapeHtml(identity.title)}</strong>
                    ${identity.subtitle ? `<small class="history-session-subtitle">${escapeHtml(identity.subtitle)}</small>` : ""}
                </span>${historyChevron()}
            </button>
            <button class="delete-history-workout history-delete-action" type="button" data-session-id="${escapeHtml(session.id)}" aria-label="Delete ${escapeHtml(identity.title)}">Delete</button>
        </header>
        <div class="history-workout-metrics">${renderSessionMetrics(session)}</div>
        <ul class="history-exercise-list">${recordedExercises.map(exercise => renderHistoryExercise(exercise, loading)).join("")}</ul>
        ${recordedExercises.length ? "" : `<p class="history-session-empty">No recorded exercises</p>`}
    </article>`;
}

function countRecordedDropSets(session) {
    return (session.exercises || []).flatMap(exercise => exercise.sets || []).reduce((count, set) =>
        count + (Array.isArray(set.dropSets) ? set.dropSets : []).filter(drop =>
            drop.completed || drop.weight !== null || drop.reps !== null
        ).length, 0);
}

function hasRecordedExerciseData(exercise) {
    if (exercise?.trackingType === "notes") return Number(exercise.durationMinutes) > 0 || String(exercise.distance || "").trim() || String(exercise.notes || "").trim();
    return (exercise?.sets || []).some(set => set.completed || Number(set.durationSeconds) > 0 || set.weight !== null || set.reps !== null);
}

function formatSet(set) {
    if (set.durationSeconds != null) return `${Number(set.weight) > 0 ? formatUnitMass(Number(set.weight), 1, UNIT_KINDS.LIFTING_WEIGHT) + " added" : "Bodyweight"} · ${set.durationSeconds} sec`;
    const weight = Number(set.weight); const reps = Number(set.reps);
    const rir = set.rir !== null && set.rir !== "" && set.rir !== undefined && Number.isFinite(Number(set.rir))
        ? ` · RIR ${Number(set.rir) >= 4 ? "4+" : Math.max(0, Math.round(Number(set.rir)))}`
        : "";
    if (Number.isFinite(weight) && weight > 0 && Number.isFinite(reps)) return `${formatUnitMass(weight, 1, UNIT_KINDS.LIFTING_WEIGHT)} × ${reps}${rir}`;
    if (Number.isFinite(reps)) return `${reps} reps${rir}`;
    if (Number.isFinite(weight) && weight > 0) return `${formatUnitMass(weight, 1, UNIT_KINDS.LIFTING_WEIGHT)}${rir}`;
    return `Recorded${rir}`;
}

function capitalize(value) { const text = String(value || ""); return text ? text.charAt(0).toUpperCase() + text.slice(1) : ""; }
function refreshHistory() { const content = document.getElementById("content"); if (content) { content.innerHTML = renderWorkoutHistory(); initializeWorkoutHistory(); } }
function isOneOff(session) { return Boolean(session?.isOneOff || session?.planSnapshot?.isOneOff || String(session?.planId || "").startsWith("one-off-")); }
function formatProgress(session) {
    const sets = (session.exercises || []).flatMap(exercise => exercise.sets || []);
    const completed = sets.filter(set => set.completed || Number(set.durationSeconds) > 0 || set.weight !== null || set.reps !== null).length;
    const cardioEntries = (session.exercises || []).filter(exercise => exercise.trackingType === "notes" && (Number(exercise.durationMinutes) > 0 || String(exercise.distance || "").trim() || String(exercise.notes || "").trim())).length;
    if (!sets.length) return `${cardioEntries} ${cardioEntries === 1 ? "entry" : "entries"}`;
    return `${completed}/${sets.length} sets`;
}
function formatSavedDuration(session) { const duration = Number(session.durationMs) || Number(session.durationMinutes) * 60000; return duration > 0 ? formatDuration(duration) : "Not recorded"; }
function getActiveDuration(session) { const accumulated = Number(session.accumulatedMs) || 0; if (!session.startedAt || session.pausedAt) return accumulated; return accumulated + Math.max(0, Date.now() - new Date(session.startedAt).getTime()); }
function formatDuration(milliseconds) { const totalMinutes = Math.max(0, Math.round(milliseconds / 60000)); const hours = Math.floor(totalMinutes / 60); const minutes = totalMinutes % 60; return hours ? `${hours}h ${minutes}m` : `${minutes} min`; }
function formatDate(value) { if (!value) return "Unknown date"; return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); }
function escapeHtml(value) { return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;"); }


