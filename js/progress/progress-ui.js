const progressIcons = {"chart":"<path d=\"M4 19V5M4 19h16M7 15l4-4 3 2 5-6\"/>","weight":"<path d=\"M12 4v15M7 5h10M4.5 8 2.5 13h4L4.5 8Zm15 0-2 5h4l-2-5ZM7.5 20h9\"/>","lifting":"<path d=\"M3 3.4h18M3 1.9v3M5 1.3v4.2M19 1.3v4.2M21 1.9v3M10 10.2 7 4.2M14 10.2l3-6M10 10.2h4l.8 5.1M10 10.2l-.8 5.1M9.2 15.3 7 21M14.8 15.3 17 21M9.2 15.3h5.6\"/><circle cx=\"12\" cy=\"7.2\" r=\"1.7\"/>","photo":"<path d=\"M4.5 7.5h3l1.4-2h6.2l1.4 2h3A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5V9a1.5 1.5 0 0 1 1.5-1.5Z\"/><circle cx=\"12\" cy=\"13.5\" r=\"3.5\"/>"};
function progressIcon(name) { return `<svg class="app-inline-icon" viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round">${progressIcons[name]}</svg>`; }
import { renderCalorieStats } from "../nutrition/calorie-stats.js?v=progress-insight-rate-1";
import { renderPhotoJournal } from "./photo-journal.js?v=progress-photo-share-1";

const progressCategories = [["lifting","Lifting"],["weight","Weight"],["nutrition","Nutrition"],["photo","Photos"],["cardio","Cardio"],["steps","Steps"]];
function renderProgressCategory(selected) {
    return `<label class="progress-category-selector"><span class="progress-sr-only">Progress category</span><select aria-label="Progress category" data-progress-category>${progressCategories.map(([key,label])=>`<option value="${key}" ${key===selected?"selected":""}>${label}</option>`).join("")}</select></label>`;
}

// Direct Dashboard Steps destination: a genuine Progress → Steps surface.
// Do not mount Weight, Lifting, or the general Progress overview on this route.
export function renderStepsProgressDestination() {
    return `
      <section class="section-card progress-page progress-steps-destination" data-progress-destination="steps">
        <h2>${progressIcon("chart")} Progress</h2>
        <div class="progress-tabs" data-initial-tab="steps" data-current-tab="steps" role="tablist" aria-label="Progress sections">
          ${renderProgressCategory("steps")}
          <button type="button" class="progress-tab" data-progress-destination-tab="weight" role="tab" aria-selected="false">${progressIcon("weight")} Weight</button>
          <button type="button" class="progress-tab" data-progress-destination-tab="lifting" role="tab" aria-selected="false">${progressIcon("lifting")} Lifting</button>
          <button type="button" class="progress-tab" data-progress-destination-tab="nutrition" role="tab" aria-selected="false">Nutrition</button>
          <button type="button" class="progress-tab" data-progress-destination-tab="cardio" role="tab" aria-selected="false">Cardio</button>
          <button type="button" class="progress-tab active" id="steps-progress-tab" data-progress-destination-tab="steps" role="tab" aria-selected="true">Steps</button>
          <button type="button" class="progress-tab" data-progress-destination-tab="photo" role="tab" aria-selected="false">${progressIcon("photo")} Photos</button>
        </div>
        <div id="steps-progress" role="tabpanel" aria-labelledby="steps-progress-tab">
           <section class="cardio-progress-shell">
             <div data-levelup-steps-detail></div>
           </section>
        </div>
      </section>
    `;
}

// Direct iOS Quick Log Photos destination: render the actual photo journal as
// the selected Progress tab, without mounting the generic lifting overview.
// Other tabs still navigate to the regular Progress experience.
export function renderPhotosProgressDestination() {
    const tabs = [
        ["weight", `${progressIcon("weight")} Weight`],
        ["lifting", `${progressIcon("lifting")} Lifting`],
        ["nutrition", "Nutrition"],
        ["cardio", "Cardio"],
        ["steps", "Steps"],
        ["photo", `${progressIcon("photo")} Photos`]
    ];
    return `
      <section class="section-card progress-page progress-photo-destination" data-progress-destination="photo">
        <h2>${progressIcon("chart")} Progress</h2>
        <div class="progress-tabs" data-initial-tab="photo" data-current-tab="photo" role="tablist" aria-label="Progress sections">
          ${renderProgressCategory("photo")}
          ${tabs.map(([name, label]) => `<button type="button"
              class="progress-tab ${name === "photo" ? "active" : ""}"
              ${name === "photo" ? 'id="photo-log-tab"' : ""}
              data-progress-destination-tab="${name}"
              role="tab" aria-selected="${name === "photo"}">${label}</button>`).join("")}
        </div>
        <div id="photo-log-progress" role="tabpanel" aria-labelledby="photo-log-tab">
          ${renderPhotoJournal()}
        </div>
      </section>
    `;
}

