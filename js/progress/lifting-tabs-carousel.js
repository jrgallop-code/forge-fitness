const STRIP_SELECTOR = ".training-progress-tabs";
const TAB_SELECTOR = ".training-progress-tab";

function centerTab(tab, behavior = "smooth") {
    const strip = tab?.closest(STRIP_SELECTOR);
    if (!strip || strip.scrollWidth <= strip.clientWidth) return;

    const desiredLeft = tab.offsetLeft - ((strip.clientWidth - tab.offsetWidth) / 2);
    const maxLeft = Math.max(0, strip.scrollWidth - strip.clientWidth);

    strip.scrollTo({
        left: Math.max(0, Math.min(maxLeft, desiredLeft)),
        behavior
    });
}

function centerActiveTab(behavior = "auto") {
    const strip = document.querySelector(STRIP_SELECTOR);
    centerTab(strip?.querySelector(`${TAB_SELECTOR}.active`), behavior);
}

document.addEventListener("click", event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const tab = target.closest(`${STRIP_SELECTOR} ${TAB_SELECTOR}`);
    if (tab) {
        requestAnimationFrame(() => centerTab(tab));
        return;
    }

    if (target.closest("#lifting-tab")) {
        requestAnimationFrame(() => requestAnimationFrame(() => centerActiveTab()));
    }
});

window.addEventListener("resize", () => centerActiveTab(), { passive: true });

const progressCategoryButtons = {lifting:"lifting-tab",weight:"weight-tab",nutrition:"nutrition-progress-tab",photo:"photo-log-tab",cardio:"cardio-progress-tab",steps:"steps-progress-tab"};
document.addEventListener("change", event => {
    const selector=event.target.closest?.("[data-progress-category]");
    if (!selector) return;
    const strip=selector.closest(".progress-tabs");
    const button=[...strip.querySelectorAll(".progress-tab")].find(tab=>tab.dataset.progressDestinationTab===selector.value||tab.id===progressCategoryButtons[selector.value]);
    button?.click();
});
document.addEventListener("levelup:progress-tab-selected", event => {
    const selector=event.target.querySelector?.("[data-progress-category]");
    if(selector) selector.value=event.detail.name;
});
