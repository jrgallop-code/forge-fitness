import { ensureRoutineDayIds, newRoutineDayId, removeRoutineDay, restoreRoutineDay, remapRoutineSchedule } from './routine-day-identity.js';
import { returnToMyRoutines } from "./program-save-navigation.js";
import { openProgramDetails } from "./program-details-editor.js";
import { allowProgramAction, programTier, programTierBadge } from "./program-access.js";
import { initializeRoutineEditor } from './manual-plan-setup.js';
import { replaceRoutineExercise, duplicateRoutineDay } from './routine-builder-model.js';
import { isStaticHold, holdTarget } from "./static-holds.js";
import { initializeManualSupersetBuilder, beginSupersetEditing, decorateBuilder, applySupersetsToPlan, removePairingSlot } from "./manual-superset-builder.js?v=manual-superset-builder-2";

import {
    addCustomExercise,
    getExerciseById
}
from "./exercise-library.js?v=exercise-library-catalogue-2";


import {
    getPresetPlan
}
from "./workout-plans.js?v=proven-template-builder-1";


import {
    getExerciseOptions
}
from "./workout-ui.js?v=plan-builder-library-refresh-1";


import {
    getLastWorkoutForPlan,
    initializeActiveWorkoutUI,
    openWorkoutLogger
}
from "./workout-session.js?v=native-navigation-stability-1";


const PLAN_STORAGE_KEY =
    "forge_workout_plans";


let workingPlan = {

    name: "",
    days: []

};


let customExerciseTarget =
    null;


export function initializeWorkoutBuilder() {

    document
        .getElementById(
            "new-plan-btn"
        )
        ?.addEventListener(
            "click",
            createNewPlan
        );


    document
        .querySelectorAll(
            ".preset-plan-card"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    () => {

                        loadPreset(
                            button.dataset.planId
                        );

                    }
                );

            }
        );


    document
        .getElementById(
            "add-day-btn"
        )
        ?.addEventListener(
            "click",
            addWorkoutDay
        );


    document
        .getElementById(
            "save-plan-btn"
        )
        ?.addEventListener(
            "click",
            savePlan
        );


    document
        .getElementById(
            "close-plan-builder-btn"
        )
        ?.addEventListener(
            "click",
            closeBuilder
        );


    document
        .getElementById(
            "save-custom-exercise-btn"
        )
        ?.addEventListener(
            "click",
            saveCustomExercise
        );


    document
        .getElementById(
            "cancel-custom-exercise-btn"
        )
        ?.addEventListener(
            "click",
            hideCustomExerciseForm
        );


    const customType=document.getElementById('custom-exercise-type'),customTracking=document.getElementById('custom-exercise-tracking');
    const syncCustomTarget=()=>{
        const cardio=customType?.value==='cardio',timed=customTracking?.value==='duration';
        const target=document.getElementById('custom-exercise-reps'),label=document.getElementById('custom-exercise-target-label');
        const mode=cardio?'cardio':timed?'duration':'reps';
        if(!target||!label)return;
        label.textContent=cardio?'Target duration (minutes)':timed?'Time Range (seconds)':'Rep Range';
        if(target.dataset.mode!==mode){if(target.dataset.mode)target.dataset[target.dataset.mode+'Target']=target.value;target.value=target.dataset[mode+'Target']||(cardio?'20':timed?'20-60':'8-12');target.dataset.mode=mode;}
        target.placeholder=cardio?'20':timed?'20-60':'8-12';
        if(customTracking){customTracking.disabled=cardio;customTracking.closest('label')?.toggleAttribute('hidden',cardio);}
        const sets=document.getElementById('custom-exercise-sets');if(sets){sets.disabled=cardio;sets.closest('label')?.toggleAttribute('hidden',cardio);}
    };
    customType?.addEventListener('change',syncCustomTarget);
    customTracking?.addEventListener('change',syncCustomTarget);
    syncCustomTarget();

    initializeManualSupersetBuilder();

    renderSavedPlans();

    initializeActiveWorkoutUI();

}