export function renderProgress({ initialTab = "lifting" } = {}) {
    const activeTab = name => initialTab === name ? "active" : "";
    const hideTab = name => initialTab === name ? "" : "hidden";
    return `

        <section class="section-card progress-page">

            <h2>${progressIcon("chart")} Progress</h2>

            <div class="progress-tabs" data-initial-tab="${initialTab}" data-current-tab="${initialTab}" role="tablist" aria-label="Progress sections">
          ${renderProgressCategory(initialTab)}

                <button
                    class="progress-tab ${activeTab("weight")}"
                    id="weight-tab"
                    type="button"
                >
                    ${progressIcon("weight")} Weight
                </button>

                <button
                    class="progress-tab ${activeTab("lifting")}"
                    id="lifting-tab"
                    type="button"
                >
                    ${progressIcon("lifting")} Lifting
                </button>

                <button
                    class="progress-tab ${activeTab("nutrition")}"
                    id="nutrition-progress-tab"
                    type="button"
                >
                    Nutrition
                </button>

                <button
                    class="progress-tab ${activeTab("cardio")}"
                    id="cardio-progress-tab"
                    type="button"
                >
                    Cardio
                </button>

                <button
                    class="progress-tab ${activeTab("steps")}"
                    id="steps-progress-tab"
                    type="button"
                >
                    Steps
                </button>

                <button
                    class="progress-tab ${activeTab("photo")}"
                    id="photo-log-tab"
                    type="button"
                >
                    ${progressIcon("photo")} Photos
                </button>

            </div>


            <div id="weight-progress" ${hideTab("weight")}>

                <div class="weight-section-header">

                    <h3>Weight Progress</h3>

                </div>


                <div class="weight-entry-card">

                    <label for="weight-date">
                        Date
                    </label>

                    <input
                        id="weight-date"
                        type="date"
                    >


                    <label for="daily-weight">
                        Weight (lb)
                    </label>

                    <input
                        id="daily-weight"
                        type="number"
                        step="0.1"
                        placeholder="Enter weight"
                    >


                    <button
                        id="save-weight-btn"
                        class="primary-btn"
                        type="button"
                    >
                        Save Weight
                    </button>

                </div>


                <div class="weight-summary">

                    <div class="metric-card">

                        <div>

                            <h3>Latest Weight</h3>

                            <p id="latest-weight">
                                --
                            </p>

                        </div>

                    </div>

                </div>


                <div class="weight-entry-card">

                    <label for="reference-weight">
                        Reference Weight (lb)
                    </label>

                    <input
                        id="reference-weight"
                        type="number"
                        step="0.1"
                        placeholder="Optional reference"
                    >

                    <button
                        id="save-reference-weight-btn"
                        class="secondary-btn"
                        type="button"
                    >
                        Save Reference
                    </button>

                </div>


                <div class="weight-chart-card">

                    <div class="chart-header">

                        <div>

                            <span class="weight-chart-kicker">
                                7-DAY ROLLING AVERAGE
                            </span>

                            <h3>Weight Trend</h3>

                            <p>
                                Daily measurements · smoothed trend
                            </p>

                        </div>

                    </div>

                    <div class="weight-chart-period-summary" aria-live="polite">

                        <div class="weight-chart-period-stat">
                            <small>Average</small>
                            <strong data-weight-chart-average>—</strong>
                        </div>

                        <div class="weight-chart-period-stat">
                            <small>Change</small>
                            <strong data-weight-chart-change>—</strong>
                        </div>

                        <div class="weight-chart-period-dates" data-weight-chart-period>—</div>

                    </div>


                    <canvas
                        id="weight-chart" hidden
                        width="800"
                        height="400"
                        aria-label="Weight progress chart"
                    ></canvas>

                </div>


                <div class="weight-history">

                    <h3>Weight History</h3>

                    <p class="weight-history-help">
                        The 7-Day Moving Average uses the current entry
                        and measurements from the six days immediately
                        before it.
                    </p>


                    <div class="weight-table">

                        <div class="weight-table-header">

                            <span>Date</span>

                            <span>Weight</span>

                            <span>Moving Average</span>

                            <span>Weekly Trend</span>

                            <span>Actions</span>

                        </div>


                        <div id="weight-history-list">

                            <p class="empty-state">
                                No weight entries yet.
                            </p>

                        </div>

                    </div>

                </div>


            </div>


            <div
                id="lifting-progress"
                ${hideTab("lifting")}
            >

                <div class="training-progress-header">

                    <div>

                        <h3>Training Progress</h3>

                        <p>
                            Review strength, training volume and completed sessions.
                        </p>

                    </div>

                    <div class="training-header-actions">

                        <input id="progress-range" type="hidden" value="70">

                    </div>

                </div>


                <div class="training-summary-grid">

                    <div class="training-summary-card">
                        <span>Workouts</span>
                        <strong id="progress-workout-count">0</strong>
                    </div>

                    <div class="training-summary-card">
                        <span>Working Sets</span>
                        <strong id="progress-set-count">0</strong>
                    </div>

                    <div class="training-summary-card">
                        <span>Exercises Tracked</span>
                        <strong id="progress-exercise-count">0</strong>
                    </div>

                    <div class="training-summary-card">
                        <span>Latest Session</span>
                        <strong id="progress-latest-session">Not started</strong>
                    </div>

                </div>


                <div class="training-progress-tabs">

                    <button
                        class="training-progress-tab active"
                        data-view="overview"
                        type="button"
                    >
                        Overview
                    </button>

                    <button
                        class="training-progress-tab"
                        data-view="exercises"
                        type="button"
                    >
                        Exercises
                    </button>

                    <button
                        class="training-progress-tab"
                        data-view="training"
                        type="button"
                    >
                        Training
                    </button>

                </div>


                <section
                    class="training-progress-view"
                    data-view="overview"
                >

                    <div class="analytics-card">

                        <span class="training-chart-kicker">Training frequency</span>
                        <h4>Weekly Workouts</h4>

                        <canvas
                            id="weekly-workouts-chart"
                            class="training-chart"
                            aria-label="Weekly completed workouts"
                        ></canvas>

                    </div>

                    <div class="analytics-card">

                        <h4>Recent Estimated Strength Improvements</h4>

                        <p class="analytics-note">
                            Compares estimated one-rep max (1RM) from the
                            best logged set in each of the two latest workouts.
                            This is an estimate, not a tested maximum.
                        </p>

                        <div id="recent-improvements"></div>

                    </div>

                </section>


                <section
                    class="training-progress-view"
                    data-view="exercises"
                    hidden
                >

                    <div class="exercise-progress-controls">

                        <label>
                            <span class="progress-sr-only">Exercise</span>

                            <select id="exercise-progress-select" aria-label="Exercise"></select>
                        </label>

                    </div>

                    <div class="analytics-card">

                        <div class="exercise-chart-heading">
                            <h4 id="exercise-progress-title" class="progress-sr-only">
                                Exercise Progress
                            </h4>
                            <label hidden>
                                Machine
                                <select id="exercise-equipment-filter"></select>
                            </label>
                        </div>

                        <div class="exercise-metric-controls" aria-label="Exercise progress metric">
                            <select data-exercise-metric-select aria-label="Exercise progress metric">
                                <option value="volume">Session Volume</option><option value="strength">Estimated 1RM</option><option value="weight">Weight &amp; reps</option>
                            </select>
                            <button type="button" data-exercise-metric="volume" aria-pressed="true">Session Volume</button>
                            <button type="button" data-exercise-metric="strength" aria-pressed="false">Estimated 1RM</button>
                            <button type="button" data-exercise-metric="weight" aria-pressed="false">Weight &amp; reps</button>
                        </div>

                        <div class="exercise-machine-view-controls" id="exercise-machine-view-controls" aria-label="Machine graph view" hidden>
                            <button type="button" data-machine-view="combined" aria-pressed="true">Combined</button>
                            <button type="button" data-machine-view="compare" aria-pressed="false">Compare %</button>
                            <button type="button" data-machine-view="separate" aria-pressed="false">By machine</button>
                        </div>

                        <div class="exercise-volume-comparison" id="exercise-volume-comparison" aria-live="polite"></div>

                        <p class="analytics-note exercise-chart-note" id="exercise-progress-note">
                            Working-set load: weight × reps.
                        </p>

                        <canvas
                            id="exercise-strength-chart"
                            class="training-chart"
                            aria-label="Estimated exercise strength"
                        ></canvas>

                        <div id="exercise-equipment-legend" class="equipment-chart-legend"></div>

                    </div>

                    <div class="analytics-card">

                        <div class="exercise-history-header">
                            <span>Date</span>
                            <span>Volume</span>
                            <span>Change</span>
                            <span>Equipment</span>
                            <span>Sets</span>
                        </div>

                        <div id="exercise-history-body"></div>

                    </div>

                </section>


                <section
                    class="training-progress-view"
                    data-view="training"
                    hidden
                >

                    <div class="analytics-card">

                        <span class="training-chart-kicker">Training volume</span>
                        <h4>Weekly Working Sets</h4>

                        <canvas
                            id="weekly-sets-chart"
                            class="training-chart"
                            aria-label="Weekly working sets"
                        ></canvas>

                    </div>

                    <div class="analytics-card">

                        <h4>Sets by Muscle Group</h4>

                        <div id="muscle-distribution"></div>

                    </div>

                </section>


            </div>

            <div id="calorie-progress" ${hideTab("nutrition")}>
                ${renderCalorieStats()}
            </div>

            <div id="cardio-progress" ${hideTab("cardio")}>
                <section class="cardio-progress-shell">
                    <header class="cardio-progress-header">
                        <div>
                            <span class="eyebrow">CARDIO</span>
                            <h3>Cardio Progress</h3>
                            <p>See how your endurance work, speed and effort change over time.</p>
                        </div>
                        <div class="cardio-range-tabs" aria-label="Cardio date range">
                            <button type="button" data-cardio-range="7" aria-pressed="false">7D</button>
                            <button type="button" data-cardio-range="28" class="active" aria-pressed="true">4W</button>
                            <button type="button" data-cardio-range="84" aria-pressed="false">12W</button>
                            <button type="button" data-cardio-range="0" aria-pressed="false">All</button>
                        </div>
                    </header>

                    <div class="cardio-summary-grid">
                        <article class="cardio-summary-card"><span>Duration</span><strong data-cardio-duration>0 min</strong><small>Total cardio time</small></article>
                        <article class="cardio-summary-card"><span>Sessions</span><strong data-cardio-sessions>0</strong><small>Completed entries</small></article>
                        <article class="cardio-summary-card"><span>Distance</span><strong data-cardio-distance>0 mi</strong><small>Recorded distance</small></article>
                        <article class="cardio-summary-card"><span>Avg speed</span><strong data-cardio-speed>—</strong><small>Distance ÷ time</small></article>
                        <article class="cardio-summary-card"><span>Cardio load</span><strong data-cardio-load>—</strong><small data-cardio-load-note>Minutes × RPE</small></article>
                    </div>

                    <p class="cardio-empty-note" data-cardio-empty>Complete a cardio workout to populate these analytics. Your existing lifting history is unchanged.</p>

                    <div class="cardio-chart-grid">
                        <article class="cardio-analytics-card">
                            <span class="training-chart-kicker">Training frequency</span>
                            <h4>Weekly Cardio Minutes</h4>
                            <p>Duration completed each week.</p>
                            <div class="cardio-weekly-chart" data-cardio-weekly></div>
                        </article>
                        <article class="cardio-analytics-card">
                            <span class="training-chart-kicker">Performance trend</span>
                            <h4>Average Speed</h4>
                            <p>Sessions with both time and distance.</p>
                            <div class="cardio-trend-chart" data-cardio-trend></div>
                        </article>
                    </div>

                    <article class="cardio-analytics-card">
                        <span class="training-chart-kicker">Activity mix</span>
                        <h4>Minutes by Activity</h4>
                        <p>See where your cardio time is going.</p>
                        <div class="cardio-activity-list" data-cardio-activities></div>
                    </article>

                    <article class="cardio-analytics-card">
                        <span class="training-chart-kicker">Workout history</span>
                        <h4>Recent Cardio</h4>
                        <div class="cardio-recent-list" data-cardio-recent></div>
                    </article>
                </section>
            </div>

            <div id="steps-progress" ${hideTab("steps")}>
                <section class="cardio-progress-shell">
                    <div data-levelup-steps-detail></div>
                </section>
            </div>

            <div id="photo-log-progress" ${hideTab("photo")}>
                ${renderPhotoJournal()}
            </div>

        </section>

    `;

}

