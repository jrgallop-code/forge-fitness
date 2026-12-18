import { routineLockLabel } from "../core/membership-simulator.js";
import { openExerciseLibrary } from "./exercise-library-page.js";
import { exercises as builtInExercises } from "./exercise-library.js?v=exercise-library-catalogue-2";
import { syncApprovedChatGPTDrafts, approvedDraftStatusText } from "./approved-chatgpt-routines.js?v=approved-routines-2";
import { initializeInstagramSavedVideos } from "./instagram-saved-videos.js";
import "./workout-template-adoption.js?v=workout-template-adoption-1";

const PLAN_KEY = "forge_workout_plans";
const SCHEDULE_KEY = "level_up_workout_schedule_v1";
const OPEN_ROUTINES_KEY = "level_up_open_my_routines_v1";
const STYLE_ID = "workout-library-separation-styles";
const VIEW_KEY = "workoutLibraryView";
const chatgptStatus = new WeakMap();
function ensureChatGPTSync(landing, panel) {
    if (window.Capacitor?.getPlatform?.() !== "ios") return;
    let row = panel.querySelector("[data-chatgpt-routine-sync]");
    if (!row) {
        row = document.createElement("div");
        row.dataset.chatgptRoutineSync = "";
        row.className = "workout-live-library-heading";
        const label=document.createElement("div"), status=document.createElement("p"), button=document.createElement("button");
        status.setAttribute("role","status");status.dataset.chatgptSyncStatus="";label.append(status);
        button.type="button";button.className="secondary-btn";button.textContent="Sync ChatGPT Workouts";
        button.addEventListener("click",()=>void runChatGPTSync(landing,true));row.append(label,button);
        const list=panel.querySelector("[data-workout-live-your-training-list]");if(list)list.before(row);
    }
    const state=chatgptStatus.get(landing);
    const status = row.querySelector("[data-chatgpt-sync-status]"), button=row.querySelector("button");
    const message=state?.message||"Add approved ChatGPT workouts to My Routines.";
    if(status.textContent!==message)status.textContent=message;
    if(button.disabled!==Boolean(state?.pending))button.disabled=Boolean(state?.pending);
}
async function runChatGPTSync(landing,force=false){
    const panel=landing.querySelector('[data-workout-library-panel="routines"]');
    if(!panel||!landing.isConnected||chatgptStatus.get(landing)?.pending)return;
    chatgptStatus.set(landing,{pending:true,message:"Checking approved ChatGPT workouts…"});ensureChatGPTSync(landing,panel);
    const result=await syncApprovedChatGPTDrafts({builtIns:builtInExercises,force});
    chatgptStatus.set(landing,{pending:false,message:approvedDraftStatusText(result)||"Tap Sync ChatGPT Workouts to check again."});
    if(landing.isConnected){
        const current=landing.querySelector('[data-workout-library-panel="routines"]');if(current)ensureChatGPTSync(landing,current);
        if(result.added && landing.dataset[VIEW_KEY]==="routines" && !landing.hidden)document.dispatchEvent(new CustomEvent("levelup:chatgpt-routines-synced",{detail:{planIds:result.ids}}));
    }
}