let importedExerciseDialog = null;
export function openCustomExerciseForImport({name,onSave}) {
    const form=document.getElementById('custom-exercise-form');
    if(!form) { window.alert('The exercise form is unavailable. Return to Workout and try again.'); return; }
    if(importedExerciseDialog)return;
    const parent=form.parentNode,next=form.nextSibling;
    const dialog=document.createElement('dialog');dialog.className='ig-dialog';
    dialog.innerHTML='<div class="ig-top"><h2>Create exercise</h2><button type="button" aria-label="Close">✕</button></div>';
    document.body.appendChild(dialog);dialog.appendChild(form);form.hidden=false;
    importedExerciseDialog={dialog,form,parent,next};
    customExerciseTarget={onImportSave:onSave};
    document.getElementById('custom-exercise-name').value=name || '';
    const message=document.getElementById('custom-exercise-message');if(message)message.textContent='';
    const cleanup=()=>{const context=importedExerciseDialog;if(!context)return;context.form.hidden=true;context.parent.insertBefore(context.form,context.next?.parentNode===context.parent?context.next:null);importedExerciseDialog=null;customExerciseTarget=null;dialog.remove();};
    dialog.onclose=cleanup;dialog.querySelector('button').onclick=()=>dialog.close();dialog.showModal();
}

function showCustomExerciseForm() {

    const form =
        document.getElementById(
            "custom-exercise-form"
        );


    if (form) {

        form.hidden =
            false;


        form.scrollIntoView({
            behavior:
                "smooth",

            block:
                "start"
        });

    }

}


function hideCustomExerciseForm() {
    if(importedExerciseDialog) { importedExerciseDialog.dialog.close(); return; }

    const form =
        document.getElementById(
            "custom-exercise-form"
        );


    if (form) {

        form.hidden =
            true;

    }


    customExerciseTarget =
        null;

}


function saveCustomExercise() {

    if (!customExerciseTarget) {
        return;
    }


    const name =
        document
            .getElementById(
                "custom-exercise-name"
            )
            ?.value
            .trim();


    const message =
        document.getElementById(
            "custom-exercise-message"
        );


    if (!name) {

        if (message) {

            message.textContent =
                "Enter an exercise name.";

        }


        return;

    }


    const exercise =
        addCustomExercise({

            name,

            muscleGroup:
                document
                    .getElementById(
                        "custom-exercise-muscle"
                    )
                    ?.value,

            equipment:
                document
                    .getElementById(
                        "custom-exercise-equipment"
                    )
                    ?.value,

            type:
                document
                    .getElementById(
                        "custom-exercise-type"
                    )
                    ?.value,

            trackingType: document.getElementById('custom-exercise-tracking')?.value || 'reps',
            defaultDurationMinutes: document.getElementById('custom-exercise-type')?.value === 'cardio' ? Number(document.getElementById('custom-exercise-reps')?.value) : undefined,

            recommendedReps:
                document
                    .getElementById(
                        "custom-exercise-reps"
                    )
                    ?.value,

            defaultSets:
                document
                    .getElementById(
                        "custom-exercise-sets"
                    )
                    ?.value

        });


    if (!exercise) {
        return;
    }


    if (customExerciseTarget?.onImportSave) {
        const callback=customExerciseTarget.onImportSave;
        hideCustomExerciseForm();
        callback(exercise);
        return;
    }

    const target =
        workingPlan
            .days[
                customExerciseTarget
                    .dayIndex
            ]
            ?.exercises[
                customExerciseTarget
                    .exerciseIndex
            ];


    if (target) {

        target.id =
            exercise.id;


        target.sets =
            exercise.defaultSets;


        target.reps =
            exercise.recommendedReps;

    }


    const nameInput =
        document.getElementById(
            "custom-exercise-name"
        );


    if (nameInput) {

        nameInput.value =
            "";

    }


    hideCustomExerciseForm();


    renderWorkoutDays();

}


