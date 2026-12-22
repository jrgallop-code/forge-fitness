import { createRecommendationEngine } from "./workout-recommendations.js?v=1.0.9";
import { getNutritionProfile } from "../nutrition/nutrition-storage.js";
import { isSimulatedLocked } from "../core/membership-simulator.js";
import { routineLockLabel, showRoutineLock } from "../core/membership-simulator.js";
import { openSeriesBrowser, seriesForPlan } from "./workout-series-browser.js?v=standalone-discovery-1";
import { hotelTravelWorkouts } from "./hotel-travel-workouts.js";
import { renderHotelSeriesCard, renderHotelStandaloneShelf, renderHotelWorkoutRow, openHotelTravelCollection } from "./hotel-travel-series.js?v=standalone-discovery-1";
import { ratingSlot, usageSlot, ratedArtwork, hydrateRatings } from "./program-reviews.js";
import { programTierBadge, programTier } from "./program-access.js";
import {installExerciseLibraryStyles} from "./exercise-library-page.js";
import { renderRoutineSourceLabel, routineVideoThumbnail } from "./routine-video-links.js";
import { buildWorkoutLibraryRows } from "./workout-library-rows.js";
import { isBodyweightPlan } from './workout-equipment-filter.js';
import { circuitTemplates } from './circuit-templates.js';
import { openCircuitTemplate, renderCircuitLibraryRow, ensureCircuitStyles } from './circuit-library.js?v=circuit-art-2';
import { getTrainingPreferences } from "../core/training-preferences.js?v=onboarding-training-days-1";
import { getAllExercises } from "./exercise-library.js?v=exercise-library-catalogue-2";
import { presetPlans } from "./workout-plans.js?v=proven-template-builder-1";
import { celebrityWorkoutPlans } from "./celebrity-workout-plans.js?v=celebrity-plans-2-women-heroes";
import { bodybuilderWorkoutPlans } from "./bodybuilder-workout-plans.js?v=bodybuilder-library-3";
import { celebrityExpansionPlans } from "./celebrity-expansion-plans.js?v=celebrity-expansion-2";
import { getPlanArtwork } from "./workout-art-manifest.js?v=workout-art-direction-1";
import { openSavedPlanDetails } from "./workout-plan-details.js?v=saved-plan-edit-2";

const PLAN_KEY = "forge_workout_plans";
const STYLE_ID = "workout-landing-live-styles";
const STYLE_HREF = "/css/workout-landing-live.css?v=elevate-ranked-rail-2";

const catalogueIds = new Set();
const allCataloguePlans = [
    ...circuitTemplates,
    ...presetPlans,
    ...celebrityWorkoutPlans,
    ...bodybuilderWorkoutPlans,
    ...celebrityExpansionPlans
].filter(plan => { const id = String(plan?.id); if (catalogueIds.has(id)) return false; catalogueIds.add(id); return true; });

// A delegated capture guard keeps a metadata swipe from opening its parent card.
document.addEventListener("click", event => {
    if (event.target.closest?.(".lu-scroll-meta")) event.stopPropagation();
}, true);
document.addEventListener("keydown", event => {
    const row=event.target.closest?.(".lu-program-row-main");
    if (!row || event.target !== row || !["Enter"," "].includes(event.key)) return;
    event.preventDefault();
    row.click();
});
const exerciseMap = new Map(getAllExercises().map(exercise => [exercise.id, exercise]));
let discoverySearchIndex;

export function initializeWorkoutLandingLive(content = document) {
    const page = content.querySelector?.(".workout-page");
    const sourceHome = page?.querySelector?.("[data-workout-home]");
    if (!page || !sourceHome) return false;

    ensureStylesheet();
    installExerciseLibraryStyles();

    content.__workoutLandingAbort?.abort?.();
    content.__workoutLandingObserver?.disconnect?.();

    const controller = new AbortController();
    content.__workoutLandingAbort = controller;

    page.classList.add("workout-live-page");
    sourceHome.classList.add("workout-live-source-home");

    const state = createInitialState();
    const landing = document.createElement("section");
    landing.className = "workout-live-landing";
    landing.dataset.workoutLiveLanding = "";
    page.insertBefore(landing, sourceHome);

    const render = () => renderLanding({ content, page, sourceHome, landing, state });
    render();
    document.addEventListener("levelup:open-linked-routine", event => openSavedPlan({content,landing,planId:event.detail?.planId}), {signal:controller.signal});
    document.addEventListener("levelup:routine-saved", () => showLanding({ landing, render }), { signal: controller.signal });
    document.addEventListener("levelup:chatgpt-routines-synced", () => { if (landing.isConnected && !landing.hidden) render(); }, { signal: controller.signal });

    content.addEventListener("click", event => {
        const target = event.target;

        if (target.closest?.(".nav-btn")) {
            closeSheet();
            return;
        }

        if (target.closest?.("[data-schedule-start], #start-workout-plan")) {
            window.setTimeout(() => { landing.hidden = true; }, 0);
            return;
        }

        const detailBack = target.closest?.(".plan-detail-back");
        if (detailBack && !detailBack.classList.contains("exercise-guide-back")) {
            window.setTimeout(() => { if (landing.hidden) showLanding({ landing }); }, 70);
            return;
        }

        if (target.closest?.("#close-plan-builder-btn, #save-plan-btn, [data-smart-close], [data-routine-import-close]")) {
            window.setTimeout(() => { if (landing.hidden) showLanding({ landing, render }); }, 100);
        }
    }, { capture: true, signal: controller.signal });

    document.addEventListener("click", event => {
        if (event.target.closest?.(".nav-btn")) closeSheet();
    }, { signal: controller.signal });

    let pendingFrame = 0;
    const surfaceSelector = "#workout-plan-detail-screen,#standalone-exercise-library,#workout-session-logger,#plan-builder,[data-smart-build-wizard],[data-routine-import-wizard],.workout-schedule-shell";
    const observer = new MutationObserver(records => {
        if (!page.isConnected || pendingFrame) return;
        const relevant = records.some(record => {
            const target = record.target;
            if (record.type === "attributes") return target === page || target === landing || target.matches?.(surfaceSelector);
            if (target === page || target === sourceHome) return true;
            if (!landing.hidden) return false;
            return [...record.addedNodes,...record.removedNodes].some(node => node.nodeType === 1 && (node.matches?.(surfaceSelector) || node.querySelector?.(surfaceSelector)));
        });
        if (!relevant) return;
        pendingFrame = requestAnimationFrame(() => {
            pendingFrame = 0;
            if (!page.isConnected || controller.signal.aborted) return;
            mountSchedule({ page, sourceHome, landing });
            maybeRestoreLanding({ page, landing, render });
        });
    });
    observer.observe(page, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });
    controller.signal.addEventListener("abort", () => { observer.disconnect(); if (pendingFrame) cancelAnimationFrame(pendingFrame); }, {once:true});
    content.__workoutLandingObserver = observer;

    mountSchedule({ page, sourceHome, landing });
    return true;
}

function createInitialState() {
    const preferences = safePreferences();
    return {
        filters: {
            goal: normalizeGoal(preferences.primaryGoal),
            days: Number(preferences.days) || 4,
            level: normalizeLevel(preferences.experience),
            equipment: "Gym"
        },
        circuitsOnly: false,
        showAllPlans: false
    };
}

