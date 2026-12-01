import { initializeWeeklyMuscleVolume } from "./weekly-muscle-volume.js?v=repair-generic-exercise-1";

function ensureStyles() {
    if (document.querySelector('link[data-volume-trends-style="true"]')) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "css/volume-trends.css?v=volume-trends-1";
    link.dataset.volumeTrendsStyle = "true";
    document.head.appendChild(link);
}

function initializeFreshVolumeAnalytics() {
    const panel = document.querySelector('.training-progress-view[data-view="training"]');
    if (!panel || panel.closest("[hidden]")) return;
    ensureStyles();
    initializeWeeklyMuscleVolume();
}

const content = document.getElementById("content");
if (content) {
    new MutationObserver(() => requestAnimationFrame(initializeFreshVolumeAnalytics))
        .observe(content, { childList: true });
}

window.addEventListener("pageshow", initializeFreshVolumeAnalytics);
window.setTimeout(initializeFreshVolumeAnalytics, 0);
