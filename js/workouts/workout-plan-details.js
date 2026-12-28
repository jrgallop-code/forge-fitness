import { openProgramDetails, programCoverMarkup, inferredProgramDetails } from "./program-details-editor.js";
import { mountProgramReviews, ratedArtwork, ratingSlot, hydrateRatings } from "./program-reviews.js";
import { enhancePlanDetails } from "./workout-plan-target-map.js?v=vertical-graph-layout-20261212-2";
import { programLocked, programTierBadge, allowProgramAction, programAccessMessage, programTier } from "./program-access.js";
import { applyGlassLock } from "../core/membership-simulator.js";
import { renderRoutineSourcePreview } from "./routine-video-links.js";
import { normalizeInstagramLink } from "./instagram-video-model.js";
import { isStaticHold, holdTarget } from "./static-holds.js";
import { getPresetPlan, presetPlans } from "./workout-plans.js";
import { getPlanArtwork } from "./workout-art-manifest.js?v=illustrated-covers-1";
import { getWeeklyPlanVolume } from "./plan-muscle-volume.js";
import { getExerciseById } from "./exercise-library.js";
import { exerciseThumbnail } from "./exercise-thumbnails.js";
import { openWorkoutLogger } from "./workout-session.js?v=native-navigation-stability-1";
import { createGeneratedExerciseGuide } from "./exercise-guide-generator.js?v=full-library-guides-1";
import { editSavedWorkoutPlan } from "./workouts.js?v=saved-plan-edit-2";
import { shareWorkoutPlan } from "./workout-sharing.js?v=ios-share-workout-1";

const PLAN_STORAGE_KEY = "forge_workout_plans";
let bypassNextPlanClick = false;
const MUSCLE_IMAGE_PATHS = {
    "Chest": "assets/exercise-guides/chest.webp?v=1",
    "Triceps": "assets/exercise-guides/triceps.webp?v=1",
    "Front Delts": "assets/exercise-guides/front-delts.webp?v=1",
    "Quads": "assets/exercise-guides/quads.webp?v=1",
    "Glutes": "assets/exercise-guides/glutes.webp?v=1",
    "Adductors": "assets/exercise-guides/adductors.webp?v=1",
    "Spinal Erectors": "assets/exercise-guides/spinal-erectors.webp?v=1",
    "Lats": "assets/exercise-guides/lats.webp?v=1",
    "Upper Back": "assets/exercise-guides/upper-back.webp?v=1",
    "Rear Delts": "assets/exercise-guides/rear-delts.webp?v=1",
    "Biceps": "assets/exercise-guides/biceps.webp?v=1",
    "Forearms": "assets/exercise-guides/forearms.webp?v=1",
    "Hamstrings": "assets/exercise-guides/hamstrings.webp?v=1",
    "Rectus Abdominis": "assets/exercise-guides/rectus-abdominis.webp?v=1",
    "Obliques": "assets/exercise-guides/obliques.webp?v=1",
    "Deep Core": "assets/exercise-guides/deep-core.webp?v=1",
    "Side Delts": "assets/exercise-guides/side-delts.webp?v=1",
    "Calves": "assets/exercise-guides/calves.webp?v=1"
};