export function initializeWorkoutLibrarySeparation(landing) {
    if (!landing) return false;
    ensureStyles();

    const hero = landing.querySelector(".workout-live-hero");
    const filterStrip = landing.querySelector(".workout-live-filter-strip");
    const catalogueSection = landing.querySelector("[data-workout-live-all-plans]");
    const catalogueList = catalogueSection?.querySelector(".workout-live-plan-list");
    const recommendedSection = landing.querySelector(".workout-live-recommended")?.closest(".workout-live-section");
    if (!hero || !filterStrip || !catalogueSection || !catalogueList || !recommendedSection) return false;

    const hasVideos = window.Capacitor?.getPlatform?.() === "ios";
    const savedRows = [...landing.querySelectorAll(".workout-live-plan-row.is-saved")];
    const savedPlans = readSavedPlans();
    const savedById = new Map(savedPlans.map(plan => [String(plan.id), plan]));
    const scheduledPlanId = String(readSchedule()?.planId || "");

    let switcher = landing.querySelector("[data-workout-library-switcher]");
    let panels = landing.querySelector("[data-workout-library-panels]");
    let explorePanel = landing.querySelector('[data-workout-library-panel="explore"]');
    let videosPanel = landing.querySelector('[data-workout-library-panel="videos"]');
    let routinesPanel = landing.querySelector('[data-workout-library-panel="routines"]');

    if (!switcher) {
        switcher = document.createElement("div");
        switcher.className = "workout-live-library-switcher";
        switcher.dataset.workoutLibrarySwitcher = "";
        switcher.setAttribute("role", "tablist");
        hero.insertAdjacentElement("afterend", switcher);
    }

    switcher.innerHTML = `
        <button type="button" role="tab" data-workout-library-tab="explore">Explore</button>
        <button type="button" role="tab" data-workout-library-tab="routines">My Routines <span>${savedPlans.length}</span></button>
        <button type="button" data-workout-library-open-exercises>Exercise Library</button>
        ${hasVideos ? '<button type="button" role="tab" data-workout-library-tab="videos">My Videos</button>' : ""}
    `;

    if (!panels) {
        panels = document.createElement("div");
        panels.className = "workout-live-library-panels";
        panels.dataset.workoutLibraryPanels = "";
        switcher.insertAdjacentElement("afterend", panels);
    }

    if (!explorePanel) {
        explorePanel = document.createElement("section");
        explorePanel.className = "workout-live-library-panel workout-live-library-explore";
        explorePanel.dataset.workoutLibraryPanel = "explore";
        panels.appendChild(explorePanel);
    }

    if (!routinesPanel) {
        routinesPanel = document.createElement("section");
        routinesPanel.className = "workout-live-library-panel workout-live-library-routines";
        routinesPanel.dataset.workoutLibraryPanel = "routines";
        panels.appendChild(routinesPanel);
    }

    [landing.querySelector(".workout-live-discovery"), landing.querySelector(".workout-live-search-results"), filterStrip, recommendedSection, catalogueSection].filter(Boolean).forEach(element => {
        if (element.parentElement !== explorePanel) explorePanel.appendChild(element);
    });


    const rowKey = savedRows.map(row=>rowPlanId(row)).join("|")+"::"+scheduledPlanId;
    if (routinesPanel.dataset.rowKey !== rowKey || !routinesPanel.querySelector("[data-workout-live-your-training-list]")) {
        const retained=[...routinesPanel.children].filter(el=>el.matches("[data-workout-live-schedule], [data-workout-live-new-plan], .lu-routines-tools"));
        routinesPanel.innerHTML = renderRoutinesHeader(savedPlans.length);
        retained.reverse().forEach(el=>routinesPanel.prepend(el));
        routinesPanel.dataset.rowKey = rowKey;
    }
    const routinesList = routinesPanel.querySelector("[data-workout-live-your-training-list]");

    savedRows
        .sort((a, b) => {
            const aId = rowPlanId(a);
            const bId = rowPlanId(b);
            const currentDifference = Number(bId === scheduledPlanId) - Number(aId === scheduledPlanId);
            if (currentDifference) return currentDifference;
            return planActivity(savedById.get(bId)) - planActivity(savedById.get(aId));
        })
        .forEach(row => {
            const planId = rowPlanId(row);
            const isCurrent = Boolean(scheduledPlanId && planId === scheduledPlanId);
            const plan = savedById.get(planId);

            row.classList.toggle("is-current-plan", isCurrent);
            row.dataset.trainingPlanState = isCurrent ? "current" : "saved";

            const label = row.querySelector(".workout-live-row-copy > small");
            if (label) label.textContent = isCurrent ? "CURRENT PLAN" : planSourceLabel(plan);

            const description = row.querySelector(".workout-live-row-copy > em");
            if (description && (!plan?.description || /your saved workout plan|saved to your training library/i.test(description.textContent || ""))) {
                description.textContent = isCurrent
                    ? "Scheduled in your current training week."
                    : plan?.sourceTemplateId
                        ? "Saved from the Level Up workout library."
                        : "Saved to My Routines.";
            }

            if (row.parentElement !== routinesList) routinesList?.appendChild(row);
        });

    if (!savedRows.length && routinesList) {
        routinesList.innerHTML = `
            <div class="workout-live-routines-empty">
                <strong>No saved routines yet</strong>
                <span>Save a Level Up plan, build your own, or start a template to add it here.</span>
                <button type="button" data-workout-library-go-explore>Explore Plans</button>
            </div>
        `;
    }

    if (hasVideos) {
        if (!videosPanel) {
            videosPanel = document.createElement('section');
            videosPanel.className = 'workout-live-library-panel workout-live-library-videos';
            videosPanel.dataset.workoutLibraryPanel = 'videos';
            panels.appendChild(videosPanel);
        }
        if (!videosPanel.querySelector('.workout-live-library-heading')) {
            videosPanel.innerHTML = '<div class="workout-live-library-heading"><div><span>MY VIDEOS</span><h2>My Videos</h2><p>Saved workout videos, ready to turn into routines.</p></div></div>';
        }
        // Keep the hidden video library lightweight until it is actually opened.
        initializeInstagramSavedVideos(videosPanel, { deferRender: true });
    }
    switcher.classList.toggle('has-videos', hasVideos);

    updateCatalogueHeading(catalogueSection);
    markCatalogueCopies(catalogueList, savedPlans, scheduledPlanId);

    let requestedView = ["routines", "videos"].includes(landing.dataset[VIEW_KEY]) ? landing.dataset[VIEW_KEY] : "explore";
    try {
        if (sessionStorage.getItem(OPEN_ROUTINES_KEY) === "1") {
            requestedView = "routines";
            sessionStorage.removeItem(OPEN_ROUTINES_KEY);
        }
    }
    catch {}

    try {
        if (hasVideos && sessionStorage.getItem('level_up_open_my_videos_v1') === '1') {
            requestedView = 'videos';
            sessionStorage.removeItem('level_up_open_my_videos_v1');
        }
    } catch {}
    const applyView = view => {
        const next = view === "videos" && hasVideos ? "videos" : view === "routines" ? "routines" : "explore";
        const previous = landing.dataset[VIEW_KEY];
        landing.dataset[VIEW_KEY] = next;
        switcher.querySelectorAll("[data-workout-library-tab]").forEach(button => {
            const active = button.dataset.workoutLibraryTab === next;
            button.classList.toggle("active", active);
            button.setAttribute("aria-selected", active ? "true" : "false");
        });
        explorePanel.hidden = next !== "explore";
        routinesPanel.hidden = next !== "routines";
        if(hasVideos){
            ensureChatGPTSync(landing,routinesPanel);
            if(next==="routines" && (previous!=="routines" || !chatgptStatus.has(landing))) void runChatGPTSync(landing);
        }
        if (videosPanel) {
            videosPanel.hidden = next !== "videos";
            if (next === "videos") initializeInstagramSavedVideos(videosPanel);
        }
    };

    switcher.querySelectorAll("[data-workout-library-tab]").forEach(button => {
        button.addEventListener("click", () => applyView(button.dataset.workoutLibraryTab));
    });
    switcher.querySelector("[data-workout-library-open-exercises]")?.addEventListener("click",()=>openExerciseLibrary({page:landing.closest(".workout-page"),landing}));
    routinesPanel.querySelector("[data-workout-library-go-explore]")?.addEventListener("click", () => applyView("explore"));

    const schedule=landing.querySelector("[data-workout-live-schedule]");
    const create=hero.querySelector("[data-workout-live-new-plan]")||routinesPanel.querySelector("[data-workout-live-new-plan]");
    if(create){create.hidden=true;create.classList.add("lu-routines-create");if(create.parentElement!==routinesPanel)routinesPanel.prepend(create);}
    if(schedule&&schedule.parentElement!==routinesPanel)routinesPanel.insertBefore(schedule,routinesPanel.querySelector(".workout-live-library-heading"));
    let tools=routinesPanel.querySelector(".lu-routines-tools");
    if(!tools){tools=document.createElement("div");tools.className="lu-routines-tools";tools.innerHTML=`<button type="button" data-routine-create-shortcut="smart"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8L12 2zM20 2v4M18 4h4"/></svg><span>Smart Build${routineLockLabel("smart")}</span></button><button type="button" data-routine-create-shortcut="manual"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7v10M7 5v14M17 5v14M20 7v10M7 12h10M2 12h2m16 0h2"/></svg><span>Manual Build</span></button><button type="button" data-routine-create-shortcut="import"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg><span>Import${routineLockLabel("import")}</span></button><button type="button" data-routine-create-shortcut="schedule"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h1m3 0h1m3 0h1m-9 3h1m3 0h1"/></svg><span>Schedule</span></button><button type="button" data-routine-publications><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3H5v18h8m0-18 6 6v3M13 3v6h6M8 12h4m-4 4h3m6 4v-7m-3 3 3-3 3 3m-6 5h6"/></svg><span>My Publications</span></button>`;routinesPanel.insertBefore(tools,schedule||routinesPanel.querySelector(".workout-live-library-heading"));tools.addEventListener("click",async event=>{const b=event.target.closest("button");if(!b)return;if(b.hasAttribute("data-routine-publications")){const m=await import("./community-programs.js");m.openCommunityPrograms(true);return;}const action=b.dataset.routineCreateShortcut;if(action==="schedule"){const edit=routinesPanel.querySelector("[data-workout-live-schedule-edit], [data-schedule-edit]");edit?.click();schedule?.scrollIntoView({block:"nearest"});return;}routinesPanel.querySelector("[data-workout-live-new-plan]")?.click();document.querySelector('[data-workout-live-create-action="'+action+'"]')?.click();});}
    hero.hidden=true;
    bindSwipeNavigation({ panels, landing, applyView });
    applyView(requestedView);
    return true;
}

