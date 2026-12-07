import { programTierBadge } from "./program-access.js";
import {
    getAllExercises
}
from "./exercise-library.js?v=exercise-library-catalogue-2";


import {
    presetPlans
}
from "./workout-plans.js?v=proven-template-builder-1";

import { celebrityWorkoutPlans } from "./celebrity-workout-plans.js?v=celebrity-plans-2-women-heroes";
import { bodybuilderWorkoutPlans } from "./bodybuilder-workout-plans.js?v=bodybuilder-library-3";
import { celebrityExpansionPlans } from "./celebrity-expansion-plans.js?v=celebrity-expansion-2";

import { getPlanArtwork } from "./workout-art-manifest.js?v=workout-art-direction-1";
const cataloguePlans = [
    ...presetPlans,
    ...celebrityWorkoutPlans,
    ...bodybuilderWorkoutPlans,
    ...celebrityExpansionPlans
].filter((plan, index, plans) => plans.findIndex(candidate => candidate.id === plan.id) === index);


export function renderWorkoutBuilder() {
    const exerciseMap = new Map(getAllExercises().map(exercise => [exercise.id, exercise]));


    return `

        <section class="section-card workout-page"><style>
.workout-page .discovery-search{display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:14px;padding:0 12px;background:var(--surface,var(--card));color:var(--muted);margin:12px 0 10px}
.workout-page .discovery-search input{flex:1;min-width:0;border:0;background:transparent;color:var(--text);outline:none;min-height:46px;font-size:16px;padding:0}
.workout-page .discovery-search:focus-within{border-color:var(--accent,var(--red))}
.workout-page .discovery-chips{display:flex;gap:7px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}
.workout-page .discovery-chips button{flex:none;border:1px solid var(--line);border-radius:999px;background:var(--card,var(--surface));color:var(--text);padding:8px 13px;font:inherit;font-size:12px;white-space:nowrap}
.workout-page .discovery-chips button[aria-pressed=true]{background:var(--accent,var(--red));color:var(--accent-contrast,#fff);border-color:transparent}
.workout-page [data-discovery-filter-row][hidden],.workout-page [data-catalogue-more][hidden],.workout-page .catalogue-grid .catalogue-plan-card[hidden]{display:none!important}
.workout-page .catalogue-grid.preset-grid{display:flex;flex-direction:column;gap:9px}
.workout-page .catalogue-grid .catalogue-plan-card:not([hidden]){display:grid!important;grid-template-columns:minmax(78px,28%) minmax(0,1fr);grid-template-areas:"art top" "art title" "art desc" "art meta";gap:4px 12px;align-items:start;text-align:left;padding:10px;border-radius:15px;box-shadow:none;transform:none}
.workout-page .catalogue-plan-card .discovery-cover{grid-area:art;width:100%;height:100%;max-height:120px;min-height:88px;object-fit:cover;border-radius:10px;align-self:stretch}
.workout-page .catalogue-plan-card .template-card-top{grid-area:top;margin:0;display:flex;flex-wrap:wrap;gap:4px}
.workout-page .catalogue-grid .catalogue-plan-card h4{grid-area:title;margin:0;font-size:16px;line-height:1.2}
.workout-page .catalogue-grid .catalogue-plan-card p{grid-area:desc;margin:0;font-size:12px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.workout-page .catalogue-grid .catalogue-plan-card .template-details{grid-area:meta;margin:3px 0 0;gap:7px;font-size:11px;display:flex;flex-wrap:wrap}
.workout-page .catalogue-plan-card .catalogue-equipment,.workout-page .catalogue-plan-card .template-action{display:none}
.workout-page .workout-catalogue-title{display:none}
</style>

            <div class="workout-page-title">

                <div>

                    <span class="eyebrow">
                        TRAINING
                    </span>

                    <h2>
                        Workouts
                    </h2>

                    <p class="section-description">
                        Find the right program for your goals.
                    </p>

                </div>

            </div>


            <div data-workout-home>


                <!-- MY WORKOUTS -->

                <section class="workout-home-section">

                    <div class="workout-section-heading compact-workout-heading">

                        <div>

                            <h3>My Workouts</h3>

                            <p>Your saved plans, ready when you are.</p>

                        </div>

                        <button id="new-plan-btn" class="secondary-btn" type="button">
                            + Create
                        </button>

                    </div>

                    <div id="saved-plan-list" class="workout-plan-grid is-collapsed">

                        <div class="workout-empty-state">

                            <div class="empty-state-icon">＋</div>

                            <h4>Your workouts will appear here</h4>

                            <p>Create a plan or start with a Level Up template.</p>

                        </div>

                    </div>

                </section>

                <!-- NATIVE EXPANDABLE CATALOGUE -->

                <details class="workout-home-section workout-catalogue-details" open>

                    <summary class="catalogue-summary">

                        <span class="catalogue-summary-copy">

                            <span class="eyebrow">WORKOUT CATALOGUE</span>

                            <strong>Find Your Next Plan</strong>

                            <small>Browse by schedule, equipment and workout length.</small>

                        </span>

                        <span class="primary-btn catalogue-summary-action">Browse Templates</span>

                    </summary>

                    <div class="workout-catalogue-view" data-catalogue-view>

                        <div class="workout-catalogue-title">

                            <span class="eyebrow">LEVEL UP</span>

                            <h3>Workout Catalogue</h3>

                            <p>Choose a structure, preview it, then customize it.</p>

                        </div>

                <div class="discovery-search"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input type="search" data-catalogue-search placeholder="Search programs or exercises" aria-label="Search programs or exercises"></div><div class="discovery-chips" aria-label="Quick filters"><button type="button" data-discovery-chip="all" aria-pressed="true">All</button><button type="button" data-discovery-chip="hypertrophy" aria-pressed="false">Hypertrophy</button><button type="button" data-discovery-chip="strength" aria-pressed="false">Strength</button><button type="button" data-discovery-chip="glute" aria-pressed="false">Glute</button><button type="button" data-discovery-chip="beginner" aria-pressed="false">Beginner</button></div><button type="button" class="secondary-btn" data-discovery-filters aria-expanded="false">Filters</button><div class="catalogue-filter-row" data-discovery-filter-row hidden>

                    <select data-catalogue-type aria-label="Filter by workout type">
                        <option value="">Any type</option>
                        <option value="hypertrophy">Hypertrophy</option>
                        <option value="hybrid">Hybrid (Weights + Cardio)</option>
                        <option value="cardio">Cardio</option>
                    </select>


                    <select data-catalogue-days aria-label="Filter by days per week">
                        <option value="">Any days</option>
                        <option value="2">2 days</option>
                        <option value="3">3 days</option>
                        <option value="4">4 days</option>
                        <option value="5">5 days</option>
                        <option value="6">6 days</option>
                    </select>

                    <select data-catalogue-equipment aria-label="Filter by equipment">
                        <option value="">Any equipment</option>
                        <option value="barbell">Barbell</option>
                        <option value="dumbbell">Dumbbells</option>
                        <option value="machine">Machines</option>
                        <option value="cable">Cable</option>
                        <option value="bodyweight">Bodyweight</option>
                    </select>

                    <select data-catalogue-duration aria-label="Filter by duration">
                        <option value="">Any duration</option>
                        <option value="45">Up to 45 min</option>
                        <option value="60">46–60 min</option>
                        <option value="61">60+ min</option>
                    </select>

                </div>

                <button class="secondary-btn catalogue-more-btn" type="button" data-catalogue-more hidden>More Filters</button>

                <div class="catalogue-more-filters" data-catalogue-more-panel hidden>

                    <select data-catalogue-level aria-label="Filter by experience level">
                        <option value="">Any experience</option>
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                    </select>

                </div>

                <p class="catalogue-result-count" data-catalogue-count></p>

                <div class="preset-grid catalogue-grid" data-hydrated="true">

                    ${cataloguePlans.map(plan => {
                        const equipment = getPlanEquipment(plan, exerciseMap);
                        const art = getPlanArtwork(plan);
                        return `<button type="button" class="preset-plan-card catalogue-plan-card" data-plan-id="${escapeHtml(plan.id)}" data-name="${escapeHtml(plan.name.toLowerCase())}" data-days="${escapeHtml(plan.daysPerWeek)}" data-duration="${escapeHtml(plan.estimatedMinutes)}" data-level="${escapeHtml(String(plan.level).toLowerCase())}" data-type="${escapeHtml(String(plan.trainingType||"Hypertrophy").toLowerCase()+" "+String(plan.catalogueCategory||""))}" data-equipment="${escapeHtml(equipment.toLowerCase())}">${programTierBadge(plan)}<img class="discovery-cover" data-src="${escapeHtml(art.src)}" alt="" loading="lazy" decoding="async"><div class="template-card-top"><span class="plan-type-label">${escapeHtml(plan.sourceLabel||"LEVEL UP TEMPLATE")}</span><span class="template-frequency">${plan.daysPerWeek} days/week</span></div><h4>${escapeHtml(plan.name)}</h4><p>${escapeHtml(plan.description)}</p><div class="template-details"><span>${escapeHtml(plan.estimatedMinutes)} min</span><span>${escapeHtml(plan.trainingType||"Hypertrophy")}</span><span>${escapeHtml(plan.level)}</span></div><div class="catalogue-equipment">${escapeHtml(equipment)}</div><div class="template-action">View &amp; Customize →</div></button>`;
                    }).join("")}

                </div>

                <div class="catalogue-empty" data-catalogue-empty hidden>
                    No programs match your search. Try another term or clear filters.
                </div>



                    </div>

                </details>


            </div>


            <!-- BUILDER -->

            <section
                id="plan-builder"
                class="plan-builder"
                hidden
            >

                <div class="builder-heading">

                    <div>

                        <span class="eyebrow">
                            PLAN BUILDER
                        </span>

                        <h3>
                            Build Your Workout Plan
                        </h3>

                        <p>
                            Add your training days, exercises,
                            sets and target rep ranges.
                        </p>

                    </div>

                    <button
                        id="close-plan-builder-btn"
                        class="secondary-btn"
                        type="button"
                        aria-label="Close plan builder"
                    >
                        Close Builder
                    </button>

                </div>


                <div class="builder-field">

                    <label for="plan-name">
                        Plan Name
                    </label>

                    <input
                        id="plan-name"
                        type="text"
                        placeholder="Example: My 4-Day Hypertrophy Plan"
                    >

                </div>


                <section
                    id="custom-exercise-form"
                    class="custom-exercise-form"
                    hidden
                >

                    <h4>Add Custom Exercise</h4>

                    <div class="custom-exercise-grid">

                        <label>
                            Exercise Name
                            <input
                                id="custom-exercise-name"
                                type="text"
                                placeholder="Example: Landmine Row"
                            >
                        </label>

                        <label>
                            Primary Muscle
                            <select id="custom-exercise-muscle">
                                <option>Chest</option>
                                <option>Back</option>
                                <option>Shoulders</option>
                                <option>Rear Delts</option>
                                <option>Biceps</option>
                                <option>Triceps</option>
                                <option>Quads</option>
                                <option>Hamstrings</option>
                                <option>Glutes</option>
                                <option>Calves</option>
                                <option>Core</option>
                                <option>Other</option>
                            </select>
                        </label>

                        <label>
                            Equipment
                            <select id="custom-exercise-equipment">
                                <option>Barbell</option>
                                <option>Dumbbells</option>
                                <option>Cable</option>
                                <option>Machine</option>
                                <option>Bodyweight</option>
                                <option>Other</option>
                            </select>
                        </label>

                        <label>
                            Exercise Type
                            <select id="custom-exercise-type">
                                <option value="compound">Compound</option>
                                <option value="isolation">Isolation</option>
                                <option value="cardio">Cardio</option>
                            </select>
                        </label>

                        <label>
                            Tracking Metric
                            <select id="custom-exercise-tracking">
                                <option value="reps">Reps</option>
                                <option value="duration">Time (seconds)</option>
                            </select>
                        </label>

                        <label>
                            <span id="custom-exercise-target-label">Rep Range</span>
                            <input
                                id="custom-exercise-reps"
                                type="text"
                                value="8-12"
                            >
                        </label>

                        <label>
                            Default Sets
                            <input
                                id="custom-exercise-sets"
                                type="number"
                                min="1"
                                max="10"
                                value="3"
                            >
                        </label>

                    </div>

                    <div class="builder-footer">

                        <button
                            id="save-custom-exercise-btn"
                            class="primary-btn"
                            type="button"
                        >
                            Add Exercise
                        </button>

                        <button
                            id="cancel-custom-exercise-btn"
                            class="secondary-btn"
                            type="button"
                        >
                            Cancel
                        </button>

                    </div>

                    <p
                        id="custom-exercise-message"
                        class="workout-message"
                        aria-live="polite"
                    ></p>

                </section>


                <div id="workout-days"></div>


                <div class="builder-footer">

                    <button
                        id="add-day-btn"
                        class="secondary-btn"
                        type="button"
                    >
                        + Add Training Day
                    </button>


                    <button
                        id="save-plan-btn"
                        class="primary-btn"
                        type="button"
                    >
                        Save Workout Plan
                    </button>

                </div>

            </section>


            <div
                id="workout-builder-message"
                class="workout-message"
                aria-live="polite"
            ></div>

        </section>

    `;

}