const EXERCISE_GUIDES = {
    "barbell-bench-press": {
        primary: ["Chest"],
        secondary: ["Triceps", "Front Delts"],
        setup: [
            "Set your eyes slightly behind the bar and place both feet firmly.",
            "Use a comfortable grip that lets the forearms approach vertical near the bottom.",
            "Keep the upper back supported and unrack the bar with control."
        ],
        execution: [
            "Lower the bar toward the mid-to-lower chest using a repeatable path.",
            "Keep the wrists stacked over the forearms and press smoothly.",
            "Finish each repetition under control without bouncing the bar."
        ],
        cues: ["Stable feet", "Controlled touch", "Repeatable bar path"],
        mistakes: ["Losing foot pressure", "Letting the wrists fold back excessively", "Changing the touch point between repetitions"]
    },
    "back-squat": {
        primary: ["Quads", "Glutes"],
        secondary: ["Adductors", "Spinal Erectors"],
        setup: [
            "Place the bar securely on the upper back and choose a comfortable stance.",
            "Keep the feet planted and take a breath before beginning the repetition.",
            "Use safety arms or suitable supervision when appropriate."
        ],
        execution: [
            "Bend the knees and hips together while keeping pressure through the whole foot.",
            "Descend only as far as you can control with a consistent position.",
            "Stand by driving the floor away and keeping the hips and shoulders moving together."
        ],
        cues: ["Whole foot planted", "Knees track with feet", "Hips and shoulders rise together"],
        mistakes: ["Rushing the descent", "Allowing the heels to lift", "Turning the final repetitions into a different movement"]
    },
    "conventional-deadlift": {
        primary: ["Glutes", "Hamstrings"],
        secondary: ["Spinal Erectors", "Upper Back", "Forearms"],
        setup: [
            "Position the bar over the middle of the foot and use a stable stance.",
            "Take a secure grip, bring the body close to the bar and brace before lifting.",
            "Use an appropriate starting height if the floor position cannot be reached comfortably."
        ],
        execution: [
            "Push through the floor while keeping the bar close to the body.",
            "Extend the knees and hips smoothly without jerking the bar.",
            "Finish standing tall, then return the bar with control."
        ],
        cues: ["Brace before lifting", "Keep the bar close", "Push the floor away"],
        mistakes: ["Rushing the setup", "Letting the bar drift forward", "Leaning backward at the top"]
    },
    "barbell-row": {
        primary: ["Lats", "Upper Back"],
        secondary: ["Rear Delts", "Biceps", "Spinal Erectors"],
        setup: [
            "Use a stable stance and hinge to a torso angle you can maintain.",
            "Brace before lifting and let the arms begin long.",
            "Choose a load that does not require excessive body movement."
        ],
        execution: [
            "Pull the bar toward the lower ribs using a repeatable path.",
            "Keep the torso controlled while the elbows travel back.",
            "Lower the bar until the arms are long again without losing the setup."
        ],
        cues: ["Stable torso", "Elbows travel back", "Controlled lowering"],
        mistakes: ["Standing taller on every repetition", "Shrugging toward the ears", "Using momentum to shorten the range"]
    },
    "pull-up": {
        primary: ["Lats"],
        secondary: ["Upper Back", "Biceps", "Forearms"],
        setup: [
            "Take a secure, comfortable grip and begin from a controlled hang.",
            "Keep the body organized rather than swinging before the first repetition.",
            "Use assistance when needed to keep the repetitions consistent."
        ],
        execution: [
            "Pull the elbows down while bringing the upper chest toward the bar.",
            "Use a comfortable range without forcing the neck forward.",
            "Lower under control before beginning the next repetition."
        ],
        cues: ["No swinging start", "Elbows down", "Controlled return"],
        mistakes: ["Kicking for momentum", "Shrugging throughout the pull", "Dropping quickly from the top"]
    },
    "plank": {
        primary: ["Deep Core"],
        secondary: ["Rectus Abdominis", "Obliques"],
        setup: ["Place the forearms beneath the shoulders and extend both legs.", "Keep the head, ribcage and pelvis in a comfortable neutral line.", "Brace gently before lifting the knees from the floor."],
        execution: ["Press the forearms and toes into the floor.", "Hold a steady body position while breathing normally.", "End the set when you can no longer maintain the same position."],
        cues: ["Long straight line", "Breathe while braced", "Push the floor away"],
        mistakes: ["Letting the hips sag", "Holding the breath", "Continuing after position changes substantially"]
    },
    "side-plank": {
        primary: ["Obliques"],
        secondary: ["Deep Core"],
        setup: ["Place the elbow beneath the shoulder and stack or stagger the feet.", "Align the head, ribs, hips and legs.", "Use a bent-knee variation if needed for control."],
        execution: ["Lift the hips away from the floor.", "Hold the torso steady without rotating forward or backward.", "Lower with control when the target time is complete."],
        cues: ["Elbow under shoulder", "Hips tall", "Stay square"],
        mistakes: ["Shrugging into the shoulder", "Letting the hips drift down", "Rotating the chest toward the floor"]
    },
    "dead-bug": {
        primary: ["Deep Core"],
        secondary: ["Rectus Abdominis"],
        setup: ["Lie on your back with the hips and knees comfortably bent.", "Reach the arms upward and gently brace the trunk.", "Keep the lower back position steady without forcing it flat."],
        execution: ["Slowly extend the opposite arm and leg.", "Move only as far as the trunk can remain controlled.", "Return to the start and alternate sides."],
        cues: ["Move slowly", "Keep ribs controlled", "Shorten the range if needed"],
        mistakes: ["Arching as the limbs lower", "Rushing between sides", "Using a range that cannot be controlled"]
    },
    "bird-dog": {
        primary: ["Deep Core"],
        secondary: ["Obliques", "Spinal Erectors"],
        setup: ["Begin on hands and knees with hands below shoulders and knees below hips.", "Find a comfortable neutral spine.", "Brace lightly before moving."],
        execution: ["Reach the opposite arm and leg away from the body.", "Keep the pelvis and ribcage facing the floor.", "Return with control and alternate sides."],
        cues: ["Reach long", "Hips stay level", "Slow return"],
        mistakes: ["Rotating the pelvis", "Overarching the back", "Lifting the limbs higher than control allows"]
    },
    "cable-crunch": {
        primary: ["Rectus Abdominis"],
        secondary: ["Obliques"],
        setup: ["Kneel at a cable with the rope held near the sides of the head.", "Choose a stable knee and hip position.", "Begin with enough space for the cable to stay tensioned."],
        execution: ["Bring the ribs toward the pelvis by flexing the trunk.", "Keep the hips relatively steady rather than sitting back.", "Return slowly until the abdominal muscles are lengthened comfortably."],
        cues: ["Ribs toward pelvis", "Hips stay quiet", "Control the return"],
        mistakes: ["Pulling mainly with the arms", "Turning the movement into a hip hinge", "Using momentum to move the stack"]
    },
    "pallof-press": {
        primary: ["Obliques", "Deep Core"],
        secondary: [],
        setup: ["Stand or kneel sideways to a cable with a stable base.", "Hold the handle close to the chest with both hands.", "Move far enough from the stack to create manageable tension."],
        execution: ["Press the handle straight away from the chest.", "Resist being rotated toward the cable.", "Pause briefly, then return the handle under control."],
        cues: ["Stay square", "Press straight out", "Do not rotate"],
        mistakes: ["Choosing tension that pulls the body around", "Leaning away from the cable", "Rushing the return"]
    },
    "hanging-knee-raise": {
        primary: ["Rectus Abdominis"],
        secondary: ["Obliques"],
        setup: ["Take a secure grip and begin from a controlled hang.", "Let the legs settle before starting.", "Use a supported captain's-chair variation if grip is limiting."],
        execution: ["Raise the knees while gently curling the pelvis upward.", "Pause without swinging.", "Lower slowly until the body is steady again."],
        cues: ["Start without swinging", "Curl the pelvis", "Slow lower"],
        mistakes: ["Using momentum", "Only flexing at the hips", "Dropping the legs quickly"]
    },
    "ab-wheel-rollout": {
        primary: ["Rectus Abdominis"],
        secondary: ["Deep Core", "Obliques"],
        setup: ["Kneel with the wheel below the shoulders and hands secure.", "Brace the trunk and begin with a modest range.", "Use a clear, non-slip path for the wheel."],
        execution: ["Roll forward while the hips and shoulders travel together.", "Stop before the lower back position changes.", "Pull the wheel back by maintaining trunk tension."],
        cues: ["Ribs controlled", "Hips and shoulders together", "Own the range"],
        mistakes: ["Allowing the lower back to sag", "Sending the hips back without moving the shoulders", "Rolling farther than can be controlled"]
    }
};