function createNewPlan() {

    workingPlan = {

        name: "",
        days: []

    };


    beginSupersetEditing(workingPlan);

    showBuilder();


    addWorkoutDay();

}


function loadPreset(planId) {

    const preset =
        getPresetPlan(
            planId
        );


    if (!preset || !allowProgramAction(preset)) {
        return;
    }


    workingPlan =
        JSON.parse(
            JSON.stringify(
                preset
            )
        );


    ensureRoutineDayIds(workingPlan);
    workingPlan.sourceTemplateId = preset.id;
    workingPlan.accessTier = programTier(preset);
    delete workingPlan.id;

    beginSupersetEditing(workingPlan);


    showBuilder();


    const nameInput =
        document.getElementById(
            "plan-name"
        );


    if (nameInput) {

        nameInput.value =
            workingPlan.name;

    }


    renderWorkoutDays();

}


function showBuilder() {

    const builder =
        document.getElementById(
            "plan-builder"
        );

    const workoutHome =
        document.querySelector(
            "[data-workout-home]"
        );

    const liveLanding =
        document.querySelector(
            "[data-workout-live-landing]"
        );


    if (liveLanding) {

        liveLanding.hidden =
            true;

    }


    if (workoutHome) {

        workoutHome.hidden =
            true;

    }


    if (builder) {

        builder.hidden =
            false;
        const routineStatus = builder.querySelector("[data-routine-status]");
        if (routineStatus) routineStatus.textContent = "";

        document.dispatchEvent(new CustomEvent("levelup:plan-builder-opened", {
            detail: { editing: Boolean(workingPlan.id) }
        }));

        builder.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    }

}


function editSavedPlan(plan) {

    if (!plan || typeof plan !== "object" || !allowProgramAction(plan)) {
        return false;
    }


    workingPlan =
        JSON.parse(
            JSON.stringify(
                plan
            )
        );


    ensureRoutineDayIds(workingPlan);
    beginSupersetEditing(workingPlan);

    showBuilder();


    const nameInput =
        document.getElementById(
            "plan-name"
        );


    if (nameInput) {

        nameInput.value =
            workingPlan.name ||
            "";

    }


    renderWorkoutDays();


    document
        .getElementById(
            "plan-builder"
        )
        ?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });


    return true;

}


export function editSavedWorkoutPlan(planId) {

    const normalizedPlanId =
        String(planId || "");


    const plan =
        getSavedPlans()
            .find(savedPlan =>
                String(savedPlan?.id || "") ===
                normalizedPlanId
            );


    return editSavedPlan(plan);

}