function renderRoutinesHeader(count) {
    return `
        <div class="workout-live-library-heading">
            <div>
                <span>MY ROUTINES</span>
                <h2>My Routines</h2>
                <p>${count ? "Plans you've saved, built, imported or started." : "Your saved workout library."}</p>
            </div>
            <b>${count}</b>
        </div>
        <div class="workout-live-plan-list workout-live-your-training-list" data-workout-live-your-training-list></div>
    `;
}

function bindSwipeNavigation({ panels, landing, applyView }) {
    if (!panels || panels.dataset.workoutSwipeBound === "true") return;
    panels.dataset.workoutSwipeBound = "true";
    let startX = 0;
    let startY = 0;
    let ignoreSwipe = false;

    panels.addEventListener("touchstart", event => {
        const touch = event.changedTouches?.[0];
        if (!touch) return;
        ignoreSwipe = Boolean(event.target.closest?.(".workout-live-recommended,.workout-live-filter-strip,input,textarea,select"));
        startX = touch.clientX;
        startY = touch.clientY;
    }, { passive: true });

    panels.addEventListener("touchend", event => {
        if (ignoreSwipe) return;
        const touch = event.changedTouches?.[0];
        if (!touch) return;
        const deltaX = touch.clientX - startX;
        const deltaY = touch.clientY - startY;
        if (Math.abs(deltaX) < 55 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;

        if (landing.dataset[VIEW_KEY] === 'videos') return;
        const current = landing.dataset[VIEW_KEY] === "routines" ? "routines" : "explore";
        if (deltaX > 0 && current === "explore") applyView("routines");
        else if (deltaX < 0 && current === "routines") applyView("explore");
    }, { passive: true });
}

function rowPlanId(row) {
    return String(
        row.querySelector("[data-workout-live-saved-plan]")?.dataset.workoutLiveSavedPlan ||
        row.querySelector("[data-workout-live-catalogue-plan]")?.dataset.workoutLiveCataloguePlan ||
        ""
    );
}

function planSourceLabel(plan) {
    if (plan?.sourceTemplateId || plan?.sourceType === "level-up-template") return "SAVED FROM LEVEL UP";
    if (plan?.sourceType === "imported" || /^import-/i.test(String(plan?.id || ""))) return "IMPORTED ROUTINE";
    return "SAVED PLAN";
}

function planActivity(plan) {
    const value = Date.parse(plan?.lastUsedAt || plan?.savedAt || plan?.createdAt || "");
    return Number.isFinite(value) ? value : 0;
}

function updateCatalogueHeading(section) {
    const heading = section.querySelector(".workout-live-section-heading h2");
    const summary = section.querySelector(".workout-live-section-heading p");
    if (!heading) return;

    const showingAll = /all workout plans|all level up plans/i.test(heading.textContent || "");
    heading.textContent = showingAll ? "All Level Up Plans" : "Explore Level Up Plans";

    if (!summary) return;
    const text = String(summary.textContent || "")
        .replace(/^\d+ saved plans? shown first\s*·\s*/i, "")
        .replace(/\s*·\s*\d+ saved plans? shown first$/i, "")
        .replace(/(?:\s*·\s*Find another plan)+$/i, "")
        .trim();

    summary.textContent = showingAll
        ? (text || "Browse the complete Level Up workout library.")
        : (text ? `${text} · Find another plan` : "Find another Level Up plan.");
}

function markCatalogueCopies(catalogueList, savedPlans, scheduledPlanId) {
    const savedByTemplate = new Map();
    const savedByName = new Map();
    savedPlans.forEach(plan => {
        if (plan?.sourceTemplateId) savedByTemplate.set(String(plan.sourceTemplateId), String(plan.id));
        if (plan?.name) savedByName.set(normalizeName(plan.name), String(plan.id));
    });

    catalogueList.querySelectorAll(".workout-live-plan-row:not(.is-saved)").forEach(row => {
        const button = row.querySelector("[data-workout-live-catalogue-plan]");
        const templateId = String(button?.dataset.workoutLiveCataloguePlan || "");
        const nameElement = row.querySelector(".workout-live-row-copy > strong");
        const sourceElement = row.querySelector(".workout-live-row-copy > small");
        const savedId = savedByTemplate.get(templateId) || savedByName.get(normalizeName(nameElement?.textContent));
        const isInRoutines = Boolean(savedId);
        const isCurrentSource = Boolean(savedId && savedId === scheduledPlanId);

        row.classList.toggle("is-in-training-template", isInRoutines);
        row.classList.toggle("is-current-template-source", isCurrentSource);
        if (sourceElement) {
            sourceElement.textContent = isCurrentSource
                ? "LEVEL UP · CURRENT"
                : isInRoutines
                    ? "LEVEL UP · IN MY ROUTINES"
                    : "LEVEL UP";
        }
    });
}

function normalizeName(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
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

function readSchedule() {
    try {
        const value = JSON.parse(localStorage.getItem(SCHEDULE_KEY) || "null");
        return value && typeof value === "object" ? value : null;
    }
    catch {
        return null;
    }
}

function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
.lu-workout-library-toolbar{display:flex;align-items:center;gap:8px;min-width:0;width:100%;margin:0 0 12px;box-sizing:border-box}
.workout-live-page .lu-workout-library-toolbar>.workout-live-library-switcher{flex:1 1 0;min-width:0!important;width:0;margin:0!important;align-self:stretch}
.workout-live-page .lu-toolbar-try-pro{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:4px;align-self:center;height:44px;min-height:44px;padding:0 9px;border:0;border-radius:999px;background:transparent;color:var(--accent-text,var(--accent));font:inherit;font-size:12px;font-weight:800;white-space:nowrap;box-shadow:none;position:relative;touch-action:manipulation}
.lu-toolbar-try-pro::before{content:"";position:absolute;inset:7px 0;border:1px solid currentColor;border-radius:999px;background:var(--accent-soft,transparent);opacity:.8;pointer-events:none}.lu-toolbar-try-pro>svg,.lu-toolbar-try-pro>span{position:relative}.lu-toolbar-try-pro:focus-visible{outline:2px solid var(--accent-text,var(--accent));outline-offset:2px}

.workout-live-page .workout-live-hero[hidden]{display:none!important}
.workout-live-page .workout-live-library-switcher,.workout-live-page .workout-live-library-switcher.has-videos{border:0!important;border-radius:0!important;background:transparent!important;padding:0!important;gap:12px!important;border-bottom:1px solid var(--line)!important;margin-bottom:12px!important}
.workout-live-page .workout-live-library-switcher button{border-radius:0!important;border-bottom:3px solid transparent!important;box-shadow:none!important;background:transparent!important}
.workout-live-page .workout-live-library-switcher button[data-workout-library-tab="explore"],.workout-live-page .workout-live-library-switcher button[data-workout-library-tab="routines"]{font-size:19px!important;padding:0 5px!important}
.workout-live-page .workout-live-library-switcher button.active{border-bottom-color:var(--accent)!important;color:var(--heading)!important}
.lu-routines-create[hidden]{display:none!important}
.lu-routines-tools{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin:12px 0 20px}
.workout-live-page .lu-routines-tools{--shortcut-fill:var(--card);--shortcut-outline:var(--accent-text);--shortcut-ink:var(--heading);--shortcut-icon:var(--accent-text)}
html:not([data-theme]) .workout-live-page .lu-routines-tools,html[data-theme="level-up"] .workout-live-page .lu-routines-tools{--shortcut-fill:#111111;--shortcut-outline:var(--accent);--shortcut-ink:#ffffff;--shortcut-icon:var(--accent-text)}
.workout-live-page .lu-routines-tools button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-width:0;min-height:84px;padding:9px 2px;border:1px solid var(--shortcut-outline)!important;border-radius:13px;background:var(--shortcut-fill)!important;color:var(--shortcut-ink)!important;-webkit-text-fill-color:var(--shortcut-ink);font:inherit;font-size:10px;font-weight:750;line-height:1.15;text-align:center;box-shadow:none!important}
.workout-live-page .lu-routines-tools button span{color:var(--shortcut-ink)!important;-webkit-text-fill-color:var(--shortcut-ink)}
.workout-live-page .lu-routines-tools button svg{width:25px;height:25px;color:var(--shortcut-icon)!important;stroke:currentColor!important;fill:none!important;flex:none}
.workout-live-page .lu-routines-tools button svg :is(path,rect,circle,line,polyline){stroke:currentColor!important;fill:none!important}
.workout-live-page .lu-routines-tools button:active{transform:scale(.97)}
.workout-live-page .lu-routines-tools button:focus-visible{outline:2px solid var(--shortcut-ink);outline-offset:2px}
@media(max-width:350px){.lu-routines-tools{grid-template-columns:repeat(3,minmax(0,1fr))}}

.workout-live-page .workout-live-library-switcher.has-videos{grid-template-columns:none}
.workout-live-page .workout-live-library-switcher,.workout-live-page .workout-live-library-switcher.has-videos{display:flex!important;max-width:100%;min-width:0;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x proximity;box-sizing:border-box}
.workout-live-page .workout-live-library-switcher button{flex:0 0 auto;min-width:max-content!important;min-height:44px!important;padding:0 12px!important;font-size:13px!important;scroll-snap-align:start}
.workout-live-page .workout-live-library-switcher.has-videos button{min-width:0;padding:12px 5px;font-size:13px;white-space:nowrap}

.workout-live-page .workout-live-library-switcher{
  display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:0 2px 18px;padding:4px;
  border:1px solid var(--card-border);border-radius:14px;background:var(--surface-raised);
}
.workout-live-page .workout-live-library-switcher button{
  min-height:39px;padding:0 10px;border:0;border-radius:10px;background:transparent;color:var(--muted);
  font:inherit;font-size:11.5px;font-weight:800;
}
.workout-live-page .workout-live-library-switcher button.active{
  background:var(--card);color:var(--heading);box-shadow:0 2px 9px rgba(0,0,0,.1);
}
.workout-live-page .workout-live-library-switcher button span{
  display:inline-grid;place-items:center;min-width:19px;height:19px;margin-left:4px;padding:0 5px;border-radius:999px;
  background:var(--accent-soft);color:var(--accent-text);font-size:8px;
}
.workout-live-page .workout-live-library-panel[hidden]{display:none!important}
.workout-live-page .workout-live-library-routines{margin:0 0 24px;padding:2px 0 4px}
.workout-live-page .workout-live-library-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 2px 11px}
.workout-live-page .workout-live-library-heading>div{min-width:0}
.workout-live-page .workout-live-library-heading span{display:block;margin-bottom:3px;color:var(--accent-text);font-size:8px;font-weight:900;letter-spacing:.13em}
.workout-live-page .workout-live-library-heading h2{margin:0;color:var(--heading);font-size:21px;line-height:1.08;letter-spacing:-.03em}
.workout-live-page .workout-live-library-heading p{margin:4px 0 0;color:var(--muted);font-size:10.5px;line-height:1.3}
.workout-live-page .workout-live-library-heading>b{display:grid;place-items:center;flex:0 0 auto;width:30px;height:30px;border-radius:999px;background:var(--accent-soft);color:var(--accent-text);font-size:11px}
.workout-live-page .workout-live-your-training-list{gap:8px}
.workout-live-page .workout-live-library-routines .workout-live-plan-row{background:var(--card)!important}
.workout-live-page .workout-live-library-routines .workout-live-plan-row.is-current-plan{
  border-color:color-mix(in srgb,var(--accent) 64%,var(--card-border))!important;
  background:color-mix(in srgb,var(--accent) 8%,var(--card))!important;
  box-shadow:inset 3px 0 0 var(--accent),0 8px 22px rgba(0,0,0,.08)!important;
}
.workout-live-page .workout-live-library-routines .workout-live-plan-row.is-current-plan .workout-live-row-copy>small{color:var(--accent-text)!important}
.workout-live-page .workout-live-library-routines .workout-live-plan-row:not(.is-current-plan) .workout-live-row-copy>small{color:var(--text-secondary,var(--muted))!important}
.workout-live-page .workout-live-routines-empty{display:grid;justify-items:center;gap:6px;padding:28px 18px;border:1px dashed var(--line);border-radius:18px;background:var(--card);text-align:center}
.workout-live-page .workout-live-routines-empty strong{color:var(--heading);font-size:15px}
.workout-live-page .workout-live-routines-empty span{max-width:320px;color:var(--muted);font-size:10.5px;line-height:1.4}
.workout-live-page .workout-live-routines-empty button{min-height:38px;margin-top:5px;padding:0 13px;border:1px solid var(--accent);border-radius:11px;background:var(--accent-soft);color:var(--accent-text);font:inherit;font-size:10px;font-weight:800}
.workout-live-page [data-workout-live-all-plans]{padding-top:2px}
.workout-live-page .workout-live-plan-row.is-in-training-template{border-color:color-mix(in srgb,var(--accent) 24%,var(--card-border))!important}
.workout-live-page .workout-live-plan-row.is-in-training-template .workout-live-row-copy>small{color:var(--accent-text)!important}
@media(max-width:430px){
  .workout-live-page .workout-live-library-switcher{margin-left:0;margin-right:0}
  .workout-live-page .workout-live-library-heading p{max-width:250px}
}
`;
    document.head.appendChild(style);
}
