const STYLE_ID = "level-up-tdee-expenditure-swipe-card-styles";
const WRAPPER_ATTR = "data-tdee-expenditure-swipe-card";
let scheduled = false;

install();

function install() {
    ensureStyles();
    schedule();

    const content = document.getElementById("content");
    if (content) new MutationObserver(records => {
        const selector = "#calorie-progress, .expenditure-trend-card, [data-calorie-expenditure-comparison-card]";
        if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1 &&
            (node.matches?.(selector) || node.querySelector?.(selector))))) schedule();
    }).observe(content, { childList: true, subtree: true });

    ["pageshow", "levelup:nutrition-updated", "levelup:food-log-updated", "levelup:weight-updated", "levelup:appearance-changed"]
        .forEach(name => window.addEventListener(name, schedule));

    document.addEventListener("click", event => {
        const pager = event.target.closest?.("[data-tdee-expenditure-page]");
        if (pager) {
            const wrapper = pager.closest(`[${WRAPPER_ATTR}]`);
            if (!wrapper) return;
            const index = Math.max(0, Math.min(1, Number(pager.dataset.tdeeExpenditurePage) || 0));
            scrollToPage(wrapper, index, true);
            return;
        }

        if (event.target.closest?.("[data-tdee-chart-range], #nutrition-progress-tab, [data-page='progress']")) {
            window.setTimeout(schedule, 0);
        }
    }, true);
}

function schedule() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(() => {
        scheduled = false;
        combineCards();
    });
}

function combineCards() {
    const root = document.querySelector("#calorie-progress");
    const expenditureCard = root?.querySelector(".expenditure-trend-card");
    const comparisonCard = root?.querySelector("[data-calorie-expenditure-comparison-card]");
    if (!root || root.hidden || !expenditureCard || !comparisonCard) return;

    let wrapper = expenditureCard.closest(`[${WRAPPER_ATTR}]`);
    if (!wrapper) {
        wrapper = document.createElement("div");
        wrapper.className = "tdee-expenditure-swipe-card";
        wrapper.setAttribute(WRAPPER_ATTR, "1");
        expenditureCard.insertAdjacentElement("beforebegin", wrapper);
        wrapper.appendChild(expenditureCard);
    }

    if (comparisonCard.parentElement !== wrapper || comparisonCard.previousElementSibling !== expenditureCard) {
        wrapper.appendChild(comparisonCard);
    }

    expenditureCard.dataset.tdeeExpenditureSlide = "0";
    comparisonCard.dataset.tdeeExpenditureSlide = "1";
    expenditureCard.setAttribute("aria-label", "Expenditure Over Time, graph 1 of 2");
    comparisonCard.setAttribute("aria-label", "Calories vs Expenditure, graph 2 of 2");

    ensurePager(expenditureCard, 0);
    ensurePager(comparisonCard, 1);
    bindSwipe(wrapper);
    updatePager(wrapper);
}

function ensurePager(card, pageIndex) {
    let pager = card.querySelector(":scope > [data-tdee-expenditure-swipe-pager]");
    if (pager) return pager;

    pager = document.createElement("div");
    pager.className = "tdee-expenditure-swipe-pager";
    pager.dataset.tdeeExpenditureSwipePager = "1";
    pager.setAttribute("aria-label", "Energy graph pages");
    pager.innerHTML = `
        <button type="button" data-tdee-expenditure-page="0" aria-label="Show Expenditure Over Time" aria-pressed="${pageIndex === 0}"></button>
        <button type="button" data-tdee-expenditure-page="1" aria-label="Show Calories vs Expenditure" aria-pressed="${pageIndex === 1}"></button>
        <span>${pageIndex === 0 ? "Swipe for calories vs expenditure" : "Swipe back for expenditure over time"}</span>`;
    card.appendChild(pager);
    return pager;
}

function bindSwipe(wrapper) {
    if (wrapper.dataset.tdeeSwipeBound === "1") return;
    wrapper.dataset.tdeeSwipeBound = "1";

    if (typeof ResizeObserver === "function") {
        const observer = new ResizeObserver(() => syncHeight(wrapper, currentPage(wrapper), false));
        wrapper.querySelectorAll(":scope > .calorie-stat-card").forEach(card => observer.observe(card));
        wrapper.__levelUpEnergyCardResizeObserver = observer;
    }

    let touchStartX = null;
    let touchStartY = null;

    wrapper.addEventListener("touchstart", event => {
        const touch = event.touches?.[0];
        if (!touch) return;
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
    }, { passive: true, capture: true });

    wrapper.addEventListener("touchend", event => {
        if (touchStartX === null || touchStartY === null) return;
        const touch = event.changedTouches?.[0];
        if (!touch) return resetTouch();

        const deltaX = touch.clientX - touchStartX;
        const deltaY = touch.clientY - touchStartY;
        resetTouch();

        if (Math.abs(deltaX) < 42 || Math.abs(deltaX) <= Math.abs(deltaY) * 1.15) return;
        const current = currentPage(wrapper);
        scrollToPage(wrapper, deltaX < 0 ? Math.min(1, current + 1) : Math.max(0, current - 1), true);
    }, { passive: true, capture: true });

    let scrollFrame = 0;
    let comparisonRequested = false;
    wrapper.addEventListener("scroll", () => {
        if (scrollFrame) return;
        scrollFrame = window.requestAnimationFrame(() => {
            scrollFrame = 0;
            const approaching = wrapper.scrollLeft >= wrapper.clientWidth * .15;
            if (approaching && !comparisonRequested) window.dispatchEvent(new CustomEvent("levelup:energy-slide-visible"));
            comparisonRequested = approaching;
            updatePager(wrapper);
        });
    }, { passive: true });

    function resetTouch() {
        touchStartX = null;
        touchStartY = null;
    }
}