function closeBuilder({
    revealSavedPlan = false, skipScroll = false
} = {}) {

    const builder =
        document.getElementById(
            "plan-builder"
        );

    const workoutHome =
        document.querySelector(
            "[data-workout-home]"
        );


    if (builder) {

        builder.hidden =
            true;

    }


    hideCustomExerciseForm();


    if (workoutHome) {

        workoutHome.hidden =
            false;

    }


    const destination =
        revealSavedPlan && workingPlan.id
            ? document.querySelector(
                `[data-custom-plan-id="${workingPlan.id}"]`
            )
            : workoutHome;


    if (!skipScroll) destination?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


function addWorkoutDay() {

    const names = new Set(workingPlan.days.map(day=>day.name));
    let number = workingPlan.days.length + 1;
    while(names.has(`Day ${number}`)) number++;
    workingPlan.days.push({
        routineDayId: newRoutineDayId(),
        name:
            `Day ${number}`,

        exercises: []

    });


    renderWorkoutDays();
    document.dispatchEvent(new CustomEvent('levelup:routine-day-selected',{detail:{dayIndex:workingPlan.days.length-1}}));

}


function addExercise(dayIndex) {

    workingPlan
        .days[dayIndex]
        .exercises
        .push({

            id: "",

            sets: 3,

            reps: ""

        });


    renderWorkoutDays();

}


function removeExercise(
    dayIndex,
    exerciseIndex
) {

    removePairingSlot(dayIndex, exerciseIndex);

    workingPlan
        .days[dayIndex]
        .exercises
        .splice(
            exerciseIndex,
            1
        );


    renderWorkoutDays();

}


function changeRoutineDay(index,removed = null) {
    // Sync any pending legacy superset controls before shifting day indices.
    applySupersetsToPlan(workingPlan);
    const result = removed ? restoreRoutineDay(workingPlan,removed) : removeRoutineDay(workingPlan,index);
    if (result == null || result === -1) return null;
    beginSupersetEditing(workingPlan);
    renderWorkoutDays();
    const next = removed ? result : Math.min(index,workingPlan.days.length-1);
    document.dispatchEvent(new CustomEvent('levelup:routine-day-selected',{detail:{dayIndex:next}}));
    return result;
}

function renderWorkoutDays() {

    const container =
        document.getElementById(
            "workout-days"
        );


    if (!container) {
        return;
    }


    container.innerHTML =
        workingPlan.days.map(
            (day, dayIndex) => `

                <div class="workout-day-card">

                    <input
                        class="day-name-input"
                        data-day-index="${dayIndex}"
                        type="text"
                        value="${escapeBuilderHtml(day.name)}"
                    >


                    <div class="exercise-builder-list">

                        ${day.exercises.map(
                            (
                                plannedExercise,
                                exerciseIndex
                            ) => {

                                const exercise =
                                    getExerciseById(
                                        plannedExercise.id
                                    );


                                return `

                                    <div class="exercise-builder-row">

                                        <select
                                            class="exercise-select"
                                            data-day-index="${dayIndex}"
                                            data-exercise-index="${exerciseIndex}"
                                        >

                                            ${getExerciseOptions(plannedExercise.id)}

                                        </select>


                                        ${exercise ? `
                                            <button
                                                class="builder-exercise-guide"
                                                data-exercise-id="${exercise.id}"
                                                type="button"
                                            >
                                                View Form Guide
                                            </button>
                                        ` : ""}


                                        ${exercise?.trackingType === "notes"
                                            ? `
                                                <div class="exercise-prescription cardio-prescription">

                                                    <label>
                                                        Cardio Notes

                                                        <textarea
                                                            class="exercise-notes"
                                                            data-day-index="${dayIndex}"
                                                            data-exercise-index="${exerciseIndex}"
                                                            placeholder="Example: 20 min, 4 km, moderate pace, resistance 6"
                                                        >${escapeBuilderHtml(plannedExercise.notes || "")}</textarea>
                                                    </label>

                                                </div>
                                            `
                                            : `
                                                <div class="exercise-prescription">

                                                    <label>
                                                        Sets

                                                        <input
                                                            class="exercise-sets"
                                                            data-day-index="${dayIndex}"
                                                            data-exercise-index="${exerciseIndex}"
                                                            type="number"
                                                            min="1"
                                                            max="10"
                                                            value="${plannedExercise.sets}"
                                                        >
                                                    </label>


                                                    <label>
                                                        ${isStaticHold(plannedExercise) ? "Time (seconds)" : "Reps"}

                                                        <input
                                                            class="exercise-reps"
                                                            data-day-index="${dayIndex}"
                                                            data-exercise-index="${exerciseIndex}"
                                                            type="text"
                                                            value="${isStaticHold(plannedExercise) ? holdTarget(plannedExercise.reps, exercise?.recommendedReps || "20-60 sec") : escapeBuilderHtml(plannedExercise.reps)}"
                                                            placeholder="${isStaticHold(plannedExercise) ? "20-60 sec" : "8-12"}"
                                                        >
                                                    </label>

                                                </div>
                                            `
                                        }


                                        <div class="exercise-recommendation">

                                            ${
                                                exercise
                                                    ? `
                                                        <span>
                                                            ${exercise.type}
                                                        </span>

                                                        <strong>
                                                            ${exercise.trackingType === "notes"
                                                                ? "Record the session details in your notes."
                                                                : `Suggested: ${exercise.recommendedReps}${isStaticHold(exercise) ? "" : " reps"}`
                                                            }
                                                        </strong>
                                                    `
                                                    : `
                                                        Choose an exercise
                                                        to see recommendations.
                                                    `
                                            }

                                        </div>


                                        <button
                                            class="remove-exercise-btn"
                                            data-day-index="${dayIndex}"
                                            data-exercise-index="${exerciseIndex}"
                                            type="button"
                                        >
                                            Remove
                                        </button>

                                    </div>

                                `;

                            }
                        ).join("")}

                    </div>


                    <button
                        class="add-exercise-btn secondary-btn"
                        data-day-index="${dayIndex}"
                        type="button"
                    >
                        + Add Exercise
                    </button>

                </div>

            `
        ).join("");


    attachBuilderListeners();
    decorateBuilder(container);
    initializeRoutineEditor({plan: workingPlan, render: renderWorkoutDays, remove: removeExercise, removeDay: index => changeRoutineDay(index), restoreDay: removed => changeRoutineDay(removed.index,removed), duplicate: di => {const index=duplicateRoutineDay(workingPlan,di);if(index<0)return;beginSupersetEditing(workingPlan);renderWorkoutDays();document.dispatchEvent(new CustomEvent('levelup:routine-day-selected',{detail:{dayIndex:index}}));}, changed: () => beginSupersetEditing(workingPlan)});
    document.dispatchEvent(new CustomEvent("levelup:plan-builder-rendered"));

}



function attachBuilderListeners() {

    document
        .querySelectorAll(
            ".add-exercise-btn"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    () => {

                        addExercise(
                            Number(
                                button.dataset.dayIndex
                            )
                        );

                    }
                );

            }
        );


    document
        .querySelectorAll(
            ".remove-exercise-btn"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    () => {

                        removeExercise(

                            Number(
                                button.dataset.dayIndex
                            ),

                            Number(
                                button.dataset.exerciseIndex
                            )

                        );

                    }
                );

            }
        );


    document
        .querySelectorAll(
            ".builder-exercise-guide"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    () => {

                        document.dispatchEvent(
                            new CustomEvent(
                                "levelup:open-exercise-guide",
                                {
                                    detail: {
                                        exerciseId: button.dataset.exerciseId,
                                        sourceSelector: "#plan-builder"
                                    }
                                }
                            )
                        );

                    }
                );

            }
        );


    document
        .querySelectorAll(
            ".exercise-select"
        )
        .forEach(
            select => {

                const dayIndex =
                    Number(
                        select.dataset.dayIndex
                    );


                const exerciseIndex =
                    Number(
                        select.dataset.exerciseIndex
                    );


                const current =
                    workingPlan
                        .days[dayIndex]
                        .exercises[
                            exerciseIndex
                        ];


                select.value =
                    current.id;


                select.addEventListener(
                    "change",
                    () => {

                        if (
                            select.value ===
                            "__add_custom__"
                        ) {

                            customExerciseTarget = {
                                dayIndex,
                                exerciseIndex
                            };


                            showCustomExerciseForm();


                            select.value =
                                current.id;


                            return;

                        }


                        const exercise =
                            getExerciseById(
                                select.value
                            );


                        const replacement = replaceRoutineExercise(current, exercise || {id: select.value});
                        Object.keys(current).forEach(key => delete current[key]);
                        Object.assign(current, replacement);


                        if (exercise) {

                            current.sets =
                                exercise.defaultSets;


                            current.reps =
                                exercise.recommendedReps;


                            current.notes =
                                current.notes ||
                                "";

                        }


                        renderWorkoutDays();

                    }
                );

            }
        );


    document
        .querySelectorAll(
            ".exercise-sets"
        )
        .forEach(
            input => {

                input.addEventListener(
                    "change",
                    () => {

                        const dayIndex =
                            Number(
                                input.dataset.dayIndex
                            );


                        const exerciseIndex =
                            Number(
                                input.dataset.exerciseIndex
                            );


                        workingPlan
                            .days[dayIndex]
                            .exercises[
                                exerciseIndex
                            ]
                            .sets =
                            Number(
                                input.value
                            );

                    }
                );

            }
        );


    document
        .querySelectorAll(
            ".exercise-notes"
        )
        .forEach(
            input => {

                input.addEventListener(
                    "change",
                    () => {

                        const dayIndex =
                            Number(
                                input.dataset.dayIndex
                            );


                        const exerciseIndex =
                            Number(
                                input.dataset.exerciseIndex
                            );


                        workingPlan
                            .days[dayIndex]
                            .exercises[
                                exerciseIndex
                            ]
                            .notes =
                            input.value;

                    }
                );

            }
        );


    document
        .querySelectorAll(
            ".exercise-reps"
        )
        .forEach(
            input => {

                input.addEventListener(
                    "change",
                    () => {

                        const dayIndex =
                            Number(
                                input.dataset.dayIndex
                            );


                        const exerciseIndex =
                            Number(
                                input.dataset.exerciseIndex
                            );


                        workingPlan
                            .days[dayIndex]
                            .exercises[
                                exerciseIndex
                            ]
                            .reps =
                            isStaticHold(workingPlan.days[dayIndex].exercises[exerciseIndex]) ? holdTarget(input.value) : input.value;

                    }
                );

            }
        );


    document
        .querySelectorAll(
            ".day-name-input"
        )
        .forEach(
            input => {

                input.addEventListener(
                    "change",
                    () => {

                        workingPlan
                            .days[
                                Number(
                                    input.dataset.dayIndex
                                )
                            ]
                            .name =
                            input.value;

                    }
                );

            }
        );

}