export function getExerciseOptions(selectedId = null) {

    const allExercises =
        getAllExercises()
            .filter(exercise => !exercise.archivedAt || exercise.id === selectedId)
            .sort(
                (a, b) =>
                    a.muscleGroup.localeCompare(
                        b.muscleGroup
                    ) ||
                    a.name.localeCompare(
                        b.name
                    )
            );


    const groups =
        new Map();


    allExercises.forEach(exercise => {

        if (
            !groups.has(
                exercise.muscleGroup
            )
        ) {

            groups.set(
                exercise.muscleGroup,
                []
            );

        }


        groups.get(
            exercise.muscleGroup
        )
        .push(
            exercise
        );

    });


    return `
        <option value="">
            Choose Exercise
        </option>

        ${[
            ...groups.entries()
        ]
        .map(
            ([group, groupExercises]) => `
                <optgroup label="${escapeHtml(group)}">

                    ${groupExercises.map(exercise => `
                        <option value="${escapeHtml(exercise.id)}">
                            ${escapeHtml(exercise.name)}
                            ${exercise.isCustom ? " — Custom" : ""}
                        </option>
                    `).join("")}

                </optgroup>
            `
        )
        .join("")}

        <option
            value="__add_custom__"
        >
            + Add Custom Exercise
        </option>
    `;

}