function renderLanding({ content, page, sourceHome, landing, state }) {
    const existingSchedule = landing.querySelector(".workout-schedule-shell");
    if (existingSchedule) sourceHome.prepend(existingSchedule);

    const matches = state.circuitsOnly ? circuitTemplates : filteredPlans(state.filters);
    ensureCircuitStyles();
    const recommended = selectRecommended(matches, state.filters, 5);
    const saved = readSavedPlans();
    const rows = buildWorkoutLibraryRows(saved, state.circuitsOnly ? circuitTemplates : (state.showAllPlans ? allCataloguePlans : matches), state.showAllPlans);


    landing.classList.remove("lu-series-open");
    landing.innerHTML = `
        <section class="workout-live-schedule-section" data-workout-live-schedule>
            <div class="workout-live-schedule-heading">
                <div><h2>This Week</h2><p>Your workout schedule at a glance.</p></div>
                <div class="workout-live-schedule-actions"></div>
            </div>
            <div class="workout-live-schedule-slot" data-workout-live-schedule-slot>
                <div class="workout-live-schedule-loading">Loading your schedule…</div>
            </div>
        </section>

        <header class="workout-live-hero">
            <div>
                <span class="workout-live-kicker">TRAINING</span>
                <h1>Workout Plans</h1>
                <p>Structured programs. Real progress.</p>
            </div>
            <button class="workout-live-new-plan" type="button" data-workout-live-new-plan>+ New Plan</button>
        </header>

        <div class="workout-live-filter-strip" aria-label="Program filters">
            ${allPlansButton(state.showAllPlans)}
            ${filterButton("goal", "Goal", state.filters.goal, targetIcon())}
            ${filterButton("days", "Days / week", `${state.filters.days} days`, calendarIcon())}
            ${filterButton("level", "Level", state.filters.level, barsIcon())}
            ${filterButton("equipment", "Equipment", state.filters.equipment, dumbbellIcon())}
            <button class="workout-live-filter${state.circuitsOnly ? " active" : ""}" type="button" data-workout-live-circuits><span class="workout-live-filter-icon">${circuitIcon()}</span><span><strong>Circuits</strong></span></button>
        </div>

        <section class="workout-live-section lu-explore-section" ${state.circuitsOnly ? "hidden" : ""}>
            <div class="workout-live-recommended lu-explore-discovery" aria-label="Explore workout plans">
                ${renderExploreShelves(recommended)}
            </div>
        </section>

        <section class="workout-live-section" data-workout-live-all-plans>
            <div class="workout-live-section-heading">
                <div>
                    <h2>${state.circuitsOnly ? "Circuits" : state.showAllPlans ? "All Workout Plans" : "All Programs"}</h2>
                    <p>${state.showAllPlans
                        ? `${allCataloguePlans.length} Level Up routines${saved.length ? ` · ${saved.length} saved plan${saved.length === 1 ? "" : "s"} shown first` : ""}`
                        : `${saved.length ? `${saved.length} saved plan${saved.length === 1 ? "" : "s"} shown first · ` : ""}${matches.length} matching programs`
                    }</p>
                </div>
                ${state.showAllPlans
                    ? '<button type="button" data-workout-live-show-matches>Show Matches</button>'
                    : '<button type="button" data-workout-live-see-all>See all</button>'
                }
            </div>
            <div class="workout-live-plan-list">
                ${rows.map((plan, index) => renderPlanRow(plan, index)).join("") || renderNoMatches()}
            </div>
        </section>
    `;

    queueLandingRatings(landing);
    bindLandingActions({ content, page, sourceHome, landing, state, render: () => renderLanding({ content, page, sourceHome, landing, state }) });
    installLiveDiscovery({landing, state, content});
    mountSchedule({ page, sourceHome, landing });
}

