import { DETAILED_BODY_TEST, detailedBodyMarkup } from "../core/detailed-anatomy.js?v=body-test-2";
import { renderSetRangeLegend, setBandStyle, getSetBandColor } from "../core/muscle-map-colors.js?v=set-spectrum-1";
import { getPresetPlan } from "./workout-plans.js";
import { getAnatomyConfig } from "../core/anatomy-profile.js?v=female-recovery-parity-1";
import { formatSetCredits, getWeeklyPlanVolume } from "./plan-muscle-volume.js?v=plan-volume-shared-1";

const PLAN_STORAGE_KEY = "forge_workout_plans";
const TARGET_GREEN = "#45cb75";
const NORMALIZATION_SETS = 12;

// These are the same custom SVG assets and fragment IDs used by Muscle Recovery.
const FRONT_ASSET = "assets/recovery/front-view.svg?v=recovery-front-vector-2";
const BACK_ASSET = "assets/recovery/back-view.svg?v=recovery-back-vector-1";

const FRONT_REGIONS = {
    Shoulders: ["muscle_front_009", "muscle_front_010"],
    Chest: ["muscle_front_011", "muscle_front_012"],
    Biceps: ["muscle_front_015", "muscle_front_016"],
    Triceps: ["muscle_front_013", "muscle_front_014"],
    Forearms: [
        "muscle_front_033", "muscle_front_034", "muscle_front_037",
        "muscle_front_038", "muscle_front_041", "muscle_front_042"
    ],
    Back: ["muscle_front_007", "muscle_front_008"],
    Core: [
        "muscle_front_017", "muscle_front_018", "muscle_front_019", "muscle_front_020",
        "muscle_front_021", "muscle_front_022", "muscle_front_023", "muscle_front_024",
        "muscle_front_025", "muscle_front_026", "muscle_front_027", "muscle_front_028",
        "muscle_front_029", "muscle_front_030", "muscle_front_031", "muscle_front_032",
        "muscle_front_035", "muscle_front_036", "muscle_front_039", "muscle_front_040",
        "muscle_front_043", "muscle_front_044", "muscle_front_045", "muscle_front_046"
    ],
    Adductors: [
        "muscle_front_047", "muscle_front_048", "muscle_front_065", "muscle_front_066"
    ],
    Quads: [
        "muscle_front_049", "muscle_front_050", "muscle_front_051", "muscle_front_052",
        "muscle_front_067", "muscle_front_068", "muscle_front_069", "muscle_front_070"
    ],
    Calves: [
        "muscle_front_073", "muscle_front_074", "muscle_front_075", "muscle_front_076",
        "muscle_front_077", "muscle_front_078", "muscle_front_079", "muscle_front_080"
    ]
};

const BACK_REGIONS = {
    "Rear Delts": ["muscle_back_016", "muscle_back_017"],
    Back: [
        "muscle_back_012", "muscle_back_013", "muscle_back_020", "muscle_back_021",
        "muscle_back_022", "muscle_back_023", "muscle_back_028", "muscle_back_029",
        "muscle_back_050", "muscle_back_051", "muscle_back_074", "muscle_back_075"
    ],
    Triceps: [
        "muscle_back_024", "muscle_back_025", "muscle_back_034",
        "muscle_back_035", "muscle_back_040", "muscle_back_041"
    ],
    Forearms: [
        "muscle_back_056", "muscle_back_057", "muscle_back_064", "muscle_back_065",
        "muscle_back_068", "muscle_back_069", "muscle_back_070", "muscle_back_071"
    ],
    Glutes: ["muscle_back_078", "muscle_back_079", "muscle_back_080", "muscle_back_081"],
    Hamstrings: [
        "muscle_back_096", "muscle_back_097", "muscle_back_113", "muscle_back_114",
        "muscle_back_118", "muscle_back_119", "muscle_back_120", "muscle_back_121",
        "muscle_back_126", "muscle_back_127"
    ],
    Calves: [
        "muscle_back_134", "muscle_back_135", "muscle_back_136", "muscle_back_137",
        "muscle_back_140", "muscle_back_141", "muscle_back_142", "muscle_back_143",
        "muscle_back_148", "muscle_back_149"
    ]
};

let pendingPlanInfo = null;

function getSavedPlans() {
    try {
        const plans = JSON.parse(localStorage.getItem(PLAN_STORAGE_KEY) || "[]");
        return Array.isArray(plans) ? plans : [];
    }
    catch {
        return [];
    }
}

