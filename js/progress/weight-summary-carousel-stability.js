import { initializeWeightProgressCompact } from "./weight-progress-compact.js?v=visible-weight-rate-parity-1";

let queued = false;

function applyWeightCarouselFix() {
    queued = false;
    const panel = document.getElementById("weight-progress");
    if (!panel || panel.hidden || panel.dataset.compactLayout === "weight-only-1") return;
    initializeWeightProgressCompact();
}

function schedule() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(applyWeightCarouselFix);
}

const content = document.getElementById("content");
if (content) {
    new MutationObserver(records => {
        const selector = "#weight-progress, .weight-summary, #weight-calorie-suggestion-card";
        if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1 &&
            (node.matches?.(selector) || node.querySelector?.(selector))))) schedule();
    }).observe(content, { childList: true, subtree: true });
}

document.addEventListener("click", event => {
    if (event.target?.closest?.('.nav-btn[data-page="progress"], #weight-tab')) {
        schedule();
    }
}, true);

window.addEventListener("load", schedule);
schedule();