function savePlan() {
    if (!workingPlan.days.length || workingPlan.days.some(day => !day.exercises.length || day.exercises.some(ex => !ex.id))) {
        showMessage("Add at least one exercise to each day before saving."); return;
    }
    for (const day of workingPlan.days) for (const ex of day.exercises) {
        if ((ex.setTargets || []).some(t => t.weight != null && (!Number.isFinite(t.weight) || t.weight < 0)) ||
            (ex.cardioTarget?.durationMinutes != null && (ex.cardioTarget.durationMinutes < 0 || ex.cardioTarget.durationMinutes > 1440))) {
            showMessage("Check your exercise targets. Weights and times must be valid positive values."); return;
        }
    }


    applySupersetsToPlan(workingPlan);

    // Full-day circuits use the same data contract and dedicated logger as
    // Level Up's circuit templates. Mixed plans remain ordinary lifting plans.
    const circuitDay = workingPlan.days.length === 1 ? workingPlan.days[0] : null;
    const allCircuit = Boolean(circuitDay && circuitDay.exercises.length >= 2 &&
        circuitDay.exercises.every(ex => ex.groupType === 'circuit' &&
            ex.supersetGroup === circuitDay.exercises[0].supersetGroup));
    if (allCircuit) {
        workingPlan.trainingContext = 'circuit';
        workingPlan.trainingType = 'circuit';
        workingPlan.circuitId = workingPlan.id || 'custom-circuit-' + Date.now();
        workingPlan.rounds = Math.max(1, Number(circuitDay.exercises[0].sets) || 3);
        workingPlan.circuitRestSeconds = Number.isFinite(Number(workingPlan.circuitRestSeconds))
            ? Number(workingPlan.circuitRestSeconds) : 60;
        circuitDay.exercises.forEach(ex => {
            ex.sets = workingPlan.rounds;
            ex.trainingContext = 'circuit';
            ex.circuitId = workingPlan.circuitId;
        });
    } else if (workingPlan.circuitId?.startsWith('custom-circuit-')) {
        delete workingPlan.trainingContext;
        delete workingPlan.trainingType;
        delete workingPlan.circuitId;
        delete workingPlan.rounds;
        delete workingPlan.circuitRestSeconds;
        for (const day of workingPlan.days) for (const ex of day.exercises) {
            delete ex.trainingContext;
            delete ex.circuitId;
        }
    }

    const nameInput =
        document.getElementById(
            "plan-name"
        );


    workingPlan.name =
        nameInput?.value.trim() ||
        "My Workout Plan";


    openProgramDetails(workingPlan,{onSave: savePlanWithDetails});
}

