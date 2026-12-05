import { hydrateLegacyCatalogue } from "./workout-ui.js?v=proven-template-builder-1";
import { isBodyweightPlan } from './workout-equipment-filter.js';
import { getExerciseById } from './exercise-library.js?v=exercise-library-catalogue-2';
import { presetPlans } from "./workout-plans.js?v=proven-template-builder-1";
import { presetPlans as detailPresetPlans } from "./workout-plans.js?v=proven-template-builder-1";
import { celebrityWorkoutPlans } from "./celebrity-workout-plans.js?v=celebrity-plans-2-women-heroes";
import { bodybuilderWorkoutPlans } from "./bodybuilder-workout-plans.js?v=bodybuilder-library-3";
import { celebrityExpansionPlans } from "./celebrity-expansion-plans.js?v=celebrity-expansion-2";

function addCelebrityPlans(plans) {
    const existingPlanIds = new Set(plans.map(plan => plan.id));
    celebrityWorkoutPlans.forEach(plan => {
        if (!existingPlanIds.has(plan.id)) plans.push(plan);
    });
}

addCelebrityPlans(presetPlans);
addCelebrityPlans(detailPresetPlans);
addBodybuilderPlans(presetPlans);
addBodybuilderPlans(detailPresetPlans);
addExpansionPlans(presetPlans);
addExpansionPlans(detailPresetPlans);

function addBodybuilderPlans(plans) {
    const existingPlanIds = new Set(plans.map(plan => plan.id));
    bodybuilderWorkoutPlans.forEach(plan => {
        if (!existingPlanIds.has(plan.id)) plans.push(plan);
    });
}

function addExpansionPlans(plans) {
    const existingPlanIds = new Set(plans.map(plan => plan.id));
    celebrityExpansionPlans.forEach(plan => {
        if (!existingPlanIds.has(plan.id)) plans.push(plan);
    });
}