function currentPage(wrapper) {
    const width = Math.max(1, wrapper.clientWidth);
    return Math.max(0, Math.min(1, Math.round(wrapper.scrollLeft / width)));
}

function scrollToPage(wrapper, index, smooth) {
    if (index === 1) window.dispatchEvent(new CustomEvent("levelup:energy-slide-visible"));
    syncHeight(wrapper, index, smooth);
    wrapper.scrollTo({ left: index * wrapper.clientWidth, behavior: smooth ? "smooth" : "auto" });
    window.setTimeout(() => updatePager(wrapper), smooth ? 240 : 0);
}

function updatePager(wrapper) {
    const index = currentPage(wrapper);
    wrapper.querySelectorAll("[data-tdee-expenditure-page]").forEach(button => {
        const pressed = String(Number(button.dataset.tdeeExpenditurePage) === index);
        if (button.getAttribute("aria-pressed") !== pressed) button.setAttribute("aria-pressed", pressed);
    });
    const changed = wrapper.__energyVisiblePage !== index;
    wrapper.__energyVisiblePage = index;
    syncHeight(wrapper, index, changed);
}

function syncHeight(wrapper, pageIndex = currentPage(wrapper), animate = false) {
    const cards = [...wrapper.querySelectorAll(":scope > .calorie-stat-card")];
    const activeCard = cards[Math.max(0, Math.min(cards.length - 1, pageIndex))];
    if (!activeCard || wrapper.closest("[hidden]")) return;
    const height = Math.ceil(activeCard.getBoundingClientRect().height || activeCard.scrollHeight || 0);
    if (!height) return;
    if (wrapper.style.height === `${height}px`) return;
    wrapper.classList.toggle("is-height-animated", Boolean(animate));
    wrapper.style.height = `${height}px`;
}

function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
        #calorie-progress .tdee-expenditure-swipe-card {
            display: flex;
            align-items: flex-start;
            gap: 0;
            width: 100%;
            max-width: 100%;
            overflow-x: auto;
            overflow-y: hidden;
            transition: none;
            scroll-snap-type: x mandatory;
            scroll-behavior: smooth;
            scrollbar-width: none;
            overscroll-behavior-x: contain;
            overflow-anchor: none;
        }
        #calorie-progress .tdee-expenditure-swipe-card::-webkit-scrollbar {
            display: none;
        }
        #calorie-progress .tdee-expenditure-swipe-card.is-height-animated {
            transition: height .2s ease;
        }
        #calorie-progress .tdee-expenditure-swipe-card > .calorie-stat-card {
            position: relative;
            flex: 0 0 100%;
            width: 100%;
            min-width: 100%;
            max-width: 100%;
            margin: 0;
            padding-bottom: 42px !important;
            scroll-snap-align: start;
            scroll-snap-stop: always;
            box-sizing: border-box;
            align-self: flex-start;
        }
        #calorie-progress .tdee-expenditure-swipe-card > .calorie-expenditure-comparison-card {
            margin-left: 0 !important;
        }
        #calorie-progress .tdee-expenditure-swipe-pager {
            position: absolute;
            left: 0;
            right: 0;
            bottom: 12px;
            z-index: 5;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            color: var(--muted);
            font-size: 8px;
            font-weight: 750;
            white-space: nowrap;
        }
        #calorie-progress .tdee-expenditure-swipe-pager button {
            width: 6px;
            height: 6px;
            min-width: 6px;
            padding: 0;
            border: 0;
            border-radius: 999px;
            background: color-mix(in srgb, var(--text) 24%, transparent);
            transition: width .18s ease, background .18s ease;
        }
        #calorie-progress .tdee-expenditure-swipe-pager button[aria-pressed="true"] {
            width: 16px;
            background: var(--accent);
        }
        #calorie-progress .tdee-expenditure-swipe-pager span {
            margin-left: 3px;
        }
        @media (prefers-reduced-motion: reduce) {
            #calorie-progress .tdee-expenditure-swipe-card { scroll-behavior: auto; }
            #calorie-progress .tdee-expenditure-swipe-card.is-height-animated { transition: none; }
            #calorie-progress .tdee-expenditure-swipe-pager button { transition: none; }
        }
    `;
    document.head.appendChild(style);
}