function getPlanEquipment(plan, exerciseMap) {
    const equipment = new Set();
    (plan.days || []).forEach(day => (day.exercises || []).forEach(item => {
        const value = exerciseMap.get(item.id)?.equipment;
        if (value) equipment.add(value);
    }));
    if (!equipment.size) return "Standard gym";
    if (equipment.size > 3) return "Mixed equipment";
    return [...equipment].join(" · ");
}


function escapeHtml(value) {

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


// The live library uses lightweight template targets; build the legacy cards only on explicit access.
export function hydrateLegacyCatalogue(root) {
    const grid = root?.querySelector(".catalogue-grid");
    if (!grid || grid.dataset.hydrated === "true") return;
    const exerciseMap = new Map(getAllExercises().map(exercise => [exercise.id, exercise]));
    const plans = new Map(cataloguePlans.map(plan => [String(plan.id), plan]));
    for (const button of grid.querySelectorAll(".catalogue-plan-card")) {
        const plan = plans.get(button.dataset.planId);
        if (!plan) continue;
        const equipment = getPlanEquipment(plan, exerciseMap);
        const art = getPlanArtwork(plan);
        Object.assign(button.dataset, {name:plan.name.toLowerCase(),days:String(plan.daysPerWeek),duration:String(plan.estimatedMinutes),level:String(plan.level).toLowerCase(),type:String(plan.trainingType||"Hypertrophy").toLowerCase()+" "+String(plan.catalogueCategory||""),equipment:equipment.toLowerCase()});
        button.innerHTML = `${programTierBadge(plan)}<img class="discovery-cover" src="${escapeHtml(art.src)}" alt="" loading="lazy" decoding="async"><div class="template-card-top"><span class="plan-type-label">${escapeHtml(plan.sourceLabel||"LEVEL UP TEMPLATE")}</span><span class="template-frequency">${plan.daysPerWeek} days/week</span></div><h4>${escapeHtml(plan.name)}</h4><p>${escapeHtml(plan.description)}</p><div class="template-details"><span>${escapeHtml(plan.estimatedMinutes)} min</span><span>${escapeHtml(plan.trainingType||"Hypertrophy")}</span><span>${escapeHtml(plan.level)}</span></div><div class="catalogue-equipment">${escapeHtml(equipment)}</div><div class="template-action">View &amp; Customize →</div>`;
        button.hidden = false;
    }
    grid.dataset.hydrated = "true";
}