export function initializeWorkoutCatalogue(root = document) {
    const page = root.querySelector?.(".workout-page") || document.querySelector(".workout-page");
    if (!page) return;

    const home = page.querySelector("[data-workout-home]");
    const catalogue = page.querySelector("[data-catalogue-view]");
    const builder = page.querySelector("#plan-builder");
    const list = page.querySelector("#saved-plan-list");
    const viewAll = page.querySelector("[data-workout-view-all]");

    const typeFilter = page.querySelector("[data-catalogue-type]");
    if (typeFilter && !typeFilter.querySelector('option[value="movie"]')) {
        typeFilter.insertAdjacentHTML("beforeend", '<option value="movie">Movie & Celebrity Inspired</option>');
    }
    if (typeFilter && !typeFilter.querySelector('option[value="bodybuilding"]')) {
        typeFilter.insertAdjacentHTML("beforeend", '<option value="bodybuilding">Bodybuilder Routines</option>');
    }

    celebrityWorkoutPlans.forEach(plan => {
        const card = page.querySelector(`.catalogue-plan-card[data-plan-id="${plan.id}"]`);
        if (!card) return;
        card.dataset.type = `${card.dataset.type || ""} movie`.trim();
        const label = card.querySelector(".plan-type-label");
        if (label) label.textContent = plan.sourceLabel;
    });
    bodybuilderWorkoutPlans.forEach(plan => {
        const card = page.querySelector(`.catalogue-plan-card[data-plan-id="${plan.id}"]`);
        if (!card) return;
        card.dataset.type = `${card.dataset.type || ""} bodybuilding`.trim();
        const label = card.querySelector(".plan-type-label");
        if (label) label.textContent = plan.sourceLabel;
    });
    celebrityExpansionPlans.forEach(plan => {
        const card = page.querySelector(`.catalogue-plan-card[data-plan-id="${plan.id}"]`);
        if (!card) return;
        card.dataset.type = `${card.dataset.type || ""} ${plan.catalogueCategory}`.trim();
        const label = card.querySelector(".plan-type-label");
        if (label) label.textContent = plan.sourceLabel;
    });

    const showHome = () => {
        if (home) home.hidden = false;
        if (catalogue) catalogue.hidden = true;
        window.scrollTo({ top: page.offsetTop, behavior: "smooth" });
    };

    page.querySelector("[data-catalogue-open]")?.addEventListener("click", () => {
        if (home) home.hidden = true;
        if (builder) builder.hidden = true;
        if (catalogue) catalogue.hidden = false;
        hydrateLegacyCatalogue(page);
        applyFilters();
        window.scrollTo({ top: page.offsetTop, behavior: "smooth" });
    });

    page.querySelector("[data-catalogue-back]")?.addEventListener("click", showHome);

    const savedCards = list?.querySelectorAll(".preset-plan-card") || [];
    if (viewAll && savedCards.length > 2) {
        viewAll.hidden = false;
        viewAll.addEventListener("click", () => {
            const expanded = list.classList.toggle("is-expanded");
            list.classList.toggle("is-collapsed", !expanded);
            viewAll.textContent = expanded ? "Show Recent Workouts" : "View All Workouts";
        });
    }

    const moreButton = page.querySelector("[data-catalogue-more]");
    const morePanel = page.querySelector("[data-catalogue-more-panel]");
    moreButton?.addEventListener("click", () => {
        morePanel.hidden = !morePanel.hidden;
        moreButton.textContent = morePanel.hidden ? "More Filters" : "Fewer Filters";
    });

    let selectedChip = "all";
    const search = page.querySelector("[data-catalogue-search]");
    const chips = [...page.querySelectorAll("[data-discovery-chip]")];
    let searchIndex;
    function getSearchIndex() {
    if (searchIndex) return searchIndex;
    searchIndex = new Map();
    for (const plan of presetPlans) {
        const exercises = (plan.days || []).flatMap(day => (day.exercises || []).map(item => {
            const exercise = getExerciseById(item.id || item.exerciseId);
            return [exercise?.name, exercise?.muscleGroup, item.name].filter(Boolean).join(" ");
        }));
        searchIndex.set(String(plan.id), [plan.name, plan.description, plan.trainingType, plan.level, ...exercises].filter(Boolean).join(" ").toLowerCase());
    }
    return searchIndex;
    }
    search?.addEventListener("input", applyFilters);
    chips.forEach(chip => chip.addEventListener("click", () => {
        selectedChip = chip.dataset.discoveryChip;
        chips.forEach(item => item.setAttribute("aria-pressed", String(item === chip)));
        applyFilters();
    }));
    const toggle = page.querySelector("[data-discovery-filters]");
    const filterRow = page.querySelector("[data-discovery-filter-row]");
    toggle?.addEventListener("click", () => {
        const open = toggle.getAttribute("aria-expanded") !== "true";
        toggle.setAttribute("aria-expanded", String(open));
        if (filterRow) filterRow.hidden = !open;
        if (moreButton) moreButton.hidden = !open;
        if (!open && morePanel) morePanel.hidden = true;
    });
    const filters = page.querySelectorAll("[data-catalogue-type], [data-catalogue-days], [data-catalogue-equipment], [data-catalogue-duration], [data-catalogue-level]");
    filters.forEach(control => control.addEventListener("change", applyFilters));

    function applyFilters() {
        if (!page.querySelector(".catalogue-grid")?.dataset.hydrated) return;
        const type = page.querySelector("[data-catalogue-type]")?.value || "";
        const days = page.querySelector("[data-catalogue-days]")?.value || "";
        const equipment = page.querySelector("[data-catalogue-equipment]")?.value || "";
        const duration = page.querySelector("[data-catalogue-duration]")?.value || "";
        const level = page.querySelector("[data-catalogue-level]")?.value || "";
        const cards = [...page.querySelectorAll(".catalogue-plan-card")];
        let visible = 0;
        const terms = (search?.value || "").toLowerCase().trim().split(/\s+/).filter(Boolean);
        const index = terms.length ? getSearchIndex() : null;

        cards.forEach(card => {
            const durationValues = (card.dataset.duration || "").match(/\d+/g)?.map(Number) || [];
            const minimum = durationValues[0] || 0;
            const maximum = durationValues.at(-1) || minimum;
            const durationMatch = !duration
                || (duration === "45" && maximum <= 45)
                || (duration === "60" && minimum <= 60 && maximum > 45)
                || (duration === "61" && maximum > 60);
            const haystack = [card.dataset.name, card.dataset.type, card.dataset.level, card.textContent, index?.get(card.dataset.planId)].filter(Boolean).join(" ").toLowerCase();
            const chipMatch = selectedChip === "all" || (selectedChip === "glute" ? /glute|booty/.test(haystack) : selectedChip === "beginner" ? (card.dataset.level || "").includes("beginner") : selectedChip === "hypertrophy" ? (card.dataset.type || "").includes("hypertrophy") : /strength|powerlifting|powerbuild/.test(haystack));
            const matches = chipMatch && terms.every(term => haystack.includes(term)) && (!type || card.dataset.type.includes(type))
                && (!days || card.dataset.days === days)
                && (!equipment || (equipment === "bodyweight" ? isBodyweightPlan(presetPlans.find(plan => String(plan.id) === String(card.dataset.planId)), getExerciseById) : card.dataset.equipment.includes(equipment)))
                && (!level || card.dataset.level.includes(level))
                && durationMatch;
            card.hidden = !matches;
            if (matches) visible += 1;
        });

        const count = page.querySelector("[data-catalogue-count]");
        if (count) count.textContent = `${visible} program${visible === 1 ? "" : "s"}`;
        const empty = page.querySelector("[data-catalogue-empty]");
        if (empty) empty.hidden = visible !== 0;
    }

    // The native landing has its own visible artwork. Load legacy card covers
    // only if the user actually opens the legacy catalogue.
    const hydrateArtwork = () => catalogue?.querySelectorAll("img[data-src]").forEach(img => {
        img.src = img.dataset.src;
        delete img.dataset.src;
    });
    page.querySelector("[data-catalogue-open]")?.addEventListener("click", hydrateArtwork);
    page.querySelector(".catalogue-summary")?.addEventListener("click", () => { hydrateLegacyCatalogue(page); hydrateArtwork(); applyFilters(); });
    // The visible Explore landing supplies its own covers; hydrate legacy cards on open.
    applyFilters();
}