function bindLandingActions({ content, page, sourceHome, landing, state, render }) {
    landing.querySelector("[data-workout-live-circuits]")?.addEventListener("click", () => { state.circuitsOnly = true; state.showAllPlans = false; render(); });
    landing.querySelector("[data-workout-live-new-plan]")?.addEventListener("click", () => openNewPlanSheet({ content, landing }));

    landing.querySelectorAll("[data-workout-live-see-all]").forEach(button=>button.addEventListener("click", () => {
        state.circuitsOnly = false;
        state.showAllPlans = true;
        render();
        requestAnimationFrame(() => landing.querySelector("[data-workout-live-all-plans]")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }));

    landing.querySelector("[data-workout-live-show-matches]")?.addEventListener("click", () => {
        state.showAllPlans = false;
        render();
        requestAnimationFrame(() => landing.querySelector("[data-workout-live-all-plans]")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    });

    landing.querySelector("[data-workout-live-all-control]")?.addEventListener("click", () => {
        state.circuitsOnly = false;
        state.showAllPlans = true;
        render();
        requestAnimationFrame(() => landing.querySelector("[data-workout-live-all-plans]")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    });

    landing.querySelectorAll("[data-workout-live-filter]").forEach(button => {
        button.addEventListener("click", () => { state.circuitsOnly = false; openFilterSheet({ key: button.dataset.workoutLiveFilter, state, render }); });
    });

    landing.querySelectorAll("[data-workout-live-plan-card]").forEach(card => {
        const open = () => openCataloguePlan({ content, landing, planId: card.dataset.workoutLivePlanCard });
        card.addEventListener("click", open);
        card.addEventListener("keydown", event => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            open();
        });
    });

    landing.querySelectorAll("[data-workout-live-catalogue-plan]").forEach(button => {
        button.addEventListener("click", () => openCataloguePlan({ content, landing, planId: button.dataset.workoutLiveCataloguePlan }));
    });

    landing.querySelectorAll("[data-workout-live-saved-plan]").forEach(button => {
        button.addEventListener("click", () => openSavedPlan({ content, landing, planId: button.dataset.workoutLiveSavedPlan }));
    });
}


function renderExploreShelves(recommended) {
    const title = (heading, action="") => '<div class="workout-live-section-heading lu-explore-heading"><h2>'+escapeHtml(heading)+'</h2>'+action+'</div>';
    const card = (plan, index, rank=0) => {
        const artwork=getPlanArtwork(plan,index), days=Number(plan.daysPerWeek)||plan.days?.length||0;
        const minutes=plan.estimatedMinutes||plan.programDetails?.estimatedMinutes;
        const meta=[days?days+" days/wk":"",minutes?String(minutes).replace(/\s*min(?:utes)?$/i,"")+" min":""].filter(Boolean).join(" · ");
        return '<button type="button" class="lu-explore-card'+(rank?' lu-explore-ranked-card':'')+'" data-workout-live-plan-card="'+escapeHtml(plan.id)+'" aria-label="'+escapeHtml((rank?"Rank "+rank+": ":"")+plan.name)+'">'+(rank?'<span class="lu-explore-rank" aria-hidden="true">'+rank+'</span>':'')+'<div class="lu-explore-art"><img src="'+escapeHtml(artwork.src)+'" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'assets/program-covers/custom/custom-01.webp\'">'+programTierBadge(plan)+'</div><strong>'+escapeHtml(plan.name)+'</strong>'+(meta?'<small>'+escapeHtml(meta)+'</small>':'')+'</button>';
    };
    const groups=new Map();
    for(const plan of allCataloguePlans){
        const name=seriesForPlan(plan);
        if(!name)continue;
        if(!groups.has(name))groups.set(name,[]);
        groups.get(name).push(plan);
    }
    const preferred=["Strength Series","Hybrid Athlete Series","Parenthood Strength","Abs & Core Series","Superhero Series","The Booty Series"];
    const series=preferred.filter(name=>groups.has(name)).map(name=>{
        const plans=groups.get(name),art=getPlanArtwork(plans[0],0);
        return '<button type="button" class="lu-explore-series-card" data-explore-series="'+escapeHtml(name)+'"><img src="'+escapeHtml(art.src)+'" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'assets/program-covers/custom/custom-01.webp\'"><span><strong>'+escapeHtml(name)+'</strong><small>'+plans.length+' programs</small></span></button>';
    }).join("")+renderHotelSeriesCard();
    const shelf=(heading,filter,plans)=>plans.length?'<div class="lu-explore-shelf">'+title(heading,'<button type="button" data-explore-shelf="'+filter+'">See all</button>')+'<div class="lu-explore-rail">'+plans.slice(0,6).map((plan,i)=>card(plan,i)).join("")+'</div></div>':"";
    const short=allCataloguePlans.filter(plan=>{
        const range=String(plan.durationMinutes||plan.estimatedMinutes||plan.minutes||"").match(/\d+/g)?.map(Number)||[];
        return range.length&&range.reduce((a,b)=>a+b,0)/range.length<=30;
    });
    const strength=allCataloguePlans.filter(plan=>/strength|hypertrophy|powerlift|powerbuild/i.test(String(plan.trainingType||"")));
    const home=allCataloguePlans.filter(plan=>matchesEquipment(plan,"Dumbbells")||isBodyweightPlan(plan,id=>exerciseMap.get(id)));
    return (recommended.length?'<div class="lu-explore-featured">'+title("Recommended for You")+'<div class="lu-explore-hero">'+renderRecommendedCard(recommended[0],0)+'</div></div><div class="lu-explore-shelf">'+title("Top "+recommended.length+" for You",'<button type="button" data-workout-live-see-all>See all</button>')+'<div class="lu-explore-rail lu-explore-ranked-rail">'+recommended.map((plan,i)=>card(plan,i,i+1)).join("")+'</div></div>':renderNoMatches())+
        (series?'<div class="lu-explore-shelf">'+title("Explore by Series",'<button type="button" data-explore-series="">See all</button>')+'<div class="lu-explore-series-grid">'+series+'</div></div>':"")+
        renderHotelStandaloneShelf()+shelf("Short Workouts","short",short)+shelf("Strength & Hypertrophy","strength",strength)+shelf("Home Workouts","home",home);
}

function renderRecommendedCard(plan, index) {
    const signature = String(plan.id).startsWith("signature-");
    const stats = planStats(plan);
    const artwork = getPlanArtwork(plan, index);
    const thumbnail = routineVideoThumbnail(plan);
    const badge = signature ? "" : index === 0 ? "BEST MATCH" : "FOR YOU";
    return `
        <article class="workout-live-program-card${signature ? " signature-program-card" : ""}" data-workout-live-plan-card="${escapeHtml(plan.id)}" data-art-family="${escapeHtml(artwork.family)}" tabindex="0" role="button" aria-label="Open ${escapeHtml(plan.name)}">
            <img src="${escapeHtml(artwork.src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/program-covers/custom/custom-01.webp'">
            <div class="workout-live-program-shade"></div>
            ${badge ? `<span class="workout-live-program-badge">${badge}</span>` : ""}
            ${programTierBadge(plan)}
            <div class="workout-live-program-copy">
                <h3>${escapeHtml(plan.name)}</h3><span class="lu-program-social">${ratingSlot(plan)}${usageSlot(plan)}</span>
                <p>${signature ? escapeHtml(String(plan.durationWeeks)+"-week signature program") : escapeHtml(shortDescription(plan.description))}</p>
                <div class="workout-live-program-meta">
                    <span>${calendarIcon()} ${stats.days} days/week</span>
                    <span>${barsIcon()} ${escapeHtml(shortLevel(plan.level))}</span>
                </div>
            </div>
        </article>
    `;
}

function programMetaChip(icon, value) {
 return '<b>'+icon+'<span>'+escapeHtml(value)+'</span></b>';
}
function programMetaChips(plan) {
 const details=plan.programDetails||{};
 const days=Number(plan.daysPerWeek)||Number(details.daysPerWeek)||plan.days?.length||0;
 const level=plan.level||plan.difficulty||plan.experience||details.level||details.difficulty||details.experience;
 const minutes=plan.estimatedMinutes||details.estimatedMinutes;
 const clock=svg('<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>');
 const cardio=plan.days?.some(day=>day.exercises?.some(ex=>ex.cardioTarget?.durationMinutes || exerciseMap.get(ex.id)?.muscleGroup==="Cardio")) || /cardio|hybrid/i.test(String(plan.trainingType||"")+" "+String(details.focus||""));
 const chips=[[calendarIcon(),days>0?days+" days/wk":""],[clock,minutes?String(minutes).replace(/\s*(?:min(?:utes)?)$/i,"")+" min":""],[barsIcon(),shortLevel(level)],[targetIcon(),cardio?"Cardio":""]];
 return chips.filter(([,label])=>label).map(([icon,label])=>programMetaChip(icon,label)).join("");
}
function programStyleTags(plan) {
 const d=plan.programDetails||{};
 const tags=[plan.trainingType||d.focus,plan.equipment||d.equipment].flat().filter(x=>typeof x==="string"&&x.trim());
 return [...new Set(tags)].map(x=>programMetaChip(targetIcon(),x)).join("");
}
export function renderPlanRow(plan, index=0) {
    if (!plan.communityProgram && plan.trainingContext === "circuit") return renderCircuitLibraryRow(plan);
    const stats = planStats(plan);
    const isSaved = Boolean(plan.isSavedPlan);
    const artwork = getPlanArtwork(plan, index + 9);
    const thumbnail = routineVideoThumbnail(plan);
    const next = plan.days?.[0]?.name?.replace(/^Day\s*\d+\s*[-–:]?\s*/i, "") || "Workout A";
    const attr = plan.communityProgram ? "data-community-program" : isSaved ? "data-workout-live-saved-plan" : "data-workout-live-catalogue-plan";
    return `
        <article class="workout-live-plan-row${isSaved ? " is-saved" : ""}" data-art-family="${escapeHtml(artwork.family)}">
            ${plan.communityProgram || (isSaved && !plan.sourceTemplateId) ? "" : programTierBadge(plan)}
            <div class="workout-live-row-main lu-program-row-main" role="button" tabindex="0" ${attr}="${escapeHtml(plan.id)}" aria-label="Open ${escapeHtml(plan.name || "Workout Plan")}">
                ${ratedArtwork(plan,`<img src="${escapeHtml(artwork.src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/program-covers/custom/custom-01.webp'">`)}
                <span class="workout-live-row-copy">
                    <small>${isSaved ? "YOUR PLAN" : escapeHtml(plan.sourceLabel || "LEVEL UP")}</small>
                    <strong>${escapeHtml(plan.name || "Workout Plan")}</strong>${renderRoutineSourceLabel(plan)}
                    <em>${escapeHtml(shortDescription(plan.description || "Your saved workout plan."))}</em>
                    <span class="workout-live-row-meta lu-fixed-tags" role="group" aria-label="Training style">${programStyleTags(plan)}</span>
                    <span class="workout-live-row-meta lu-fixed-meta" role="group" aria-label="Program information">
                        ${programMetaChips(plan)}
                        
                        ${isSaved?programMetaChip(documentIcon(),'Next: '+next):""}
                    </span>
                    <span class="lu-program-social">${ratingSlot(plan)}${usageSlot(plan)}</span>
                </span>
            </div>
            <button class="workout-live-row-action" type="button" ${attr}="${escapeHtml(plan.id)}">${isSaved ? "Open" : "View"}</button>
        </article>
    `;
}

function allPlansButton(active) {
    return `
        <button class="workout-live-filter is-all${active ? " active" : ""}" type="button" data-workout-live-all-control>
            <span class="workout-live-filter-icon">${gridIcon()}</span>
            <span><small>Browse</small><strong>All Plans</strong></span>
            <i>›</i>
        </button>
    `;
}

function filterButton(key, label, value, icon) {
    return `
        <button class="workout-live-filter" type="button" data-workout-live-filter="${key}">
            <span class="workout-live-filter-icon">${icon}</span>
            <span><small>${label}</small><strong>${escapeHtml(value)}</strong></span>
            <i>⌄</i>
        </button>
    `;
}

function openFilterSheet({ key, state, render }) {
    const options = {
        goal: ["Hypertrophy", "Strength", "Hybrid", "Cardio", "Any goal"],
        days: [2, 3, 4, 5, 6],
        level: ["Beginner", "Intermediate", "Advanced", "Any level"],
        equipment: ["Gym", "Dumbbells", "Barbell", "Machines & Cables", "Bodyweight"]
    }[key] || [];
    const current = state.filters[key];

    openSheet({
        eyebrow: "PROGRAM FILTER",
        title: ({ goal: "Training goal", days: "Days per week", level: "Experience level", equipment: "Equipment" })[key] || "Filter",
        body: `<div class="workout-live-sheet-options">${options.map(option => {
            const value = String(option);
            const selected = value === String(current);
            return `<button type="button" data-workout-live-filter-value="${escapeHtml(value)}" class="${selected ? "selected" : ""}"><span>${escapeHtml(value)}</span><b>${selected ? "✓" : ""}</b></button>`;
        }).join("")}</div>`,
        onReady(sheet) {
            sheet.querySelectorAll("[data-workout-live-filter-value]").forEach(button => {
                button.addEventListener("click", () => {
                    state.filters[key] = key === "days" ? Number(button.dataset.workoutLiveFilterValue) : button.dataset.workoutLiveFilterValue;
                    state.showAllPlans = false;
                    closeSheet();
                    render();
                });
            });
        }
    });
}

function openNewPlanSheet({ content, landing }) {
    openSheet({
        eyebrow: "NEW PLAN",
        title: "How do you want to build it?",
        body: `
            <div class="workout-live-action-list">
                ${actionRow("smart", "Smart Build", "Build a personalized program from your goals, schedule, equipment and priorities.", sparkIcon())}
                ${actionRow("manual", "Create Manually", "Choose your own training days, exercises, sets and rep targets.", pencilIcon())}
                ${actionRow("import", "Import Routine", "Paste an existing routine from Notes, Reddit, ChatGPT or anywhere else.", importIcon())}
            </div>
        `,
        onReady(sheet) {
            sheet.querySelectorAll("[data-workout-live-create-action]").forEach(button => {
                button.addEventListener("click", () => {
                    closeSheet();
                    launchExistingFlow({ content, landing, action: button.dataset.workoutLiveCreateAction });
                });
            });
        }
    });
}

function actionRow(action, title, copy, icon) {
    return `
        <button type="button" class="workout-live-action-row" data-workout-live-create-action="${action}">
            <span class="workout-live-action-icon">${icon}</span>
            <span><strong>${title}${routineLockLabel(action)}</strong><small>${copy}</small></span>
            <i>›</i>
        </button>
    `;
}

function launchExistingFlow({ content, landing, action }) {
    if (showRoutineLock(action)) return;
    if (action === "smart") {
        landing.hidden = true;
        document.dispatchEvent(new CustomEvent("levelup:navigate", { detail: { page: "program-builder" } }));
        return;
    }

    const selector = {
        manual: "#new-plan-btn",
        import: "[data-routine-import-open]"
    }[action];

    const button = selector ? content.querySelector(selector) : null;
    if (!button) {
        showToast("That option is still loading. Try again.");
        return;
    }

    landing.hidden = true;
    button.click();

    waitForCreationSurface(content).then(surface => {
        if (surface) surface.scrollIntoView({ behavior: "smooth", block: "start" });
        else if (!content.querySelector("#workout-plan-detail-screen, #workout-session-logger")) {
            landing.hidden = false;
            showToast("That option could not open. Please try again.");
        }
    });
}

function waitForCreationSurface(content, timeout = 900) {
    return new Promise(resolve => {
        const selector = "#plan-builder:not([hidden]), [data-smart-build-wizard]:not([hidden]), [data-routine-import-wizard]:not([hidden])";
        const startedAt = performance.now();
        const check = () => {
            const surface = content.querySelector(selector);
            if (surface || performance.now() - startedAt >= timeout) resolve(surface || null);
            else requestAnimationFrame(check);
        };
        check();
    });
}

function openCataloguePlan({ content, landing, planId }) {
    if (openCircuitTemplate(planId, landing)) return;
    const card = content.querySelector(`.catalogue-plan-card[data-plan-id="${cssEscape(planId)}"]`);
    if (!card) {
        showToast("That plan could not be opened.");
        return;
    }
    landing.__planReturnScroll = document.getElementById("app")?.scrollTop || window.scrollY;
    // Keep the source visible until the detail has mounted. Hiding it first
    // collapses the document and visibly jumps to the top of the list.
    card.click();
    if (content.querySelector("#workout-plan-detail-screen")) landing.hidden = true;
    else delete landing.__planReturnScroll;
    verifyDestination(landing);
}

function openSavedPlan({ content, landing, planId }) {
    const saved = readSavedPlans().find(plan => String(plan.id) === String(planId));
    if (saved?.trainingContext === 'circuit' && openCircuitTemplate(planId, landing, saved)) return;
    landing.__planReturnScroll = document.getElementById("app")?.scrollTop || window.scrollY;
    if (!openSavedPlanDetails(planId)) { delete landing.__planReturnScroll; showToast("That saved plan could not be opened."); return; }
    landing.hidden = true;

}

function verifyDestination(landing) {
    window.setTimeout(() => {
        const page = landing.closest(".workout-page");
        const hasDestination = page?.querySelector("#workout-plan-detail-screen, #plan-builder:not([hidden]), #workout-session-logger");
        if (!hasDestination) {
            landing.hidden = false;
            showToast("That plan could not be opened. Please try again.");
        }
    }, 80);
}

function mountSchedule({ page, sourceHome, landing }) {
    const slot = landing.querySelector("[data-workout-live-schedule-slot]");
    if (!slot) return;

    const shell = page.querySelector(".workout-schedule-shell");
    if (!shell) return;

    slot.querySelector(".workout-live-schedule-loading")?.remove();
    if (shell.parentElement !== slot) slot.appendChild(shell);
    shapeSchedule(shell);
}

function shapeSchedule(shell) {
    if (!shell.classList.contains("schedule-banner")) return;

    const top = shell.querySelector(".schedule-banner-top");
    const actions = shell.querySelector(".schedule-banner-actions");
    if (top && actions && !shell.querySelector(".workout-live-today-card")) {
        const todayCard = document.createElement("div");
        todayCard.className = "workout-live-today-card";
        const editor = shell.querySelector(".schedule-editor");
        shell.insertBefore(todayCard, editor || null);
        todayCard.append(top, actions);
    }

    const eyebrow = shell.querySelector(".workout-live-today-card .eyebrow");
    if (eyebrow && eyebrow.textContent.trim() !== "TODAY") eyebrow.textContent = "TODAY";
}

function maybeRestoreLanding({ page, landing, render }) {
    if (!landing.hidden) return;
    if (page.querySelector("#standalone-exercise-library")) return;
    if (page.classList.contains("showing-plan-details")) return;
    if (page.querySelector("#workout-session-logger")) return;

    const activeSurface = [
        page.querySelector("#plan-builder"),
        page.querySelector("[data-smart-build-wizard]"),
        page.querySelector("[data-routine-import-wizard]")
    ].some(element => element && !element.hidden);

    if (!activeSurface) showLanding({ landing });
}

const queuedLandingRatings = new WeakSet();
function queueLandingRatings(landing) {
    if (queuedLandingRatings.has(landing)) return;
    queuedLandingRatings.add(landing);
    const run = () => { queuedLandingRatings.delete(landing); if (landing.isConnected && !landing.hidden) hydrateRatings(landing); };
    if (typeof requestIdleCallback === "function") requestIdleCallback(run, { timeout: 2000 });
    else setTimeout(run, 250);
}

function showLanding({ landing, render }) {
    queueLandingRatings(landing);
    if (!landing.isConnected) return;
    render?.();
    landing.hidden = false;
    window.scrollTo({ top: 0, behavior: "auto" });
}

function filteredPlans(filters) {
    return allCataloguePlans.filter(plan => {
        if (plan.trainingContext === "circuit") return false;
        const type = String(plan.trainingType || "Hypertrophy").toLowerCase();
        const goalMatch = filters.goal === "Any goal"
            || (filters.goal === "Hypertrophy" && type.includes("hypertrophy"))
            || (filters.goal === "Strength" && type.includes("strength"))
            || (filters.goal === "Hybrid" && type.includes("hybrid"))
            || (filters.goal === "Cardio" && type.includes("cardio"));
        const daysMatch = !filters.days || Number(plan.daysPerWeek || plan.days?.length) === Number(filters.days);
        const levelText = String(plan.level || "").toLowerCase();
        const levelMatch = filters.level === "Any level" || levelText.includes(String(filters.level).toLowerCase());
        return goalMatch && daysMatch && levelMatch && matchesEquipment(plan, filters.equipment);
    });
}

function matchesEquipment(plan, equipment) {
    if (!equipment || equipment === "Gym") return true;
    const values = new Set((plan.days || []).flatMap(day => (day.exercises || []).map(item => String(exerciseMap.get(item.id)?.equipment || ""))));
    if (equipment === "Dumbbells") return [...values].every(value => !value || /dumbbell|bodyweight/i.test(value));
    if (equipment === "Barbell") return [...values].some(value => /barbell/i.test(value));
    if (equipment === "Machines & Cables") return [...values].some(value => /machine|cable/i.test(value));
    if (equipment === "Bodyweight") return isBodyweightPlan(plan, id => exerciseMap.get(id));
    return true;
}

const recommendationEngine=createRecommendationEngine({exerciseFor:id=>exerciseMap.get(id),seriesFor:seriesForPlan,tierFor:programTier});
function recommendationProfile(filters){
 const prefs=safePreferences();let sex="";try{sex=getNutritionProfile()?.sex||""}catch{}
 return {...prefs,sex,goal:filters.goal,days:filters.days,level:filters.level,freeUser:isSimulatedLocked(),savedIds:readSavedPlans().map(p=>p.sourceTemplateId||p.id)};
}
let recommendationCache={key:"",plans:null};
function selectRecommended(plans,filters,count){
 const profile=recommendationProfile(filters);
 const key=JSON.stringify([profile, count, plans.map(p=>p.id)]);
 if(recommendationCache.key===key)return recommendationCache.plans;
 const pool=plans===circuitTemplates?plans:allCataloguePlans.filter(p=>p.trainingContext!=="circuit");
 const ranked=recommendationEngine.rank(pool,profile,count);
 recommendationCache={key,plans:ranked};return ranked;
}
function recommendationScore(plan,filters){return recommendationEngine.score(plan,recommendationProfile(filters));}

function planStats(plan) {
    const days = Array.isArray(plan.days) ? plan.days : [];
    return {
        days: Number(plan.daysPerWeek) || days.length || 1,
        exercises: days.reduce((sum, day) => sum + (day.exercises?.length || 0), 0)
    };
}

function readSavedPlans() {
    try {
        const value = JSON.parse(localStorage.getItem(PLAN_KEY) || "[]");
        return Array.isArray(value) ? value.filter(plan => plan?.id && Array.isArray(plan.days)) : [];
    }
    catch {
        return [];
    }
}

function safePreferences() {
    try { return getTrainingPreferences() || {}; }
    catch { return {}; }
}

function normalizeGoal(value) {
    return value === "track_training" ? "Any goal" : value === "build_strength" ? "Strength" : "Hypertrophy";
}

function normalizeLevel(value) {
    return ({ new: "Beginner", intermediate: "Intermediate", experienced: "Intermediate", advanced: "Advanced" })[value] || "Intermediate";
}

function shortLevel(value) {
    const text = String(value || "All levels");
    return text.includes("/") ? text.split("/")[0].trim() : text;
}

function shortDescription(value) {
    const text = String(value || "A structured Level Up training plan.").replace(/\s+/g, " ").trim();
    return text.length > 78 ? `${text.slice(0, 75).trim()}…` : text;
}

function renderNoMatches() {
    return `<div class="workout-live-empty"><strong>No exact matches</strong><span>Change a filter above or tap All Plans.</span></div>`;
}

function openSheet({ eyebrow, title, body, onReady }) {
    closeSheet();
    const overlay = document.createElement("div");
    overlay.className = "workout-live-sheet-overlay";
    overlay.dataset.workoutLiveSheet = "";
    overlay.innerHTML = `
        <button class="workout-live-sheet-scrim" type="button" aria-label="Close"></button>
        <section class="workout-live-sheet" role="dialog" aria-modal="true">
            <div class="workout-live-sheet-grabber"></div>
            <div class="workout-live-sheet-head">
                <div><span>${escapeHtml(eyebrow)}</span><h2>${escapeHtml(title)}</h2></div>
                <button type="button" data-workout-live-sheet-close>Done</button>
            </div>
            ${body}
        </section>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector(".workout-live-sheet-scrim")?.addEventListener("click", closeSheet);
    overlay.querySelector("[data-workout-live-sheet-close]")?.addEventListener("click", closeSheet);
    onReady?.(overlay.querySelector(".workout-live-sheet"));
}

function closeSheet() {
    document.querySelector("[data-workout-live-sheet]")?.remove();
}

function showToast(message) {
    let toast = document.querySelector(".workout-live-toast");
    if (!toast) {
        toast = document.createElement("div");
        toast.className = "workout-live-toast";
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    window.setTimeout(() => toast?.classList.remove("show"), 2600);
}

function ensureStylesheet() {
    if (document.getElementById(STYLE_ID)) return;
    const link = document.createElement("link");
    link.id = STYLE_ID;
    link.rel = "stylesheet";
    link.href = STYLE_HREF;
    document.head.appendChild(link);
}

function cssEscape(value) {
    return globalThis.CSS?.escape ? CSS.escape(String(value)) : String(value).replace(/["\\]/g, "\\$&");
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character]));
}

function svg(path) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}
function targetIcon() { return svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v3M20 12h-3"/>'); }
function calendarIcon() { return svg('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 9h16"/>'); }
function barsIcon() { return svg('<path d="M5 19v-5M12 19V9M19 19V4"/>'); }
function dumbbellIcon() { return svg('<path d="M3 9v6M6 7v10M6 12h12M18 7v10M21 9v6"/>'); }
function documentIcon() { return svg('<path d="M7 3h7l4 4v14H7V3Z"/><path d="M14 3v5h5M10 12h5M10 16h5"/>'); }
function gridIcon() { return svg('<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>'); }
function sparkIcon() { return svg('<path d="m12 3 1.4 4.5L18 9l-4.6 1.5L12 15l-1.4-4.5L6 9l4.6-1.5L12 3Z"/><path d="m19 15 .6 1.8 1.8.6-1.8.6L19 20l-.6-2-1.8-.6 1.8-.6L19 15Z"/>'); }
function pencilIcon() { return svg('<path d="m4 20 4-1 11-11-3-3L5 16l-1 4Z"/><path d="m14.5 6.5 3 3"/>'); }
function importIcon() { return svg('<path d="M12 3v12M8 7l4-4 4 4M5 13v6h14v-6"/>'); }

function circuitIcon() { return svg('<path d="M4 15a8 8 0 1 1 15-6"/><path d="M19 4v5h-5"/>'); }


function installLiveDiscovery({landing,state,content}) {
    const strip=landing.querySelector(".workout-live-filter-strip");
    const section=landing.querySelector("[data-workout-live-all-plans]");
    if(!strip||!section)return;
    const controls=document.createElement("div");
    controls.className="workout-live-discovery";
    controls.innerHTML=`<style>
    .lu-discovery-library-tabs{display:flex;gap:16px;margin:12px 0 10px;border-bottom:1px solid var(--line)}
    .lu-discovery-library-tabs button{flex:1;min-height:44px;padding:4px 0 9px;background:none;border:0;border-bottom:3px solid transparent;color:var(--muted);font:inherit;font-size:13px;font-weight:750;white-space:nowrap}
    .lu-discovery-library-tabs button[aria-selected=true]{color:var(--heading,var(--text));border-bottom-color:var(--accent,var(--text))}
    .workout-live-discovery [hidden],.lu-community-inline[hidden]{display:none!important}
    .lu-community-selected .workout-live-library-explore>.workout-live-section,.lu-community-selected .workout-live-library-explore>.workout-live-filter-strip{display:none!important}
    .workout-live-discovery [data-open-series]:not([hidden]){min-height:36px!important;width:auto!important;display:inline-flex!important;padding:5px 10px!important;margin:6px 0!important;gap:7px!important}.workout-live-discovery [data-open-series] small{display:none!important}
    .workout-live-discovery{margin:10px 0}.discovery-search-row{display:flex;align-items:center;gap:8px}
    .workout-live-discovery label{flex:1;min-width:0;display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:12px;padding:0 11px;background:var(--card,var(--surface));color:var(--muted)}
    .workout-live-discovery input{flex:1;width:0;min-width:0;background:transparent;border:0;color:var(--text);font-size:16px;min-height:46px;padding:0;outline:none}
    .workout-live-discovery label:focus-within{border-color:var(--accent,var(--red))}
    .discovery-filter-button{position:relative;flex:0 0 46px;height:46px;display:grid;place-items:center;border:1px solid var(--line);border-radius:12px;background:var(--card,var(--surface));color:var(--text)}
    .discovery-filter-button b{position:absolute;top:-5px;right:-5px;background:var(--accent,var(--red));color:var(--accent-contrast,#fff);border-radius:99px;min-width:17px;padding:2px 4px;font-size:10px}
    .discovery-active-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:8px 0 0}
    .discovery-tier-tabs{display:flex;gap:6px;margin-top:9px}.discovery-tier-tabs button{flex:1;min-height:36px;border:1px solid var(--line);border-radius:8px;background:var(--card,var(--surface));color:var(--text);font:inherit;font-size:12px;font-weight:650}.discovery-tier-tabs button[aria-pressed=true]{border-color:var(--accent,var(--red));background:color-mix(in srgb,var(--accent,var(--red)) 15%,var(--card,var(--surface)))}
    .discovery-active-chips:empty{display:none}.discovery-active-chips button,.discovery-filter-options button{border:1px solid var(--line);background:var(--card,var(--surface));color:var(--text);border-radius:8px;padding:9px 12px;font:inherit;font-size:12px}
    .discovery-active-chips button{white-space:nowrap;flex:none;background:color-mix(in srgb,var(--accent,var(--red)) 17%,var(--card,var(--surface)))}
    .workout-live-discovery~.workout-live-filter-strip{display:none!important}
    .workout-live-search-results[hidden]{display:none!important}
    .workout-live-discovery-active .lu-explore-section,.workout-live-discovery-active [data-workout-live-all-plans]{display:none!important}
    .workout-live-search-results .workout-live-row-copy em{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    .workout-live-search-results .workout-live-row-main img,.circuit-library-row .circuit-program-cover{object-fit:contain;background:var(--card,var(--surface))}
    .workout-live-sheet.discovery-filter-sheet{display:flex;flex-direction:column;max-height:90dvh;height:90dvh;padding-bottom:0;overflow:hidden}
    .discovery-filter-sheet .discovery-filter-scroll{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 2px 18px}
    .discovery-filter-group{margin:0 0 21px}.discovery-filter-group h3{font-size:14px;margin:0 0 9px;color:var(--text)}
    .discovery-filter-options{display:flex;flex-wrap:wrap;gap:7px}
    .discovery-filter-options button[aria-pressed=true]{background:color-mix(in srgb,var(--accent,var(--red)) 22%,var(--card,var(--surface)));border-color:var(--accent,var(--red));color:var(--text);font-weight:700}
    .discovery-filter-clear{border:0;background:transparent;color:var(--text);text-decoration:underline;font-size:13px;padding:6px 0}
    .discovery-filter-footer{flex:none;padding:12px 0 max(16px,env(safe-area-inset-bottom));border-top:1px solid var(--line)}
    .discovery-filter-footer button{width:100%;min-height:48px}
    </style><div class="discovery-search-row"><label><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input type="search" placeholder="Search programs, workouts or exercises" aria-label="Search programs, workouts or exercises"></label><button class="discovery-filter-button" type="button" aria-label="Program filters" aria-haspopup="dialog"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M6 12h12M10 18h4"/><circle cx="8" cy="6" r="2" fill="var(--card,var(--surface))"/><circle cx="15" cy="12" r="2" fill="var(--card,var(--surface))"/></svg><b hidden></b></button></div><div class="discovery-tier-tabs" role="group" aria-label="Program membership tier"><button type="button" data-tier="all" aria-pressed="true">All Programs</button><button type="button" data-tier="free" aria-pressed="false">Free</button><button type="button" data-tier="pro" aria-pressed="false">Pro</button></div><button class="lu-series-entry" type="button" data-open-series><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="5" width="5" height="15" rx="1"/><rect x="9" y="3" width="5" height="17" rx="1"/><path d="m16 6 4-1 3 14-4 1Z"/></svg><span><strong>Browse Series</strong><small>Explore program collections</small></span><span aria-hidden="true">›</span></button><div class="discovery-active-chips"></div>`;
    const libraryTabs=document.createElement("div");libraryTabs.className="lu-discovery-library-tabs";libraryTabs.setAttribute("role","tablist");libraryTabs.innerHTML='<button type="button" role="tab" data-source="official" aria-selected="true">Level Up Programs</button><button type="button" role="tab" data-source="community" aria-selected="false">Community Programs</button>';controls.querySelector(".discovery-search-row").after(libraryTabs);
    const communityPanel=document.createElement("section");communityPanel.className="lu-community-inline";communityPanel.hidden=true;
    const communityBody=document.createElement("div");communityPanel.append(communityBody);
    controls.append(communityPanel);
    let loadCommunity=null,communityTimer;
    const officialControls=[controls.querySelector(".discovery-tier-tabs"),controls.querySelector("[data-open-series]"),controls.querySelector(".discovery-active-chips"),controls.querySelector(".discovery-filter-button")];
    async function showCommunity(){
        communityBody.textContent="Loading community programs…";
        try{const mod=await import("./community-programs.js");if(!communityPanel.isConnected||communityPanel.hidden)return;loadCommunity ||= mod.mountCommunityPrograms(communityBody,()=>input.value);await loadCommunity();}catch(e){communityBody.textContent="Could not load community programs. Select Community to retry.";}
    }
    function selectSource(source){
        const community=source==="community";state.discoverySource=source;
        landing.classList.toggle("lu-community-selected",community);
        libraryTabs.querySelectorAll("button").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.source===source)));
        officialControls.forEach(el=>{if(el)el.hidden=community;});
        communityPanel.hidden=!community;
        input.placeholder=community?"Search community programs or creators":"Search programs, workouts or exercises";
        if(community){input.value=state.communityQuery||"";showCommunity();}else{clearTimeout(communityTimer);input.value=state.discoveryQuery||"";update();}
    }
    libraryTabs.addEventListener("click",event=>{const b=event.target.closest("[data-source]");if(b)selectSource(b.dataset.source);});
    strip.insertAdjacentElement("beforebegin",controls);
    const results=document.createElement("section");
    results.className="workout-live-search-results workout-live-section";
    results.hidden=true;
    controls.insertAdjacentElement("afterend",results);
    const openSeries=initialSeries=>openSeriesBrowser({landing,plans:allCataloguePlans,getArtwork:getPlanArtwork,renderRow:renderPlanRow,openPlan:planId=>openCataloguePlan({content,landing,planId}),hydrate:hydrateRatings,escape:escapeHtml,programTier,initialQuery:"",initialSeries});
    controls.querySelector("[data-open-series]").addEventListener("click",()=>openSeries(""));
    landing.querySelectorAll("[data-explore-series]").forEach(button=>button.addEventListener("click",()=>openSeries(button.dataset.exploreSeries)));
    landing.querySelectorAll("[data-hotel-workout-shortcut]").forEach(button=>button.addEventListener("click",()=>openHotelTravelCollection(landing,{initialWorkoutId:button.dataset.hotelWorkoutShortcut,returnFocus:button})));
    const input=controls.querySelector("input");
    input.value=state.discoveryQuery||"";
    const groups=[
        ["sort","Sort By",["Recommended","Name A–Z","Name Z–A","Shortest session"]],
        ["category","Category",["Hypertrophy","Strength","Glutes","Hybrid","Cardio","Circuits","Bodyweight","Standalone Workouts","Celebrity & Movie","Bodybuilding"]],
        ["equipment","Equipment",["Full Gym","Dumbbells Only","Barbell","Machines & Cables","Bodyweight"]],
        ["level","Difficulty Level",["Beginner","Intermediate","Advanced"]],
        ["days","Days per Week",["1","2","3","4","5","6","7"]],
        ["duration","Session Duration",["Up to 30 min","31–45 min","46–60 min","Over 60 min"]]
    ];
    const defaults=()=>({sort:"Recommended",category:[],equipment:[],level:[],days:[],duration:[]});
    state.discoveryFilters ||= defaults();
    state.discoveryTier ||= "all";
    const getIndex=()=>discoverySearchIndex ||= [...allCataloguePlans,...hotelTravelWorkouts].map(plan=>{
        const exercises=(plan.days||[]).flatMap(day=>(day.exercises||[]).map(item=>{const ex=exerciseMap.get(item.id||item.exerciseId);return [item.name,ex?.name,ex?.muscleGroup].filter(Boolean).join(" ");}));
        const title=[plan.name,plan.description,plan.trainingType,plan.level,plan.sourceLabel,plan.catalogueCategory,plan.collection,plan.category,seriesForPlan(plan)].filter(Boolean).join(" ").toLowerCase();
        const minutes=String(plan.durationMinutes||plan.estimatedMinutes||"").match(/\d+/g)?.map(Number)||[];
        return {plan,title,minutes:minutes.length?minutes.reduce((a,b)=>a+b,0)/minutes.length:0,haystack:[title,plan.equipment,plan.equipmentLabel,...exercises].filter(Boolean).join(" ").toLowerCase()};
    });
    const countFilters=f=>groups.slice(1).reduce((n,[key])=>n+f[key].length,0)+(f.sort!=="Recommended"?1:0);
    function categoryMatch(row,value){
        const {plan,title}=row;
        switch(value){
            case "Standalone Workouts":return Boolean(plan.hotelTravel);
            case "Circuits":return plan.trainingContext==="circuit" || plan.days?.some(day=>day.trainingContext==="circuit");
            case "Cardio":return plan.days?.some(day=>day.exercises?.some(ex=>ex.cardioTarget?.durationMinutes || exerciseMap.get(ex.id)?.muscleGroup==="Cardio")) || /cardio/.test(title);
            case "Glutes":return /glute|booty/.test(title);
            case "Strength":return /strength|powerlifting|powerbuild|5x5/.test(title);
            case "Bodyweight":return isBodyweightPlan(plan,id=>exerciseMap.get(id));
            case "Celebrity & Movie":return /celebrity|movie|inspired|cinematic/.test(title)||celebrityWorkoutPlans.some(p=>p.id===plan.id)||celebrityExpansionPlans.some(p=>p.id===plan.id);
            case "Bodybuilding":return /bodybuild|olympia/.test(title)||bodybuilderWorkoutPlans.some(p=>p.id===plan.id);
            default:return String(plan.trainingType||"").toLowerCase().includes(value.toLowerCase());
        }
    }
    function equipmentMatch(plan,value){
        if(plan.hotelTravel){if(value==="Dumbbells Only")return /Dumbbells/i.test(plan.equipmentLabel)&&!/treadmill/i.test(plan.equipmentLabel);if(value==="Bodyweight")return plan.equipmentLabel==="Bodyweight only";return false;}
        if(value==="Full Gym")return plan.trainingContext!=="circuit"? !isBodyweightPlan(plan,id=>exerciseMap.get(id)) : /gym|machine|barbell/i.test(plan.equipment||"");
        return matchesEquipment(plan,value==="Dumbbells Only"?"Dumbbells":value);
    }
    function durationMatch(minutes,value){
        if(!minutes)return false;
        return value==="Up to 30 min"?minutes<=30:value==="31–45 min"?minutes>30&&minutes<=45:value==="46–60 min"?minutes>45&&minutes<=60:minutes>60;
    }
    function find(f){
        const terms=input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
        const any=(values,predicate)=>!values.length||values.some(predicate);
        const found=getIndex().filter(row=>(state.discoveryTier==="all"||programTier(row.plan)===state.discoveryTier)&&terms.every(term=>row.haystack.includes(term))&&any(f.category,v=>categoryMatch(row,v))&&any(f.equipment,v=>equipmentMatch(row.plan,v))&&any(f.level,v=>String(row.plan.level||"").toLowerCase().includes(v.toLowerCase()))&&any(f.days,v=>!row.plan.hotelTravel&&planStats(row.plan).days===Number(v))&&any(f.duration,v=>durationMatch(row.minutes,v)));
        if(f.sort==="Name A–Z"||f.sort==="Name Z–A")found.sort((a,b)=>a.plan.name.localeCompare(b.plan.name)*(f.sort==="Name A–Z"?1:-1));
        else if(f.sort==="Shortest session")found.sort((a,b)=>(a.minutes||Infinity)-(b.minutes||Infinity));
        else found.sort((a,b)=>recommendationScore(b.plan,state.filters)-recommendationScore(a.plan,state.filters));
        return found;
    }
    const chips=controls.querySelector(".discovery-active-chips");
    const filterButton=controls.querySelector(".discovery-filter-button");
    const update=()=>{
        state.discoveryQuery=input.value;
        const f=state.discoveryFilters;
        const count=countFilters(f);
        const indicator=filterButton.querySelector("b");indicator.hidden=!count;indicator.textContent=String(count);
        filterButton.setAttribute("aria-label",count?"Program filters, "+count+" active":"Program filters");
        chips.innerHTML=groups.slice(1).flatMap(([key])=>f[key].map(v=>'<button type="button" data-filter-key="'+escapeHtml(key)+'" data-filter-value="'+escapeHtml(v)+'" aria-label="Remove '+escapeHtml(v)+' filter">'+escapeHtml(key==="days"?v+" days":v)+' ×</button>')).join("");
        if(f.sort!=="Recommended")chips.insertAdjacentHTML("beforeend",'<button type="button" data-filter-key="sort">'+escapeHtml(f.sort)+' ×</button>');
        controls.querySelectorAll("[data-tier]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tier===state.discoveryTier)));
        const active=input.value.trim().length>0||count>0||state.discoveryTier!=="all";
        results.hidden=!active;
        landing.classList.toggle("workout-live-discovery-active",active);
        if(!active){results.innerHTML="";return;}
        const found=find(f);
        const programs=found.filter(row=>!row.plan.hotelTravel),standalone=found.filter(row=>row.plan.hotelTravel);
        const counts=[programs.length?programs.length+" program"+(programs.length===1?"":"s"):"",standalone.length?standalone.length+" standalone workout"+(standalone.length===1?"":"s"):""].filter(Boolean).join(" · ")||"0 results";
        results.innerHTML='<div class="workout-live-section-heading"><div><h2>'+(input.value.trim()?"Search results":"Matching programs & workouts")+'</h2><p aria-live="polite">'+counts+'</p></div></div>'+
            (programs.length?'<div class="workout-live-plan-list">'+programs.map(({plan},i)=>renderPlanRow(plan,i)).join("")+'</div>':"")+
            (standalone.length?'<div class="lu-series-label"><h2>Standalone Workouts</h2></div><div class="workout-live-plan-list">'+standalone.map(({plan})=>renderHotelWorkoutRow(plan)).join("")+'</div>':"")+
            (!found.length?'<div class="workout-live-empty"><strong>No matching results</strong><span>Try clearing a filter or changing your search.</span></div>':"");
        hydrateRatings(results);
    };
    landing.querySelectorAll("[data-explore-shelf]").forEach(button=>button.addEventListener("click",()=>{
        const filters=defaults(),kind=button.dataset.exploreShelf;
        if(kind==="short")filters.duration=["Up to 30 min"];
        if(kind==="strength")filters.category=["Strength","Hypertrophy"];
        if(kind==="home")filters.equipment=["Dumbbells Only","Bodyweight"];
        state.discoveryFilters=filters;state.discoveryTier="all";input.value="";update();
        results.scrollIntoView({block:"start",behavior:"smooth"});
    }));
    controls.querySelector(".discovery-tier-tabs").addEventListener("click",event=>{const b=event.target.closest("[data-tier]");if(!b||b.dataset.tier===state.discoveryTier)return;state.discoveryTier=b.dataset.tier;update();});
    input.addEventListener("input",()=>{if(state.discoverySource==="community"){state.communityQuery=input.value;clearTimeout(communityTimer);communityTimer=setTimeout(()=>{if(!communityPanel.hidden&&communityPanel.isConnected)showCommunity();},350);}else update();});
    chips.addEventListener("click",event=>{const button=event.target.closest("[data-filter-key]");if(!button)return;const key=button.dataset.filterKey;if(key==="sort")state.discoveryFilters.sort="Recommended";else state.discoveryFilters[key]=state.discoveryFilters[key].filter(v=>v!==button.dataset.filterValue);update();});
    filterButton.addEventListener("click",()=>{
        input.blur();
        let draft=JSON.parse(JSON.stringify(state.discoveryFilters));
        const body='<div class="discovery-filter-scroll"><div style="display:flex;justify-content:flex-end"><button type="button" class="discovery-filter-clear">Clear all</button></div>'+groups.map(([key,label,values])=>'<section class="discovery-filter-group"><h3>'+label+'</h3><div class="discovery-filter-options">'+values.map(value=>'<button type="button" data-group="'+key+'" data-value="'+escapeHtml(value)+'" aria-pressed="false">'+escapeHtml(key==="days"?value+" day"+(value==="1"?"":"s"):value)+'</button>').join("")+'</div></section>').join("")+'</div><div class="discovery-filter-footer"><button class="primary-btn" type="button" data-apply-discovery>Show programs</button></div>';
        openSheet({eyebrow:"EXPLORE",title:"Filters",body,onReady(sheet){
            sheet.classList.add("discovery-filter-sheet");
            const close=sheet.querySelector("[data-workout-live-sheet-close]");close.textContent="×";close.setAttribute("aria-label","Cancel filters");
            const apply=sheet.querySelector("[data-apply-discovery]");
            const refresh=()=>{sheet.querySelectorAll("[data-group]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.group==="sort"?draft.sort===b.dataset.value:draft[b.dataset.group].includes(b.dataset.value))));const n=find(draft).length;apply.textContent="Show "+n+" result"+(n===1?"":"s");};
            sheet.querySelector(".discovery-filter-scroll").addEventListener("click",event=>{
                if(event.target.closest(".discovery-filter-clear")){draft=defaults();refresh();return;}
                const b=event.target.closest("[data-group]");if(!b)return;const key=b.dataset.group,v=b.dataset.value;
                if(key==="sort")draft.sort=v;else draft[key]=draft[key].includes(v)?draft[key].filter(item=>item!==v):[...draft[key],v];refresh();
            });
            apply.addEventListener("click",()=>{state.discoveryFilters=draft;closeSheet();update();});
            refresh();
        }});
    });
    results.addEventListener("click",event=>{const hotel=event.target.closest("[data-hotel-workout]");if(hotel){openHotelTravelCollection(landing,{initialWorkoutId:hotel.dataset.hotelWorkout,returnFocus:hotel});return;}const button=event.target.closest("[data-workout-live-catalogue-plan]");if(button)openCataloguePlan({content,landing,planId:button.dataset.workoutLiveCataloguePlan});});
    selectSource(state.discoverySource==="community"?"community":"official");
}
