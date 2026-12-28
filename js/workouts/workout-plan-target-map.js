import { renderSetRangeLegend, setBandStyle } from "../core/muscle-map-colors.js?v=set-spectrum-1";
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

function anatomyMarkup(side) {
    const front = side === "front";
    const { asset, regions, viewBox, imageX } = getAnatomyConfig(side);
    const svgClass = front ? "recovery-user-front-svg" : "recovery-user-back-svg";

    const overlays = Object.entries(regions).flatMap(([muscle, ids]) =>
        ids.map(id => {
            const href = `${asset}#${id}`;
            return `<use href="${href}" xlink:href="${href}" data-plan-target-muscle="${escapeHtml(muscle)}" class="plan-target-muscle"/>`;
        })
    ).join("");

    return `
        <svg class="${svgClass} plan-target-anatomy-svg" viewBox="${viewBox}" role="img" aria-label="${front ? "Front" : "Back"} weekly planned muscle-set distribution" xmlns:xlink="http://www.w3.org/1999/xlink">
            <image href="${asset}" xlink:href="${asset}" x="${imageX}" y="0" width="960" height="1920" preserveAspectRatio="xMidYMid meet"/>
            ${overlays}
        </svg>
    `;
}

function renderTargetMapSlide(side) {
    const label = side === "front" ? "Front" : "Back";
    return `
        <section class="plan-detail-day plan-target-map-slide" data-plan-target-map="${side}" aria-label="Plan Target Map — ${label}">
            <div class="plan-target-map-heading">
                <span class="eyebrow">PLAN TARGET MAP</span>
                <h3>${label}</h3>
                <p>Weekly planned set distribution</p>
            </div>
            <div class="plan-target-map-body">
                ${anatomyMarkup(side)}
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

    const updateIndicator = () => {
        const width = scroller.clientWidth || 1;
        const index = Math.max(0, Math.min(totalPages - 1, Math.round(scroller.scrollLeft / width)));
        dots.forEach((dot, dotIndex) => {
            dot.classList.toggle("active", dotIndex === index);
            dot.setAttribute("aria-current", dotIndex === index ? "true" : "false");
        });
        if (counter) counter.textContent = pageLabel(index, dayCount);
    };

    scroller.addEventListener("scroll", () => requestAnimationFrame(updateIndicator), { passive: true });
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
    if (!originalScroller) return;

    // Shared links are read-only: put both figures and the complete set
    // breakdown above the vertical workout list instead of carousel pages.
    if (screen.__sharedPreviewExercises) {
        const volume = getWeeklyPlanVolume(plan, screen.__sharedPreviewExercises);
        const summary = document.createElement("section");
        summary.className = "shared-plan-muscle-summary";
        summary.innerHTML = `<style>
          [data-shared-overview] .plan-detail-days{display:grid!important;grid-template-columns:minmax(0,1fr);overflow:visible!important;gap:12px;scroll-snap-type:none!important}
          [data-shared-overview] .plan-detail-days>.plan-detail-day{width:100%!important;max-width:100%!important;min-width:0!important;flex:none!important}
          .shared-plan-muscle-summary{border:1px solid var(--line);border-radius:16px;padding:12px;margin:12px 0;min-width:0}
          .shared-plan-muscle-summary .plan-target-map-slide{display:grid;grid-template-columns:1fr 1fr;gap:8px;min-height:0!important;width:100%!important;max-width:none!important;min-width:0!important;background:transparent!important;border:0!important;padding:0!important}
          .shared-plan-muscle-summary .plan-target-map-slide svg{width:100%!important;height:190px!important;max-height:190px}
          .shared-plan-muscle-summary .plan-target-map-slide figure{margin:0;text-align:center}
          .shared-plan-muscle-summary .plan-muscle-breakdown-slide{width:100%!important;max-width:none!important;min-width:0!important;min-height:0!important;border:0!important;padding:12px 0!important;background:transparent!important}
          .shared-plan-muscle-summary .plan-muscle-breakdown-list{max-height:none!important;overflow:visible!important}
        </style><h3>Muscle Focus</h3><div class="plan-target-map-slide"><figure>${anatomyMarkup("front")}<figcaption>Front</figcaption></figure><figure>${anatomyMarkup("back")}<figcaption>Back</figcaption></figure></div>${renderSetRangeLegend()}${renderMuscleBreakdownSlide(volume)}`;
        originalScroller.insertAdjacentElement("beforebegin",summary);
        guide?.remove();
        applyPlanVolume(screen,volume);
        screen.dataset.planTargetMapReady = "true";
        return true;
    }

    // Clone the day scroller to retain the existing day markup while removing the
    // original day-only scroll listener. Form Guide clicks remain delegated by the screen.
    const scroller = originalScroller.cloneNode(true);
    scroller.setAttribute("aria-label", "Plan target maps and workout days");
    const volume = getWeeklyPlanVolume(plan, screen.__sharedPreviewExercises);
    scroller.insertAdjacentHTML("afterbegin", `${renderTargetMapSlide("front")}${renderTargetMapSlide("back")}${renderMuscleBreakdownSlide(volume)}`);
    originalScroller.replaceWith(scroller);

    if (!guide) {
        const newGuide = document.createElement("div");
        newGuide.className = "plan-day-swipe-guide";
        scroller.insertAdjacentElement("afterend", newGuide);
    }

    screen.dataset.planTargetMapReady = "true";
    const days = Array.isArray(plan?.days) ? plan.days : [];
    applyPlanVolume(screen, volume);
    initializePlanTargetCarousel(screen, days.length);
    scroller.scrollLeft = 0;
}

function queueEnhancement() {
    const screen = document.getElementById("workout-plan-detail-screen");
    if (screen) requestAnimationFrame(() => enhancePlanDetails(screen));
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

document.addEventListener("pointerdown", rememberPlanFromPointer, true);
document.addEventListener("keydown", rememberPlanFromKeyboard, true);

const content = document.getElementById("content");
if (content) {
    new MutationObserver(queueEnhancement).observe(content, { childList: true, subtree: true });
}

queueEnhancement();