function getPlanFromCard(card) {
    if (!card) return null;

    if (card.dataset.planId) {
        const plan = getPresetPlan(card.dataset.planId);
        return plan ? { plan, card } : null;
    }

    if (card.dataset.customPlanId) {
        const plan = getSavedPlans().find(item => item?.id === card.dataset.customPlanId);
        return plan ? { plan, card } : null;
    }

    return null;
}

function rememberPlanFromPointer(event) {
    const card = event.target.closest?.(".preset-plan-card");
    if (!card || !card.closest(".workout-page")) return;
    pendingPlanInfo = getPlanFromCard(card) || pendingPlanInfo;
}

function rememberPlanFromKeyboard(event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    rememberPlanFromPointer(event);
}

function anatomyMarkup(side, volume = new Map(), standalone = false) {
    if (DETAILED_BODY_TEST) return detailedBodyMarkup(getAnatomyConfig(side).sex,side,`recovery-user-${side}-svg plan-target-anatomy-svg`,`${side} ${standalone?"session":"weekly"} planned muscle-set distribution`,muscle=>{
        const sets=volume.get(muscle)||0, intensity=Math.max(0,Math.min(1,sets/NORMALIZATION_SETS));
        return `data-plan-target-muscle="${escapeHtml(muscle)}" data-planned-sets="${Math.round(sets*10)/10}" style="--plan-target-fill:${TARGET_GREEN};--plan-target-intensity:${intensity};fill:${getSetBandColor(sets)}" class="plan-target-muscle" fill-opacity="${sets?1:0}"`;
    });
    const front = side === "front";
    const { asset, regions, viewBox, imageX } = getAnatomyConfig(side);
    const svgClass = front ? "recovery-user-front-svg" : "recovery-user-back-svg";

    const overlays = Object.entries(regions).flatMap(([muscle, ids]) =>
        ids.map(id => {
            const href = `${asset}#${id}`;
            const sets = volume.get(muscle) || 0;
            const intensity = Math.max(0, Math.min(1, sets / NORMALIZATION_SETS));
            return `<use href="${href}" xlink:href="${href}" data-plan-target-muscle="${escapeHtml(muscle)}" data-planned-sets="${Math.round(sets*10)/10}" style="--plan-target-fill:${TARGET_GREEN};--plan-target-intensity:${intensity}" class="plan-target-muscle"/>`;
        })
    ).join("");

    return `
        <svg class="${svgClass} plan-target-anatomy-svg" viewBox="${viewBox}" role="img" aria-label="${front ? "Front" : "Back"} ${standalone ? "session" : "weekly"} planned muscle-set distribution" xmlns:xlink="http://www.w3.org/1999/xlink">
            <image href="${asset}" xlink:href="${asset}" x="${imageX}" y="0" width="960" height="1920" preserveAspectRatio="xMidYMid meet"/>
            ${overlays}
        </svg>
    `;
}

function renderTargetMapSlide(side, volume) {
    const label = side === "front" ? "Front" : "Back";
    return `
        <section class="plan-detail-day plan-target-map-slide" data-plan-target-map="${side}" aria-label="Plan Target Map — ${label}">
            <div class="plan-target-map-heading">
                <span class="eyebrow">PLAN TARGET MAP</span>
                <h3>${label}</h3>
                <p>Weekly planned set distribution</p>
            </div>
            <div class="plan-target-map-body">
                ${anatomyMarkup(side, volume)}
            </div>
            ${renderSetRangeLegend()}
        </section>
    `;
}

function renderMuscleBreakdownSlide(volume) {
    const rows = [...volume.entries()]
        .filter(([, sets]) => Number(sets) > 0)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

    return `
        <section class="plan-detail-day plan-muscle-breakdown-slide" data-plan-muscle-breakdown aria-label="Plan muscle breakdown">
            <div class="plan-muscle-breakdown-heading">
                <span class="eyebrow">PLAN SET DISTRIBUTION</span>
                <h3>Sets per Muscle Group</h3>
                <p>Primary 1.0 · Secondary 0.5</p>
            </div>
            <div class="plan-muscle-breakdown-list">
                ${rows.length ? rows.map(([muscle, sets]) => {
                    const width = Math.max(0, Math.min(100, (sets / NORMALIZATION_SETS) * 100));
                    return `
                        <div class="plan-muscle-breakdown-row">
                            <div><strong>${escapeHtml(muscle)}</strong><span>${formatSetCredits(sets)}</span></div>
                            <i aria-hidden="true"><b style="${setBandStyle(sets)};width:${width}%"></b></i>
                        </div>
                    `;
                }).join("") : '<p class="plan-muscle-breakdown-empty">No weighted muscle sets were found in this plan.</p>'}
            </div>
            <p class="plan-muscle-breakdown-note">Bar colours match the fixed set ranges on the Front and Back maps.</p>
        </section>
    `;
}