function savePlanWithDetails(plan) {
    workingPlan = plan;
    const plans =
        getSavedPlans();


    workingPlan.id =
        workingPlan.id ||
        `plan-${Date.now()}`;


    const existingIndex =
        plans.findIndex(
            plan =>
                plan.id ===
                workingPlan.id
        );


    const scheduleKey = "level_up_workout_schedule_v1";
    const originalSchedule = localStorage.getItem(scheduleKey);
    let remapped = null, scheduleChanged = false;
    if (existingIndex >= 0) {
        const before = plans[existingIndex];
        ensureRoutineDayIds(workingPlan);
        if (originalSchedule) {
            const schedule = JSON.parse(originalSchedule);
            remapped = remapRoutineSchedule(schedule,before,workingPlan);
            scheduleChanged = remapped !== schedule;
        }

        plans[existingIndex] =
            workingPlan;

    }

    else {

        plans.push(
            workingPlan
        );

    }


    // Commit calendar and plan together; roll back the calendar if the plan write fails.
    if (scheduleChanged) localStorage.setItem(scheduleKey,JSON.stringify(remapped));
    try {
        localStorage.setItem(PLAN_STORAGE_KEY,JSON.stringify(plans));
    } catch (error) {
        if (scheduleChanged) localStorage.setItem(scheduleKey,originalSchedule);
        throw error;
    }
    if (scheduleChanged) document.dispatchEvent(new CustomEvent("levelup:workout-schedule-changed"));

    renderSavedPlans(plans);


    showMessage(
        "Workout plan saved."
    );


    closeBuilder({revealSavedPlan:false,skipScroll:true});
    returnToMyRoutines(workingPlan.id);

}