function getSavedPlans() {
    try {
        const parsed = JSON.parse(localStorage.getItem(PLAN_STORAGE_KEY) || "[]");
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}

function getPlanFromCard(card) {
    if (card.dataset.planId) {
        const plan = getPresetPlan(card.dataset.planId);
        return plan ? { plan, type: "template", card } : null;
    }

    if (card.dataset.customPlanId) {
        const plan = getSavedPlans().find(item => item?.id === card.dataset.customPlanId);
        return plan ? { plan, type: "custom", card } : null;
    }

    return null;
}

function getPlanStats(plan) {
    const days = Array.isArray(plan?.days) ? plan.days : [];
    const exercises = days.flatMap(day => Array.isArray(day?.exercises) ? day.exercises : []);
    const workingSets = exercises.reduce((total, exercise) => total + (plan.standaloneWorkout && exercise.cardioTarget ? 0 : (Number(exercise?.sets) || 0)), 0);

    return {
        days: days.length,
        exercises: exercises.length,
        workingSets
    };
}

function exerciseName(id, previewExercises) {
    return previewExercises?.get(String(id))?.name || getExerciseById(id)?.name || String(id || "Exercise")
        .split("-")
        .map(word => word ? word[0].toUpperCase() + word.slice(1) : word)
        .join(" ");
}


function muscleCropClass(muscle) {
    if (["Rectus Abdominis", "Obliques", "Deep Core", "Calves"].includes(muscle)) return "crop-core";
    if (["Quads", "Adductors", "Hamstrings"].includes(muscle)) return "crop-lower";
    if (["Glutes", "Spinal Erectors"].includes(muscle)) return "crop-mid";
    return "crop-upper";
}

function getExerciseGuide(exerciseId) {
    return EXERCISE_GUIDES[exerciseId] || createGeneratedExerciseGuide(getExerciseById(exerciseId));
}

function renderMuscleCards(guide) {
    return [
        ...guide.primary.map(muscle => ({ muscle, role: "primary" })),
        ...guide.secondary.map(muscle => ({ muscle, role: "secondary" }))
    ].map(item => `
        <article class="exercise-muscle-card">
            <div class="exercise-muscle-image-frame ${muscleCropClass(item.muscle)}">\n                <img class="exercise-muscle-figure" src="${escapeHtml(MUSCLE_IMAGE_PATHS[item.muscle])}" alt="${escapeHtml(item.muscle)} highlighted" loading="lazy">\n            </div>
            <strong>${escapeHtml(item.muscle)}</strong>
            <span class="${item.role}">${item.role}</span>
        </article>
    `).join("");
}

function showExerciseGuide(planScreen, exerciseId, options = {}) {
    const guide = getExerciseGuide(exerciseId);
    const page = planScreen.closest(".workout-page");
    if (!guide || !page) return;

    const previousScrollY = window.scrollY;
    page.querySelector(".exercise-guide-screen")?.remove();

    const screen = document.createElement("section");
    screen.className = "exercise-guide-screen";
    screen.innerHTML = `
        <button class="plan-detail-back exercise-guide-back" type="button">${escapeHtml(options.backLabel || "← Workout Plan")}</button>
        <header class="exercise-guide-header">
            <span class="eyebrow">EXERCISE GUIDE</span>
            <h2>${escapeHtml(exerciseName(exerciseId))}</h2>
            <p>Use these instructions as general technique guidance. Choose a comfortable range of motion and stop if an exercise causes pain.</p>
        </header>
        <section class="exercise-guide-section">
            <h3>Muscles Used</h3>
            <div class="exercise-muscle-grid">${renderMuscleCards(guide)}</div>
        </section>
        <section class="exercise-guide-section">
            <h3>Setup</h3>
            <ol>${guide.setup.map(step => `<li>${escapeHtml(step)}</li>`).join("")}</ol>
        </section>
        <section class="exercise-guide-section">
            <h3>How to Perform It</h3>
            <ol>${guide.execution.map(step => `<li>${escapeHtml(step)}</li>`).join("")}</ol>
        </section>
        <section class="exercise-guide-section exercise-cue-section">
            <h3>Key Cues</h3>
            <div class="exercise-cue-list">${guide.cues.map(cue => `<span>${escapeHtml(cue)}</span>`).join("")}</div>
        </section>
        <section class="exercise-guide-section">
            <h3>Common Mistakes</h3>
            <ul>${guide.mistakes.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
        </section>
    `;

    planScreen.hidden = true;

    if (options.preserveViewport) {
        planScreen.insertAdjacentElement("beforebegin", screen);
    }
    else {
        page.appendChild(screen);
    hydrateRatings(screen);
    }

    screen.querySelector(".exercise-guide-back")?.addEventListener("click", () => {
        screen.remove();
        planScreen.hidden = false;

        requestAnimationFrame(() => {
            window.scrollTo({
                top: options.restoreScroll ? previousScrollY : 0,
                behavior: "instant"
            });
        });
    });

    if (options.focusGuideStart) {
        requestAnimationFrame(() => {
            screen.scrollIntoView({
                behavior: "instant",
                block: "start"
            });
        });
    }
    else if (options.preserveViewport) {
        requestAnimationFrame(() => {
            window.scrollTo({
                top: previousScrollY,
                behavior: "auto"
            });
        });
    }
    else {
        window.scrollTo({ top: 0, behavior: "smooth" });
    }
}

document.addEventListener("levelup:open-exercise-guide", event => {
    const exerciseId = event.detail?.exerciseId;
    const sourceScreen = document.querySelector(event.detail?.sourceSelector || "#plan-builder");
    if (!exerciseId || !sourceScreen) return;
    showExerciseGuide(sourceScreen, exerciseId, {
        backLabel: event.detail?.backLabel || "← Plan Builder",
        restoreScroll: true,
        preserveViewport: true,
        focusGuideStart: Boolean(event.detail?.focusGuideStart)
    });
});


function overviewSupersets(exercises) {
    const groups = new Map();
    exercises.forEach((exercise, index) => {
        const group = exercise?.supersetGroup;
        if (!group) return;
        if (!groups.has(group)) groups.set(group, []);
        groups.get(group).push(index);
    });
    const labels = new Map();
    let groupNumber = 0;
    groups.forEach(indices => {
        if (indices.length < 2) return;
        const label = String.fromCharCode(65 + groupNumber++);
        indices.forEach((index, position) => labels.set(index, { label, position: position + 1 }));
    });
    return labels;
}

function renderDay(day, index, standalone = false, previewExercises) {
    const exercises = Array.isArray(day?.exercises) ? day.exercises : [];
    const supersets = overviewSupersets(exercises);

    return `
        <section class="plan-detail-day" data-plan-day-index="${index}" style="cursor:pointer">
            <div class="plan-detail-day-heading">
                <div>
                    <span>${standalone ? "SESSION" : "DAY " + (index + 1)}${day.trainingContext === "circuit" ? " · CIRCUIT" : ""}</span>
                    <h3>${escapeHtml(day?.name || `Day ${index + 1}`)}</h3>
                </div>
                <strong>${day.trainingContext === "circuit" ? `${day.rounds} rounds · ${day.circuitRestSeconds}s rest` : `${exercises.length} ${exercises.length === 1 ? "exercise" : "exercises"}`}</strong>
            </div>

            <div class="plan-detail-exercise-list">
                ${exercises.length ? exercises.map((exercise, exerciseIndex) => {
                    const superset = supersets.get(exerciseIndex);
                    const hasGuide = !previewExercises && Boolean(getExerciseGuide(exercise?.id));
                    const tag = hasGuide ? "button" : "div";
                    return `
                    <${tag} class="plan-detail-exercise-row ${superset ? "is-overview-superset" : ""} ${hasGuide ? "has-exercise-guide" : ""}" ${hasGuide ? `type="button" data-exercise-guide="${escapeHtml(exercise.id)}" aria-label="Open ${escapeHtml(exerciseName(exercise.id, previewExercises))} exercise guide"` : ""}>
                        <span class="plan-detail-exercise-thumb" aria-hidden="true">
                            ${exerciseThumbnail(previewExercises?.get(String(exercise?.id)) || getExerciseById(exercise?.id) || exercise)}
                        </span>
                        <span class="plan-detail-exercise-copy">
                            <span class="plan-detail-exercise-name">${escapeHtml(exerciseName(exercise?.id, previewExercises))}${hasGuide ? '<span class="exercise-guide-label">Form guide</span>' : ""}</span>
                            ${superset ? `<span class="plan-overview-superset-label">Superset ${superset.label} · ${superset.label}${superset.position}</span>` : ""}
                            <span class="plan-detail-exercise-target">
                                ${exercise.cardioTarget?.durationMinutes ? `Cardio · ${escapeHtml(exercise.cardioTarget.durationMinutes)} min` : day.trainingContext === "circuit" ? escapeHtml(isStaticHold(exercise) ? holdTarget(exercise.reps) : `${exercise.reps} reps per round`) : `${Number(exercise?.sets) || 0} sets${exercise?.reps ? ` × ${escapeHtml(isStaticHold(exercise) ? holdTarget(exercise.reps) : `${exercise.reps} reps`)}` : ""}`}
                            </span>
                            ${standalone && exercise.notes ? `<small class="plan-detail-exercise-target">${escapeHtml(exercise.notes)}</small>` : ""}
                        </span>
                    </${tag}>
                `;
                }).join("") : '<p class="plan-detail-empty">No exercises added.</p>'}
            </div>
        </section>
    `;
}

function initializeDayCarousel(screen, dayCount) {
    const scroller = screen.querySelector(".plan-detail-days");
    const dots = [...screen.querySelectorAll("[data-plan-day-dot]")];
    const counter = screen.querySelector("[data-plan-day-counter]");
    if (!scroller || dayCount <= 1) return;

    let frame = 0, lastIndex = -1;
    const updateIndicator = () => {
        frame = 0;
        if (!scroller.isConnected) return;
        const width = scroller.clientWidth || 1;
        const index = Math.max(0, Math.min(dayCount - 1, Math.round(scroller.scrollLeft / width)));
        if (index === lastIndex) return;
        lastIndex = index;
        dots.forEach((dot, dotIndex) => {
            dot.classList.toggle("active", dotIndex === index);
            dot.setAttribute("aria-current", dotIndex === index ? "true" : "false");
        });
        if (counter) counter.textContent = `Day ${index + 1} of ${dayCount}`;
    };

    scroller.addEventListener("scroll", () => { if (!frame) frame = requestAnimationFrame(updateIndicator); }, { passive: true });
    dots.forEach((dot, index) => {
        dot.addEventListener("click", () => {
            scroller.scrollTo({ left: scroller.clientWidth * index, behavior: "smooth" });
        });
    });
    updateIndicator();
}


function planInfoIcon(kind) {
 const paths={days:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 10h18"/>',sets:'<path d="M3 9v6M6 6v12M6 12h12M18 6v12M21 9v6"/>',exercises:'<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',level:'<path d="M4 20v-5M9 20V10M14 20V6M19 20V3"/>',time:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',equipment:'<path d="M3 9v6M6 6v12M6 12h12M18 6v12M21 9v6"/>'};
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[kind]+'</svg>';
}
function renderPlanInfo(plan,stats,previewExercises) {
 const metadata=inferredProgramDetails(plan);
 const equipment=(metadata.equipment!=="Not specified" && metadata.equipment) || plan.equipment || [...new Set((plan.days||[]).flatMap(d=>(d.exercises||[]).map(e=>(previewExercises?.get(String(e.id)) || getExerciseById(e.id))?.equipment)).filter(Boolean))].join(", ");
 const standalone=Boolean(plan.standaloneWorkout);
 const values=[...(standalone?[["days",stats.days,"Sessions"],["time","Standalone","Workout type"]]:[["days",stats.days,"Days / week"],["time",plan.durationWeeks ? plan.durationWeeks+" weeks" : "","Program length"]]),["exercises",stats.exercises,"Exercises"],["sets",stats.workingSets,"Working sets"],["level",plan.programDetails?.focus||(plan.smartBuild?metadata.focus:plan.trainingType),"Training focus"],["level",(metadata.difficulty!=="Not specified" && metadata.difficulty)||plan.level,"Experience"],["time",standalone && plan.minutes ? plan.minutes+" min" : plan.estimatedMinutes ? String(plan.estimatedMinutes)+" min" : plan.durationMinutes ? String(plan.durationMinutes)+" min" : plan.smartBuild?.duration ? String(plan.smartBuild.duration)+" min" : "","Session estimate"],["equipment",standalone && plan.equipmentLabel ? plan.equipmentLabel : Array.isArray(equipment)?equipment.join(", "):equipment,"Equipment"]];
 return values.filter(x=>x[1]!==""&&x[1]!=null).map(([icon,value,label])=>`<div>${planInfoIcon(icon)}<span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join("");
}
function renderProgramAbout(plan, type, locked = false) {
    const days = Array.isArray(plan.days) ? plan.days : [];
    const cataloguePlan = plan.sourceTemplateId ? getPresetPlan(plan.sourceTemplateId) : null;
    const original = String(plan.description || cataloguePlan?.description || "").trim();
    if (plan.standaloneWorkout) return `<details class="plan-detail-panel plan-about"><summary>About this workout</summary><p>${escapeHtml(original)}</p></details>`;
    if (locked) return `<details class="plan-detail-panel plan-about" open><summary>About this program</summary><p>${escapeHtml(original || plan.name || "Premium training program")}</p></details>`;
    if (type !== "template" && !plan.sourceTemplateId) {
        return original ? `<details class="plan-detail-panel plan-about" open><summary>About this program</summary><p>${escapeHtml(original)}</p></details>` : "";
    }
    if (!days.length) return original ? `<section class="plan-detail-panel plan-about"><h3>About this program</h3><p>${escapeHtml(original)}</p></section>` : "";
    const all = days.flatMap(d => d.exercises || []);
    const isCardio = e => /running|bike|rower|ski-erg|treadmill|elliptical|walking|stair-climber|cycling|cardio/i.test(String(e.id || e.exerciseId || ""));
    const cardioDays = days.filter(d => d.exercises?.length && d.exercises.every(isCardio)).length;
    const liftingDays = days.length - cardioDays;
    const typeName = String(plan.trainingType || "resistance training");
    const level = String(plan.level || "the listed experience level");
    const names = items => [...new Set(items.map(e => exerciseName(e.id || e.exerciseId)))].slice(0, 3).join(", ");
    const volume = [...getWeeklyPlanVolume(plan)].filter(x => x[1] > 0).sort((a,b) => b[1]-a[1]);
    const focus = volume.slice(0,3).map(x => x[0].toLowerCase()).join(", ");
    const intro = original || (plan.name + " is a " + days.length + "-session training routine.");
    const structure = cardioDays === days.length
        ? `The week contains ${cardioDays} conditioning sessions. Use the listed durations and session styles to organize your aerobic training.`
        : `The week contains ${liftingDays} resistance-training or mixed sessions${cardioDays ? " and " + cardioDays + " dedicated cardio " + (cardioDays === 1 ? "session" : "sessions") : ""}. ${focus ? "The programmed resistance work places the greatest emphasis on " + focus + "." : ""}`;
    const fit = `Designed for ${level.toLowerCase()} trainees looking for ${typeName.toLowerCase()} training across ${days.length} days per week.`;
    const progression = cardioDays === days.length
        ? "Start at a manageable effort. Repeat the prescribed sessions consistently before gradually increasing pace or duration; keep easy sessions easy."
        : "Use the listed set and rep targets. Begin with a load or exercise variation you can control, then aim to improve repetitions or load over repeated sessions without sacrificing technique. For timed work, follow the prescribed duration.";
    return `<details class="plan-detail-panel plan-about" open><summary>About this program</summary>
        <p class="program-description-full" style="white-space:normal;overflow:visible;display:block;-webkit-line-clamp:unset">${escapeHtml(intro)}</p><h4>Who it is for</h4><p>${escapeHtml(fit)}</p>
        <h4>Training focus</h4><p>${escapeHtml(structure)}</p>
        <h4>How your week is structured</h4>
        <div class="plan-about-week">${days.map((day,index) => {
            const items = Array.isArray(day.exercises) ? day.exercises : [];
            const count = items.reduce((n,e) => n + (Array.isArray(e.sets) ? e.sets.length : Number(e.sets)||0),0);
            const cardioOnly = items.length && items.every(isCardio);
            const detail = cardioOnly ? items.map(e => exerciseName(e.id || e.exerciseId) + (e.reps ? " — " + e.reps : "")).join("; ") : names(items) + (items.length ? ` · ${items.length} exercises · ${count} prescribed sets` : "");
            return `<p><strong>${escapeHtml(day.name || "Day " + (index+1))}</strong><br>${escapeHtml(detail)}</p>`;
        }).join("")}</div>
        <h4>How to progress</h4><p>${escapeHtml(plan.progression || cataloguePlan?.progression || progression)}</p>
        ${(plan.science || cataloguePlan?.science) ? `<h4>The science behind this program</h4><p>${escapeHtml(plan.science || cataloguePlan?.science)}</p><p>Original Level Up programming, informed by resistance training research; not a clinically validated individual program. Weekly loading instructions are manual adjustments to the starting template.</p><p><a href="https://pubmed.ncbi.nlm.nih.gov/37385345/" target="_blank" rel="noopener noreferrer">Resistance training prescription for muscle strength and hypertrophy — systematic review and network meta-analysis</a></p><p><a href="https://pubmed.ncbi.nlm.nih.gov/41843416/" target="_blank" rel="noopener noreferrer">ACSM 2026 resistance training position stand</a>${String(plan.sourceTemplateId || plan.id || "") === "new-beginning-built-different" ? ' · <a href="https://pubmed.ncbi.nlm.nih.gov/34757594/" target="_blank" rel="noopener noreferrer">Concurrent aerobic and strength training review</a>' : ""}</p>` : ""}
        ${plan.equipmentNotes ? `<h4>Equipment notes</h4><p>${escapeHtml(plan.equipmentNotes)}</p>` : ""}
        ${plan.adaptationNote ? `<h4>Program adaptation</h4><p>${escapeHtml(plan.adaptationNote)}</p>` : ""}
    </details>`;
}
// Compare normalized muscle distributions separately from absolute weekly volume.
const PROGRAM_SIMILARITY_WEIGHTS = Object.freeze({muscle:25,split:20,objective:15,days:15,equipment:10,volume:10,level:5});
const normalizePlanValue = value => String(value || "").toLowerCase().trim();
const planTokens = value => new Set(String(value || "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
function setSimilarity(a,b) {
    if (!a.size || !b.size) return null;
    return [...a].filter(x=>b.has(x)).length / new Set([...a,...b]).size;
}
function distributionSimilarity(a,b) {
    const totalA=[...a.values()].reduce((n,v)=>n+v,0),totalB=[...b.values()].reduce((n,v)=>n+v,0);
    if(!totalA&&!totalB)return null;
    if(!totalA||!totalB)return 0;
    return [...new Set([...a.keys(),...b.keys()])].reduce((n,k)=>n+Math.min((a.get(k)||0)/totalA,(b.get(k)||0)/totalB),0);
}
function similarityProfile(plan) {
    const days=Array.isArray(plan.days)?plan.days:[];
    const equipment=new Set(), split=new Map();
    let volume=0, knownEquipment=0;
    for(const day of days) {
        const exercises=Array.isArray(day.exercises)?day.exercises:[];
        const dayName=normalizePlanValue(day.name);
        let role="";
        if(/full[ -]?body|total[ -]?body/.test(dayName))role="full";
        else if(/upper/.test(dayName))role="upper";
        else if(/lower|legs?\b|quad|hamstring|glute/.test(dayName))role="lower";
        else if(/push/.test(dayName))role="push";
        else if(/pull/.test(dayName))role="pull";
        else if(/cardio|run|bike|conditioning|rower|endurance|interval|ski.?erg/.test(dayName)&&exercises.every(e=>/cardio/i.test(getExerciseById(e.id||e.exerciseId)?.muscleGroup||"")||/running|bike|rower|ski-erg|walking|treadmill/.test(e.id||"")))role="cardio";
        else if(/chest/.test(dayName))role="chest";
        else if(/back/.test(dayName))role="back";
        else if(/shoulder|delt/.test(dayName))role="shoulders";
        else if(/arms?|biceps|triceps/.test(dayName))role="arms";
        else if(/core|abs/.test(dayName))role="core";
        for(const e of exercises){
            const def=getExerciseById(e.id||e.exerciseId);
            const eq=def?.equipment||e.equipment;
            if(eq){knownEquipment++;for(const item of (Array.isArray(eq)?eq:String(eq).split(/[,/]/))){const k=normalizePlanValue(item).replace(/s$/,"");if(k)equipment.add(k);}}
            if(!/cardio/i.test(def?.muscleGroup||e.muscleGroup||"")&&!/running|stationary-bike|indoor-rower|ski-erg/.test(e.id||""))volume+=Math.max(0,Array.isArray(e.sets)?e.sets.length:Number(e.sets)||0);
        }
        if(!role){
            const muscles=getWeeklyPlanVolume({days:[day]});
            const upper=["Chest","Back","Shoulders","Rear Delts","Biceps","Triceps","Forearms"].reduce((n,k)=>n+(muscles.get(k)||0),0);
            const lower=["Quads","Glutes","Hamstrings","Calves","Adductors"].reduce((n,k)=>n+(muscles.get(k)||0),0);
            if(upper&&lower&&Math.min(upper,lower)/Math.max(upper,lower)>=.3)role="full";
            else if(lower>upper)role="lower";
            else if(upper>0)role="upper";
            else if(muscles.has("Core"))role="core";
            else if(exercises.length&&exercises.every(e=>/cardio/i.test(getExerciseById(e.id||e.exerciseId)?.muscleGroup||"")))role="cardio";
        }
        if(role)split.set(role,(split.get(role)||0)+1);
    }
    if(!knownEquipment&&plan.equipment)for(const item of (Array.isArray(plan.equipment)?plan.equipment:String(plan.equipment).split(/[,/]/))){const k=normalizePlanValue(item).replace(/s$/,"");if(k)equipment.add(k);}
    return {muscle:getWeeklyPlanVolume(plan),split,equipment,volume:plan.standaloneWorkout?null:volume,days:plan.standaloneWorkout?null:Number(plan.daysPerWeek)||days.length,objective:planTokens(plan.trainingType),level:planTokens(plan.level)};
}
function programSimilarity(a,b){
    const factors={
        muscle:distributionSimilarity(a.muscle,b.muscle),
        split:distributionSimilarity(a.split,b.split),
        objective:setSimilarity(a.objective,b.objective),
        days:a.days&&b.days?Math.min(a.days,b.days)/Math.max(a.days,b.days):null,
        equipment:setSimilarity(a.equipment,b.equipment),
        volume:a.volume!==null&&b.volume!==null&&Math.max(a.volume,b.volume)>0?Math.min(a.volume,b.volume)/Math.max(a.volume,b.volume):null,
        level:setSimilarity(a.level,b.level)
    };
    let points=0,weight=0;
    for(const [key,w] of Object.entries(PROGRAM_SIMILARITY_WEIGHTS)){const v=factors[key];if(v!==null){points+=w*v;weight+=w;}}
    const labels={muscle:"Similar muscle focus",split:"Similar training split",objective:"Same training goal",days:"Similar weekly schedule",equipment:"Similar equipment",volume:"Similar weekly volume",level:"Similar experience level"};
    const reasons=Object.keys(factors).filter(k=>factors[k]!==null&&factors[k]>=.75).sort((x,y)=>PROGRAM_SIMILARITY_WEIGHTS[y]*factors[y]-PROGRAM_SIMILARITY_WEIGHTS[x]*factors[x]).slice(0,2).map(k=>labels[k]);
    return {score:weight?Math.round(100*points/weight):0,reasons};
}
const presetSimilarityProfiles = new WeakMap();
function cachedPresetProfile(plan) {
    if (!presetSimilarityProfiles.has(plan)) presetSimilarityProfiles.set(plan, similarityProfile(plan));
    return presetSimilarityProfiles.get(plan);
}
function similarPlans(plan) {
    const source=similarityProfile(plan);
    return [...new Map(presetPlans.map(p=>[p.id,p])).values()]
        .filter(p=>p.id!==plan.id&&p.id!==plan.sourceTemplateId&&p.trainingContext!=="circuit"&&p.days?.length)
        .map(p=>({plan:p,...programSimilarity(source,cachedPresetProfile(p))}))
        .sort((a,b)=>b.score-a.score||String(a.plan.name).localeCompare(String(b.plan.name))).slice(0,6);
}
function renderSimilarPlans(plan) {
    const matches=similarPlans(plan);if(!matches.length)return "";
    return `<section class="plan-detail-panel"><h3>Similar Programs</h3><div class="plan-similar-carousel">${matches.map(({plan:p,score,reasons})=>`<button type="button" data-similar-plan="${escapeHtml(p.id)}">${programTierBadge(p)}${ratedArtwork(p,`<img src="${escapeHtml(getPlanArtwork(p).src)}" loading="lazy" alt="">`)}<strong>${escapeHtml(p.name)}</strong>${ratingSlot(p)}<small>${p.daysPerWeek||p.days.length} days / week</small><small class="plan-similarity-score" style="color:var(--accent-text,var(--accent));font-weight:800">${score}% match</small>${reasons.length?`<small>${escapeHtml(reasons.join(" · "))}</small>`:""}</button>`).join("")}</div></section>`;
}

export function renderCommunityProgramPreview(host,plan){return showPlanDetails({plan,type:"community",card:null,previewHost:host});}
export function renderDraftProgramPreview(host,plan){return showPlanDetails({plan,type:"custom",card:null,previewHost:host});}
export function openStandaloneWorkoutDetails(plan,{backLabel="All Plans",onStart}={}) {
    if (!plan?.standaloneWorkout || plan.days?.length !== 1 || typeof onStart !== "function") return;
    return showPlanDetails({plan,type:"standalone",card:null,backLabel,onStandaloneStart:onStart});
}
export function renderSharedProgramPreview(host, plan, previewExercises = new Map()) {
    return showPlanDetails({ plan, type: "shared", card: null, previewHost: host, previewExercises });
}
function showPlanDetails({ plan, type, card, previewHost, previewExercises, backLabel="All Plans", onStandaloneStart, onBack }) {
    const preview=Boolean(previewHost);
    const standalone=type === "standalone";
    const page = previewHost || document.querySelector(".workout-page");
    if (!page) return;

    const previousDetail = page.querySelector("#workout-plan-detail-screen");
    const landing = page.querySelector(".workout-live-landing");
    const returnScroll = previousDetail?.__returnScroll ?? landing?.__planReturnScroll ?? (document.getElementById("app")?.scrollTop || window.scrollY);
    page.querySelector("#workout-plan-detail-screen")?.__similarObserver?.disconnect();
    page.querySelector("#workout-plan-detail-screen")?.remove();

    const locked = !preview && programLocked(plan);
    const stats = getPlanStats(plan);
    const matchingTemplate = type === "shared" && !plan.programDetails?.coverImage && !plan.sourceTemplateId ? presetPlans.find(candidate => candidate.name === plan.name && JSON.stringify(candidate.days?.map(day=>day.exercises?.map(e=>e.id))) === JSON.stringify(plan.days?.map(day=>day.exercises?.map(e=>e.id)))) : null;
    const artwork=getPlanArtwork(matchingTemplate || plan);
    const days = Array.isArray(plan?.days) ? plan.days : [];
    const screen = document.createElement("section");
    screen.__levelUpOverviewPlan = plan;
    screen.__sharedPreviewExercises = previewExercises;
    screen.id = "workout-plan-detail-screen";
    if (standalone) screen.dataset.standaloneWorkout = "true";
    screen.className = "workout-plan-detail-screen";
    screen.innerHTML = `
        <style>#workout-plan-detail-screen .plan-detail-exercise-row.is-overview-superset{border-left:3px solid var(--accent);background:color-mix(in srgb,var(--accent) 6%,var(--card,var(--surface)))}#workout-plan-detail-screen .plan-overview-superset-label{display:block;width:fit-content;margin:5px 0;font-size:11px;font-weight:800;line-height:1.4;color:var(--accent-text,var(--accent));border:1px solid color-mix(in srgb,var(--accent) 35%,transparent);border-radius:6px;padding:2px 7px}</style>
        <button class="plan-detail-back" type="button" aria-label="Back to ${escapeHtml(backLabel)}"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg><span>${escapeHtml(backLabel)}</span></button>

        <div class="plan-detail-header has-share-menu">
            <div class="plan-detail-overflow" ${locked ? "hidden" : ""}>
                ${type === "custom" ? `<button class="plan-detail-overflow-button" type="button" data-plan-overflow aria-label="More workout actions" aria-expanded="false">⋯</button>` : `<button class="plan-detail-overflow-button" type="button" data-share-workout aria-label="Share workout"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m-4 4 4-4 4 4M8 9H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1h-3"/></svg></button>`}
                <div class="plan-detail-overflow-menu" data-plan-overflow-menu hidden>
                    ${type === "custom" ? `<button type="button" data-edit-program-details>Edit Program Details</button>` : ""}
                    ${type === "custom" ? `<button type="button" data-share-workout>Share Workout</button>` : ""}
                </div>
            </div>
            <div class="plan-illustrated-header">${type === "template" || standalone || plan.sourceTemplateId ? programTierBadge(plan) : ""}${ratedArtwork(plan,programCoverMarkup(plan) || `<img src="${escapeHtml(artwork.src)}" alt="" loading="lazy">`)}<div><span class="eyebrow">${(String(plan?.sourceTemplateId || plan?.id || "").startsWith("reddit-") || String(plan?.sourceTemplateId || plan?.id || "") === "metallicadpa-ppl-adapted") ? "REDDIT COMMUNITY SERIES" : String(plan?.sourceTemplateId || plan?.id || "").startsWith("signature-") ? "PREMIUM · SIGNATURE SERIES" : type === "shared" ? "SHARED WORKOUT" : type === "community" ? "COMMUNITY PROGRAM" : type === "template" ? "LEVEL UP TEMPLATE" : standalone ? "HOTEL TRAVEL SERIES" : "WORKOUT PLAN"}</span><h2>${escapeHtml(plan?.name || "Workout Plan")}</h2>${ratingSlot(plan)}<p>${escapeHtml((String(plan.sourceTemplateId || plan.id || "").startsWith("reddit-") || String(plan.sourceTemplateId || plan.id || "") === "metallicadpa-ppl-adapted") ? (plan.sourceLabel && !/level up/i.test(plan.sourceLabel) ? plan.sourceLabel : plan.sourceName || "Reddit community contributors") : plan.subtitle || (type === "shared" ? "Shared with you" : type === "template" || standalone || plan.sourceTemplateId ? "By Level Up" : "Your routine"))}</p></div></div>
            ${renderRoutineSourcePreview(plan)}
            ${type === "template" && plan?.sourceUrl ? `<a class="plan-source-link" href="${escapeHtml(plan.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(plan.sourceName || "View documented training source")} ↗</a>` : ""}
        </div>

        <div class="plan-detail-stats plan-info-grid">${renderPlanInfo(plan,stats,previewExercises)}</div>
        ${type === "template" || standalone || plan.sourceTemplateId ? `<p class="program-access-message is-${programTier(plan)}">${escapeHtml(programAccessMessage(plan))}</p>` : ""}
        ${renderProgramAbout(plan, type, locked) || (type === "shared" ? `<details class="plan-detail-panel plan-about"><summary>About this workout</summary><p>No description was provided with this workout.</p></details>` : "")}
        <h3 class="plan-workouts-title">Workout breakdown</h3>
        <div class="plan-detail-days" aria-label="Workout days" ${locked ? "hidden" : ""}>
            ${locked ? "" : days.map((day,index)=>renderDay(day,index,standalone,previewExercises)).join("")}
        </div>
        ${locked ? `<section class="plan-detail-panel" data-program-pro-lock></section>` : ""}

        ${!locked && days.length > 1 ? `
            <div class="plan-day-swipe-guide">
                <div class="plan-day-dots" aria-label="Workout day navigation">
                    ${days.map((_, index) => `<button type="button" data-plan-day-dot="${index}" aria-label="Show day ${index + 1}" class="${index === 0 ? "active" : ""}"></button>`).join("")}
                </div>
                <span data-plan-day-counter>Day 1 of ${days.length}</span>
                <strong>Swipe left or right to view each day</strong>
            </div>
        ` : ""}

        ${type === "template" || standalone || plan.sourceTemplateId ? `<section class="plan-detail-panel" data-lu-program-reviews></section>` : ""}
        <div data-similar-programs></div>
        <div class="plan-detail-bottom-actions" ${locked ? "hidden" : ""}>
            ${standalone ? "" : '<button id="modify-workout-plan" class="secondary-btn" type="button">Modify Workout</button>'}
            <button id="start-workout-plan" class="primary-btn" type="button">Start Workout</button>
        </div>
    `;

    screen.__returnScroll = returnScroll;
    page.appendChild(screen);
    if(preview){
        screen.querySelector(".plan-detail-back")?.remove();
        screen.querySelector(".plan-detail-overflow")?.remove();
        screen.querySelector(".plan-detail-bottom-actions")?.remove();
        if(type==="community"){const reviews=document.createElement("section");reviews.className="plan-detail-panel";reviews.dataset.luProgramReviews="";screen.append(reviews);mountProgramReviews(screen,plan);}else screen.querySelector("[data-lu-program-reviews]")?.remove();
        screen.querySelector("[data-similar-programs]")?.remove();
        if (!enhancePlanDetails(screen)) initializeDayCarousel(screen,days.length);
        if (type === "shared") {
            screen.querySelector(".plan-about")?.setAttribute("open", "");
            screen.querySelectorAll("[data-plan-day-index]").forEach(day => day.style.cursor="default");
        }
        return screen;
    }
    page.classList.add("showing-plan-details");
    // The Elevate themes use #app as their scrollport, not window.
    // Hide the source and reset both scroll surfaces in the same render turn.
    if (landing) landing.hidden = true;
    const app = document.getElementById("app");
    if (app) app.scrollTop = 0;
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: "instant" });
    mountProgramReviews(screen,plan);
    const similarHost = screen.querySelector("[data-similar-programs]");
    if (similarHost) {
        const observer = new IntersectionObserver(entries => {
            if (!entries.some(entry=>entry.isIntersecting)) return;
            observer.disconnect();
            setTimeout(() => { if (similarHost.isConnected) {similarHost.innerHTML = renderSimilarPlans(plan);hydrateRatings(similarHost);} }, 0);
        }, {rootMargin:"200px"});
        similarHost.style.minHeight = "1px";
        observer.observe(similarHost);
        screen.__similarObserver = observer;
    }

    if (locked) {
        applyGlassLock(screen.querySelector("[data-program-pro-lock]"), "Premium workout programs", `<div style="padding:18px"><h3>Day 1 · Workout preview</h3>${Array.from({length:5},(_,i)=>`<div style="display:flex;gap:12px;align-items:center;margin:14px 0"><div style="width:46px;height:46px;border-radius:9px;background:var(--muted)"></div><div style="flex:1"><div style="height:12px;background:var(--muted);width:${65+i*4}%;border-radius:6px"></div><div style="height:9px;background:var(--muted);width:40%;margin-top:8px;border-radius:5px"></div></div></div>`).join("")}</div>`);
    } else if (!enhancePlanDetails(screen)) initializeDayCarousel(screen, days.length);

    let openingDay = false;
    if (!locked) screen.querySelectorAll("[data-plan-day-index]").forEach(dayCard => {
        const index = Number(dayCard.dataset.planDayIndex);
        if (!days[index]?.exercises?.length) return;
        const heading = dayCard.querySelector(".plan-detail-day-heading");
        if (!heading) return;
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.startPlanDay = String(index);
        button.setAttribute("aria-label", "Start " + (days[index].name || "Day " + (index + 1)));
        button.textContent = "›";
        button.style.cssText = "background:none;border:0;color:inherit;font:inherit;font-size:22px;cursor:pointer;padding:4px 8px";
        heading.querySelector("strong")?.append(button);
    });
    screen.addEventListener("click", event => {
        const similar=event.target.closest("[data-similar-plan]");
        if(similar){const target=Array.from(page.querySelectorAll(".catalogue-plan-card[data-plan-id],.preset-plan-card[data-plan-id]")).find(el=>el.dataset.planId===similar.dataset.similarPlan);const next=getPresetPlan(similar.dataset.similarPlan);if(next&&(target||standalone))showPlanDetails({plan:next,type:"template",card:target, ...(standalone ? {backLabel:plan.name,onBack:()=>showPlanDetails({plan,type,card,backLabel,onStandaloneStart})} : {})});return;}
        const trigger = event.target.closest("[data-exercise-guide]");
        if (trigger) {
            showExerciseGuide(screen, trigger.dataset.exerciseGuide, { restoreScroll: true, focusGuideStart: true, preserveViewport: true });
            return;
        }
        const dayCard = event.target.closest("[data-plan-day-index]");
        if (!dayCard || locked || openingDay || screen.hidden) return;
        if (event.target.closest("button, a, input, select, textarea") && !event.target.closest("[data-start-plan-day]")) return;
        const index = Number(dayCard.dataset.planDayIndex);
        if (!Number.isInteger(index) || !days[index]?.exercises?.length || !allowProgramAction(plan)) return;
        openingDay = true;
        if (standalone) { closePlanDetails(); onStandaloneStart(); return; }
        closePlanDetails();
        openWorkoutLogger(plan, index, { startImmediately: true });
    });

    screen.querySelector(".plan-detail-back")?.addEventListener("click", () => { if (onBack) onBack(); else closePlanDetails(true); });

    const overflowButton = screen.querySelector("[data-plan-overflow]");
    const overflowMenu = screen.querySelector("[data-plan-overflow-menu]");
    const closeOverflowMenu = () => {
        if (!overflowMenu || !overflowButton) return;
        overflowMenu.hidden = true;
        overflowButton.setAttribute("aria-expanded", "false");
    };

    overflowButton?.addEventListener("click", event => {
        event.stopPropagation();
        const opening = overflowMenu?.hidden !== false;
        if (overflowMenu) overflowMenu.hidden = !opening;
        overflowButton.setAttribute("aria-expanded", opening ? "true" : "false");
    });

    screen.querySelector("[data-edit-program-details]")?.addEventListener("click", () => {
        closeOverflowMenu();
        openProgramDetails(plan,{onSave:updated=>{const plans=getSavedPlans();const i=plans.findIndex(p=>p.id===plan.id);if(i<0)throw Error("Plan not found");plans[i]=updated;localStorage.setItem(PLAN_STORAGE_KEY,JSON.stringify(plans));closePlanDetails();document.dispatchEvent(new CustomEvent("levelup:routine-saved",{detail:{planId:updated.id}}));}});
    });
    screen.querySelector("[data-share-workout]")?.addEventListener("click", async event => {
        event.stopPropagation();
        closeOverflowMenu();
        if (!allowProgramAction(plan)) return;
        const button = event.currentTarget;
        button.disabled = true;
        try {
            const result = await shareWorkoutPlan(plan);
            if (result.method === "copy") {
                const status = document.createElement("p");
                status.className = "workout-message";
                status.textContent = "Workout share message copied.";
                screen.querySelector(".plan-detail-header")?.appendChild(status);
                window.setTimeout(() => status.remove(), 2200);
            }
            else if (result.method === "unsupported" && result.text) {
                window.prompt("Copy this workout share message:", result.text);
            }
        }
        catch (error) {
            console.error("Workout sharing failed:", error);
        }
        finally {
            button.disabled = false;
        }
    });

    screen.addEventListener("click", event => {
        if (!event.target.closest(".plan-detail-overflow")) closeOverflowMenu();
    });

    screen.querySelector("#start-workout-plan")?.addEventListener("click", () => {
        if (!allowProgramAction(plan)) return;
        if (standalone) { closePlanDetails(); onStandaloneStart(); return; }
        const dayScroller = screen.querySelector(".plan-detail-days");
        const selectedDay = plan.collection === "Hybrid Athlete Series" && dayScroller ? Math.max(0, Math.min(days.length-1, Math.round(dayScroller.scrollLeft / Math.max(1,dayScroller.clientWidth)))) : 0;
        closePlanDetails();
        requestAnimationFrame(() => openWorkoutLogger(plan, selectedDay));
    });

    screen.querySelector("#modify-workout-plan")?.addEventListener("click", () => {
        if (!allowProgramAction(plan)) return;
        closePlanDetails();

        if (type === "custom") {
            editSavedWorkoutPlan(plan.id);
            return;
        }

        if(card){bypassNextPlanClick = true;card.click();}
    });

}

function closePlanDetails(restoreScroll = false) {
    const screen = document.getElementById("workout-plan-detail-screen");
    const page = screen?.closest(".workout-page");
    const landing = page?.querySelector(".workout-live-landing");
    const returnScroll = screen?.__returnScroll ?? 0;
    document.getElementById("workout-plan-detail-screen")?.__similarObserver?.disconnect();
    document.getElementById("workout-plan-detail-screen")?.remove();
    document.querySelector(".workout-page")?.classList.remove("showing-plan-details");
    if (restoreScroll && landing) {
        landing.hidden = false;
        delete landing.__planReturnScroll;
        const app = document.getElementById("app");
        if (app && app.scrollHeight > app.clientHeight && /auto|scroll/.test(getComputedStyle(app).overflowY)) app.scrollTop = returnScroll;
        else window.scrollTo({ top: returnScroll, behavior: "instant" });
    }
}

function handlePlanClick(event) {
    const card = event.target.closest?.(".preset-plan-card");
    if (!card || !card.closest(".workout-page")) return;

    if (bypassNextPlanClick) {
        bypassNextPlanClick = false;
        return;
    }

    if (event.target.closest("button") && card.dataset.customPlanId) return;

    const planInfo = getPlanFromCard(card);
    if (!planInfo) return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    showPlanDetails(planInfo);
}

document.addEventListener("click", handlePlanClick, true);

document.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const card = event.target.closest?.(".preset-plan-card");
    if (!card || !card.closest(".workout-page")) return;
    const planInfo = getPlanFromCard(card);
    if (!planInfo) return;
    event.preventDefault();
    showPlanDetails(planInfo);
});

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

export function openSavedPlanDetails(planId) {
 const plan = getSavedPlans().find(item => String(item?.id) === String(planId));
 if (!plan) return false;
 showPlanDetails({plan,type:'custom',card:null});
 return true;
}