function applyPlanVolume(screen, volume) {
    screen.querySelectorAll(".plan-target-map-slide [data-plan-target-muscle]").forEach(node => {
        const sets = volume.get(node.dataset.planTargetMuscle) || 0;
        const intensity = Math.max(0, Math.min(1, sets / NORMALIZATION_SETS));
        node.style.setProperty("--plan-target-fill", TARGET_GREEN);
        node.style.setProperty("--plan-target-intensity", String(intensity));
        node.dataset.plannedSets = String(Math.round(sets * 10) / 10);
    });
}

function pageLabel(index, dayCount) {
    if (index === 0) return "Front · Plan Target Map";
    if (index === 1) return "Back · Plan Target Map";
    if (index === 2) return "Muscle Breakdown · Exact Sets";
    return `Day ${index - 2} of ${dayCount}`;
}

function initializePlanTargetCarousel(screen, dayCount) {
    const scroller = screen.querySelector(".plan-detail-days");
    const guide = screen.querySelector(".plan-day-swipe-guide");
    if (!scroller || !guide) return;

    const totalPages = dayCount + 3;
    guide.innerHTML = `
        <div class="plan-day-dots" aria-label="Workout plan page navigation">
            ${Array.from({ length: totalPages }, (_, index) => {
                const aria = index === 0
                    ? "Show front plan target map"
                    : index === 1
                        ? "Show back plan target map"
                        : index === 2
                            ? "Show exact plan muscle set breakdown"
                            : `Show day ${index - 2}`;
                return `<button type="button" data-plan-target-dot="${index}" aria-label="${aria}" class="${index === 0 ? "active" : ""}"></button>`;
            }).join("")}
        </div>
        <span data-plan-target-counter>${pageLabel(0, dayCount)}</span>
        <strong>Swipe left or right to view target maps, exact sets and workout days</strong>
    `;

    const dots = [...guide.querySelectorAll("[data-plan-target-dot]")];
    const counter = guide.querySelector("[data-plan-target-counter]");

    let frame = 0, lastIndex = -1;
    const updateIndicator = () => {
        frame = 0;
        if (!scroller.isConnected) return;
        const width = scroller.clientWidth || 1;
        const index = Math.max(0, Math.min(totalPages - 1, Math.round(scroller.scrollLeft / width)));
        if(index === lastIndex) return;
        lastIndex = index;
        dots.forEach((dot, dotIndex) => {
            dot.classList.toggle("active", dotIndex === index);
            dot.setAttribute("aria-current", dotIndex === index ? "true" : "false");
        });
        if (counter) counter.textContent = pageLabel(index, dayCount);
    };

    scroller.addEventListener("scroll", () => { if (!frame) frame = requestAnimationFrame(updateIndicator); }, { passive: true });
    dots.forEach((dot, index) => {
        dot.addEventListener("click", () => {
            scroller.scrollTo({ left: scroller.clientWidth * index, behavior: "smooth" });
        });
    });
    updateIndicator();
}

function inferPlanFromScreen(screen) {
    if (screen.__levelUpOverviewPlan) return screen.__levelUpOverviewPlan;
    if (pendingPlanInfo?.plan) return pendingPlanInfo.plan;
    const name = screen.querySelector(".plan-detail-header h2")?.textContent?.trim();
    if (!name) return null;

    const templateCards = [...document.querySelectorAll(".preset-plan-card[data-plan-id]")];
    for (const card of templateCards) {
        const plan = getPresetPlan(card.dataset.planId);
        if (plan?.name === name) return plan;
    }

    return getSavedPlans().find(plan => plan?.name === name) || null;
}