function getSavedPlans() {

    const stored =
        localStorage.getItem(
            PLAN_STORAGE_KEY
        );


    if (!stored) {
        return [];
    }


    try {

        const plans =
            JSON.parse(stored);


        return Array.isArray(plans)
            ? plans
            : [];

    }

    catch {

        return [];

    }

}



function renderSavedPlans(
    suppliedPlans = null
) {

    const container =
        document.getElementById(
            "saved-plan-list"
        );


    if (!container) {
        return;
    }


    const plans =
        (
            Array.isArray(suppliedPlans)
                ? suppliedPlans
                : getSavedPlans()
        )
        .filter(plan =>
            plan &&
            typeof plan === "object"
        );


    container.replaceChildren();


    if (!plans.length) {

        container.innerHTML = `
            <div class="workout-empty-state">

                <div class="empty-state-icon">
                    ＋
                </div>

                <h4>
                    Your custom plans will appear here
                </h4>

                <p>
                    Create a plan from scratch or use a Level Up
                    template as your starting point.
                </p>

            </div>
        `;


        return;

    }


    plans.forEach(plan => {

        const days =
            Array.isArray(plan.days)
                ? plan.days
                : [];


        const totalSets =
            days.reduce(
                (planTotal, day) => {

                    const exercises =
                        Array.isArray(
                            day?.exercises
                        )
                            ? day.exercises
                            : [];


                    return planTotal +
                        exercises.reduce(
                            (dayTotal, exercise) =>
                                dayTotal +
                                (
                                    Number(
                                        exercise?.sets
                                    ) ||
                                    0
                                ),
                            0
                        );

                },
                0
            );


        const card =
            document.createElement(
                "article"
            );


        card.className =
            "preset-plan-card";


        if (plan.sourceTemplateId) card.insertAdjacentHTML("afterbegin", programTierBadge(plan));
        card.dataset.customPlanId =
            plan.id ||
            "";


        const label =
            document.createElement(
                "span"
            );


        label.className =
            "plan-type-label";


        label.textContent =
            "CUSTOM PLAN";


        const title =
            document.createElement(
                "h4"
            );


        title.textContent =
            plan.name ||
            "My Workout Plan";


        const summary =
            document.createElement(
                "p"
            );


        summary.textContent =
            `${days.length} ${days.length === 1
                ? "session"
                : "sessions"}/week • ${totalSets} planned working sets`;


        const lastSession =
            getLastWorkoutForPlan(
                plan.id
            );


        const lastWorkout =
            document.createElement(
                "p"
            );


        lastWorkout.className =
            "plan-last-workout";


        lastWorkout.textContent =
            lastSession
                ? `Last workout: ${formatPlanWorkoutDate(
                    lastSession.date
                )}`
                : "Hasn't started yet";


        const dayNames =
            document.createElement(
                "div"
            );


        dayNames.className =
            "template-details";


        dayNames.textContent =
            days
                .map(day =>
                    day?.name ||
                    "Unnamed Day"
                )
                .join(" • ") ||
            "No training days added";


        const editButton =
            document.createElement(
                "button"
            );


        editButton.className =
            "secondary-btn";


        editButton.type =
            "button";


        editButton.textContent =
            "Edit Plan";


        editButton.addEventListener(
            "click",
            () => {

                editSavedPlan(plan);

            }
        );


        const logButton =
            document.createElement(
                "button"
            );


        logButton.className =
            "primary-btn";


        logButton.type =
            "button";


        logButton.textContent =
            "Log a Workout";


        logButton.addEventListener(
            "click",
            () =>
                openWorkoutLogger(
                    plan
                )
        );


        const deleteButton =
            document.createElement(
                "button"
            );


        deleteButton.className =
            "secondary-btn remove-exercise-btn";


        deleteButton.type =
            "button";


        deleteButton.textContent =
            "Delete Plan";


        deleteButton.addEventListener(
            "click",
            () => {

                const confirmed =
                    window.confirm(
                        `Delete "${plan.name || "My Workout Plan"}"? This cannot be undone.`
                    );


                if (!confirmed) {
                    return;
                }


                const updatedPlans =
                    getSavedPlans()
                        .filter(savedPlan =>
                            savedPlan.id !==
                            plan.id
                        );


                localStorage.setItem(
                    PLAN_STORAGE_KEY,
                    JSON.stringify(
                        updatedPlans
                    )
                );


                if (
                    workingPlan.id ===
                    plan.id
                ) {

                    workingPlan = {
                        name: "",
                        days: []
                    };


                    const builder =
                        document.getElementById(
                            "plan-builder"
                        );


                    if (builder) {

                        builder.hidden =
                            true;

                    }

                }


                renderSavedPlans(
                    updatedPlans
                );


                showMessage(
                    "Workout plan deleted."
                );

            }
        );


        const cardActions =
            document.createElement(
                "div"
            );


        cardActions.className =
            "builder-footer";


        cardActions.append(
            logButton,
            editButton,
            deleteButton
        );


        card.append(
            label,
            title,
            summary,
            lastWorkout,
            dayNames,
            cardActions
        );


        container.appendChild(
            card
        );

    });

}



function formatPlanWorkoutDate(
    dateValue
) {

    if (!dateValue) {
        return "Unknown date";
    }


    return new Intl.DateTimeFormat(
        undefined,
        {
            year: "numeric",
            month: "short",
            day: "numeric"
        }
    )
    .format(
        new Date(
            `${dateValue}T00:00:00`
        )
    );

}



function showMessage(message) {

    const element =
        document.getElementById(
            "workout-builder-message"
        );


    if (element) {

        element.textContent =
            message;
        const routineStatus = document.querySelector("#plan-builder [data-routine-status]");
        if (routineStatus) routineStatus.textContent = message;

    }

}

function escapeBuilderHtml(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "'":"&#39;"}[c])); }