export function enhancePlanDetails(screen) {
    if (!screen || screen.dataset.planTargetMapReady === "true") return;
    const plan = inferPlanFromScreen(screen);
    if (!plan) return;

    const originalScroller = screen.querySelector(".plan-detail-days");
    const guide = screen.querySelector(".plan-day-swipe-guide");
    if (!originalScroller || originalScroller.hidden) return false;

    const scroller = originalScroller;
    scroller.setAttribute("aria-label", "Workout days");
    const volume = getWeeklyPlanVolume(plan, screen.__sharedPreviewExercises);
    const summary = document.createElement("div");
    summary.className = "plan-vertical-muscle-summary";
    summary.innerHTML = `<section class="plan-detail-day plan-vertical-anatomy"><h3>Muscle Focus</h3><div class="plan-vertical-figures">${anatomyMarkup("front",volume,plan.standaloneWorkout)}${anatomyMarkup("back",volume,plan.standaloneWorkout)}</div></section>${renderMuscleBreakdownSlide(volume)}<div class="plan-compact-legend">${renderSetRangeLegend()}</div>`;
    const graph = summary.querySelector(".plan-muscle-breakdown-slide");
    const list = graph.querySelector(".plan-muscle-breakdown-list");
    const rows = Array.from(list.children);
    const pageSize = 4;
    if (rows.length > pageSize) {
        const track = document.createElement("div");
        track.className = "plan-graph-track";
        track.setAttribute("aria-label", "Swipe for more muscle groups");
        track.tabIndex = 0;
        for (let i = 0; i < rows.length; i += pageSize) {
            const slide = document.createElement("div");
            slide.className = "plan-graph-page";
            rows.slice(i,i+pageSize).forEach(row => slide.appendChild(row));
            track.appendChild(slide);
        }
        list.replaceChildren(track);
        const dots = document.createElement("div");
        dots.className = "plan-graph-dots";
        const slides = Array.from(track.children);
        let active = 0;
        const showPage = index => {
            active = Math.max(0, Math.min(slides.length - 1, index));
            slides.forEach((slide,i) => { slide.hidden = i !== active; });
            buttons.forEach((button,i) => button.setAttribute("aria-current",String(i===active)));
        };
        const buttons = slides.map((slide,i) => {
            const button = document.createElement("button");
            button.type = "button";
            button.setAttribute("aria-label", "Show muscle groups page " + (i+1));
            button.addEventListener("click", () => showPage(i));
            dots.appendChild(button);
            return button;
        });
        let startX = 0, startY = 0;
        track.addEventListener("touchstart", e => { startX=e.touches[0].clientX; startY=e.touches[0].clientY; }, {passive:true});
        track.addEventListener("touchend", e => {
            const dx=e.changedTouches[0].clientX-startX, dy=e.changedTouches[0].clientY-startY;
            if(Math.abs(dx)>30 && Math.abs(dx)>Math.abs(dy)*1.3) showPage(active+(dx<0?1:-1));
        }, {passive:true});
        track.addEventListener("keydown", e => {
            if(e.key==="ArrowLeft" || e.key==="ArrowRight"){e.preventDefault();showPage(active+(e.key==="ArrowRight"?1:-1));}
        });
        showPage(0);
        graph.appendChild(dots);
    }
    const style = document.createElement("style");
    style.textContent = `
    #workout-plan-detail-screen .plan-detail-days:not([hidden]){display:flex!important;flex-direction:column;overflow:visible!important;scroll-snap-type:none!important;gap:0}
    #workout-plan-detail-screen .plan-detail-days>.plan-detail-day{width:100%!important;min-width:0!important;max-width:none!important;flex:none!important;contain:none}
    #workout-plan-detail-screen .plan-vertical-muscle-summary{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0;margin:12px 0;align-items:start;border:1px solid var(--line,var(--card-border));border-radius:16px;background:var(--card,var(--surface));overflow:hidden}
    #workout-plan-detail-screen .plan-vertical-muscle-summary>.plan-detail-day{width:auto!important;min-width:0!important;max-width:none!important;padding:10px;box-sizing:border-box;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important}
    #workout-plan-detail-screen .plan-vertical-muscle-summary>.plan-muscle-breakdown-slide{border-left:1px solid var(--line,var(--card-border))!important}\n    #workout-plan-detail-screen .plan-vertical-figures{display:flex;align-items:center;justify-content:center;gap:2px}
    #workout-plan-detail-screen .plan-vertical-figures svg{width:49%!important;height:auto!important;max-height:190px}
    #workout-plan-detail-screen .plan-vertical-muscle-summary h3{font-size:14px}
    #workout-plan-detail-screen .plan-vertical-muscle-summary .plan-muscle-breakdown-row{font-size:11px}
    #workout-plan-detail-screen .plan-vertical-muscle-summary .plan-muscle-breakdown-heading p,#workout-plan-detail-screen .plan-vertical-muscle-summary .plan-muscle-breakdown-note{font-size:10px}
    #workout-plan-detail-screen .plan-compact-legend{grid-column:1/-1;min-width:0;padding:8px 10px;border-top:1px solid var(--line,var(--card-border));font-size:10px}
    #workout-plan-detail-screen .plan-compact-legend *{max-width:100%;white-space:normal;flex-wrap:wrap}
    #workout-plan-detail-screen .plan-vertical-muscle-summary .plan-muscle-breakdown-heading .eyebrow,#workout-plan-detail-screen .plan-vertical-muscle-summary .plan-muscle-breakdown-note{display:none}
    #workout-plan-detail-screen .plan-vertical-muscle-summary .plan-muscle-breakdown-list{display:block!important;width:100%;min-width:0;overflow:hidden;flex:1 1 auto;margin:6px 0 0}
    #workout-plan-detail-screen .plan-vertical-muscle-summary .plan-muscle-breakdown-row{padding:0;margin:0;line-height:1.2}
    #workout-plan-detail-screen .plan-vertical-muscle-summary .plan-muscle-breakdown-row>div{display:flex;justify-content:space-between;gap:4px;margin:0 0 2px}
    #workout-plan-detail-screen .plan-vertical-muscle-summary .plan-muscle-breakdown-row i{display:block;height:4px;min-height:0}
    #workout-plan-detail-screen .plan-vertical-muscle-summary .plan-muscle-breakdown-row i b{display:block;height:4px;min-height:0}
    #workout-plan-detail-screen .plan-vertical-muscle-summary{align-items:stretch}
    #workout-plan-detail-screen .plan-vertical-muscle-summary>.plan-detail-day{height:230px!important;min-height:0!important;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-start}
    #workout-plan-detail-screen .plan-vertical-figures{flex:1;min-height:0}
    #workout-plan-detail-screen .plan-vertical-figures svg{max-height:174px}
    #workout-plan-detail-screen .plan-graph-track{display:flex!important;width:100%;max-width:100%;gap:0!important;padding:0!important;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;min-width:0;touch-action:pan-x pan-y}
    #workout-plan-detail-screen .plan-graph-track::-webkit-scrollbar{display:none}
    #workout-plan-detail-screen .plan-graph-page{flex:0 0 100%;width:100%;max-width:100%;min-width:0;overflow:hidden;box-sizing:border-box;scroll-snap-align:start;scroll-snap-stop:always;display:grid;align-content:start;gap:5px}
    #workout-plan-detail-screen .plan-graph-dots{display:flex;justify-content:center;gap:2px;margin-top:auto;flex:0 0 22px}
    #workout-plan-detail-screen .plan-graph-dots button{width:22px;height:22px;padding:0;border:0;background:transparent;display:grid;place-items:center}
    #workout-plan-detail-screen .plan-graph-dots button:after{content:"";width:6px;height:6px;border-radius:50%;background:var(--muted,#888)}
    #workout-plan-detail-screen .plan-graph-dots button[aria-current="true"]:after{background:var(--accent,#ed4655)}
    `;
    style.textContent += `
    #workout-plan-detail-screen .plan-graph-track{display:block!important;overflow:visible!important;touch-action:pan-y}
    #workout-plan-detail-screen .plan-graph-page{display:grid!important;width:100%!important;max-width:100%!important;overflow:visible!important;grid-template-columns:minmax(0,1fr);gap:5px}
    #workout-plan-detail-screen .plan-graph-page[hidden]{display:none!important}
    #workout-plan-detail-screen .plan-muscle-breakdown-row{width:100%!important;min-width:0!important;box-sizing:border-box;overflow:visible!important}
    #workout-plan-detail-screen .plan-muscle-breakdown-row>div{display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:start}
    #workout-plan-detail-screen .plan-muscle-breakdown-row strong{white-space:normal!important;overflow-wrap:anywhere;min-width:0;font-size:11px}
    #workout-plan-detail-screen .plan-muscle-breakdown-row span{white-space:nowrap!important;font-size:10px}
    #workout-plan-detail-screen .plan-vertical-muscle-summary>.plan-detail-day{height:auto!important;min-height:230px!important;overflow:visible!important}
    #workout-plan-detail-screen .plan-vertical-muscle-summary .plan-muscle-breakdown-list{overflow:visible!important}
    #workout-plan-detail-screen .plan-about p{font-size:15px!important;line-height:1.5}
    #workout-plan-detail-screen .plan-about h4{font-size:15px!important;margin-top:14px}
    `;
    screen.appendChild(style);
    const stats = screen.querySelector(".plan-detail-stats");
    const about = screen.querySelector(".plan-about");
    const heading = screen.querySelector(".plan-workouts-title");
    if(heading) heading.insertAdjacentElement("beforebegin",summary);
    else if(about) about.insertAdjacentElement("afterend",summary);
    else if(stats) stats.insertAdjacentElement("afterend",summary);
    else scroller.insertAdjacentElement("beforebegin",summary);
    screen.querySelector(".plan-about")?.removeAttribute("open");
    guide?.remove();
    screen.dataset.planTargetMapReady = "true";
    return true;
}


function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Explicitly called by the plan detail renderer. No global DOM observer.

