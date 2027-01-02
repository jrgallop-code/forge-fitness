const CACHE_VERSION = "logger-thumbnail-frame-fill-20261228-1-backup-ack-20261229-1-form-guide-preview-20261229-2-full-size-20261229-3-equipment-visual-20261229-4-guide-preload-20261230-1-apple-signin-20261230-1-startup-auth-20261230-2-auth-recovery-20261231-1-section-layout-20261230-1-selective-cards-20261230-1-outlined-workout-20261231-1-cardio-keypad-20261231-1-motion-first-20261230-1-first-party-20261230-1-square-recap-20261230-1-social-export-3-stories0261230-2-translucent-nav-20261230-1-stories-flat-plans-20261230-1-full-thumbnails-20261230-1-logger-keypad-20261230-4-typography-20261231-1-dashboard-outlined-20261231-1-history-feed-20261231-1-strength-legend-20261231-1-detailed-anatomy-test-20261231-2-live-anatomy-20261231-3-single-live-summary-20261231-1-round-equipment-20261231-1-owner-simulator-20270101-2-voice-save-20270101-1-calendar-20270101-6-report-anatomy-20270101-2-activity-calendar-20270101-3-usage-foreground-1-usage-review-20270101-1-annual-review-face-20270102-5-routine-day-remove-20270102-2-smart-build-promo-20270102-1-smart-build-polish-20270102-1-expenditure-intro-20270102-2";
const CACHE_PREFIX = "level-up-";
const SHELL_CACHE = `${CACHE_PREFIX}shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-${CACHE_VERSION}`;

const CORE_ASSETS = [
    "./js/workouts/workout-landing-live.js?v=standalone-discovery-1-calendar-2",
    "./js/workouts/workout-landing-live-polish.js?v=standalone-discovery-1-calendar-6",
    "./js/workouts/workout-library-separation.js?v=standalone-discovery-1-calendar-6",
    "./css/workout-calendar.css?v=6",
    "./css/activity-calendar.css?v=activity-calendar-20270101-3",
    "./js/dashboard/dashboard-habit-cards.js?v=activity-calendar-20270101-3",
    "./js/dashboard/activity-calendar.js?v=activity-calendar-20270101-3",
    "./js/workouts/workout-calendar.js?v=5",
    "./js/workouts/workout-calendar-model.js?v=5",
    "./js/workouts/workout-date-carousel.js?v=3",
    "./js/workouts/workout-schedule.js?v=onboarding-training-days-1-calendar-6",
    "./assets/calendar-art/push.webp",
    "./assets/calendar-art/pull.webp",
    "./assets/calendar-art/legs.webp",
    "./assets/calendar-art/upper.webp",
    "./assets/calendar-art/arms.webp",
    "./assets/calendar-art/core.webp",
    "./assets/calendar-art/full.webp",
    "./assets/calendar-art/cardio.webp",
    "./assets/calendar-art/recovery.webp",

    "./css/workout-history-preview.css?v=history-feed-1",
    "./js/workouts/workout-history.js?v=history-feed-1-calendar-1",
    "./css/logger-keypad.css?v=4",
    "./css/elevate-typography.css?v=2",
    "./js/workouts/logger-keypad.js?v=5",
    "./js/workouts/exercise-guide-preload.js?v=1",
    "./js/workouts/exercise-guide-motion-gate.js?v=1",
    "./js/privacy/first-party-events.js?v=usage-review-1",
    "./js/workouts/equipment-visual-picker.js?v=round-1",
    "./css/expenditure-intro.css?v=2",
    "./js/nutrition/expenditure-intro.js?v=2",
    "./assets/onboarding-choices/nutrition.webp",
    "./css/smart-build-polish.css?v=1",
    "./assets/onboarding-equipment/full_gym.webp",
    "./css/smart-build-promo.css?v=1",
    "./js/core/smart-build-promo.js?v=1",
    "./css/annual-review.css?v=2026-5",
    "./js/progress/annual-review.js?v=2026-5",
    "./css/detailed-anatomy.css?v=body-test-1",
    "./js/core/detailed-anatomy.js?v=body-test-2",
    "./js/core/detailed-anatomy-masks.js",
    "./js/progress/monthly-report-anatomy.js?v=pdf-size-1",
    "./js/progress/monthly-report.js?v=monthly-report-anatomy-7",
    "./js/workouts/logger-live-summary.js?v=live-summary-3",
    "./js/workouts/logger-compact-header.js?v=pinned-header-1-live-summary-3",
    "./js/workouts/superset-runtime.js?v=vertical-exercises-1-collapse-1-live-summary-3",
    "./assets/detailed-anatomy/female-back-dark.webp",
    "./assets/detailed-anatomy/female-back-light.webp",
    "./assets/detailed-anatomy/female-front-dark.webp",
    "./assets/detailed-anatomy/female-front-light.webp",
    "./assets/detailed-anatomy/male-back-dark.webp",
    "./assets/detailed-anatomy/male-back-light.webp",
    "./assets/detailed-anatomy/male-front-dark.webp",
    "./assets/detailed-anatomy/male-front-light.webp",
    "./assets/equipment-art/barbell-v1.webp",
    "./assets/equipment-art/battle-ropes-v1.webp",
    "./assets/equipment-art/bodyweight-v1.webp",
    "./assets/equipment-art/cable-v1.webp",
    "./assets/equipment-art/dumbbells-v1.webp",
    "./assets/equipment-art/ez-bar-v1.webp",
    "./assets/equipment-art/jump-rope-v1.webp",
    "./assets/equipment-art/kettlebell-v1.webp",
    "./assets/equipment-art/landmine-v1.webp",
    "./assets/equipment-art/machine-v1.webp",
    "./assets/equipment-art/medicine-ball-v1.webp",
    "./assets/equipment-art/other-v1.webp",
    "./assets/equipment-art/resistance-band-v1.webp",
    "./assets/equipment-art/smith-machine-v1.webp",
    "./assets/equipment-art/stability-ball-v1.webp",
    "./assets/equipment-art/weighted-bodyweight-v1.webp",

    "./js/account/backup-upload-journal.js?v=1",
    "./js/core/storage-capacity.js?v=1",
    "./js/workouts/workout-finish-authority.js?v=3",
    "./css/progress-streamlined.css?v=8",
    "./css/elevate-section-layout.css?v=6",
    "./css/elevate-translucent-nav.css?v=1",
    "./css/workout-plan-details.css?v=day-list-2-full-thumbs",
    "./js/workouts/exercise-library-page.js",
    "./js/workouts/workout-share-art.js?v=2",
    "./js/workouts/workout-complete-recap.js?v=completion-flow-20261012-square-recap-1-social-export-3-stories",
    "./css/workout-complete-recap.css?v=square-recap-1-social-export-3-stories",
    "./js/onboarding/onboarding-motion.js",
    "./js/onboarding/measurement-ruler.js",
    "./js/core/paywall-feature-previews.js",
    "./privacy.html",
    "./css/routine-builder.css?v=ios-routine-day-remove-1",
    "./js/workouts/routine-builder-model.js",
    "./js/workouts/routine-day-identity.js",
    "./js/workouts/exercise-rest-settings.js",
    "./js/workouts/exercise-thumbnails.js",
    "./js/workouts/exercise-thumbnail-manifest.js",
    "./css/feature-board.css?v=owner-feature-review-1",
    "./js/more/feature-board.js?v=owner-feature-review-1",
    "./js/nutrition/expenditure-changes-summary.js?v=expenditure-changes-1",
    "./",
    "./index.html",
    "./manifest.webmanifest",
    "./js/account/cloud-backup-history-ui.js?v=backup-history-ui-1",
    "./js/account/cloud-background-sync.js",
    "./js/analytics/product-state.js?v=owner-product-insights-1",
    "./js/core/body-composition.js?v=female-body-fat-ranges-1",
    "./js/core/muscle-map-colors.js?v=muscle-map-colors-3",
    "./js/core/muscle-map-rendering-fix.js?v=muscle-map-rendering-fix-5",
    "./js/progress/recovery-secondary-muscles.js?v=recovery-secondary-8",
    "./js/progress/body-composition-ui.js?v=female-body-fat-selector-1",
    "./js/progress/body-fat-visual-replacement.js?v=female-body-fat-selector-1",
    "./js/progress/training-analytics-range.js?v=progress-range-first-paint-1",
    "./js/progress/cardio-analytics.js?v=theme-accent-calendar-1",
    "./js/progress/appearance-volume-goals-fix.js?v=appearance-volume-goals-4",
    "./js/progress/progress-initial-tab-stability.js?v=progress-initial-tab-stability-1",
    "./js/progress/weight-history-goal-colors.js?v=weight-history-neutral-1",
    "./css/progress-edge-layout.css?v=progress-edge-cards-1",
    "./css/appearance-volume-goals-fix.css?v=appearance-volume-goals-3",
    "./js/more/body-composition-health-records.js?v=body-comp-health-records-2",
    "./js/dashboard/dashboard-goal-timeline.js?v=goal-timeline-2",
    "./js/core/goal-timeline.js?v=actual-projection-1",
    "./js/progress/goal-trajectory-card.js?v=pwa-goal-carousel-2",
    "./css/goal-timeline.css?v=goal-timeline-2",
    "./js/nutrition/protein-minimum-consistency.js?v=protein-minimum-2",
    "./js/nutrition/nutrition-phase-target-stability.js?v=phase-target-stability-3",
    "./js/nutrition/nutrition-authority-sync.js?v=nutrition-authority-sync-2",
    "./js/nutrition/nutrition-mode-ui.js?v=nutrition-mode-ui-1-weekly-informational-checkin-1",
    "./js/nutrition/nutrition-mode-controls.js?v=nutrition-mode-controls-1",
    "./js/nutrition/restaurant-menu.js?v=eating-out-9",
    "./js/nutrition/restaurant-directory.js?v=eating-out-directory-1",
    "./css/restaurant-menu.css?v=eating-out-9",
    "./js/nutrition/weekly-check-in-status.js?v=wednesday-checkin-20261123",
    "./js/nutrition/check-in-calendar.js?v=wednesday-checkin-20261123",
    "./js/nutrition/tdee-calorie-expenditure-carousel.js?v=energy-balance-range-3",
    "./js/nutrition/energy-balance-state.js?v=energy-balance-range-1",
    "./js/nutrition/tdee-energy-balance-summary.js?v=energy-balance-range-3",
    "./js/nutrition/tdee-expenditure-swipe-card.js?v=energy-card-height-1",
    "./assets/level-up-home-icon.svg",
    "./assets/home-icons/elevate-gradient.png",
    "./assets/onboarding-choices/goal-build-muscle.webp",
    "./assets/onboarding-choices/goal-lose-body-fat.webp",
    "./assets/onboarding-choices/goal-recomposition.webp",
    "./assets/onboarding-choices/goal-get-stronger.webp",
    "./assets/onboarding-choices/goal-maintain-perform.webp",
    "./assets/onboarding-choices/experience-new.webp",
    "./assets/onboarding-choices/experience-some.webp",
    "./assets/onboarding-choices/experience-experienced.webp",
    "./assets/onboarding-choices/experience-advanced.webp",
    "./assets/body-fat-female-grid-v1.webp",
    "./assets/icons/icon-192.png",
    "./assets/icons/icon-384.png",
    "./assets/icons/icon-512.png",
    "./assets/icons/icon-1024.png",
    "./assets/icons/icon-maskable-512.png",
    "./assets/icons/icon-maskable-1024.png",
    "./assets/icons/apple-touch-icon-180.png",
    "./assets/level-up-splash-classic-fullbleed-2026-09-09.webp",
    "./assets/level-up-splash-arctic-fullbleed-2026-09-09.webp",
    "./assets/level-up-splash-pure-fullbleed-2026-09-09.webp",
    "./assets/level-up-splash-ocean-fullbleed-2026-09-09.webp",
    "./assets/level-up-splash-midnight-fullbleed-2026-09-09.webp",
    "./assets/level-up-splash-slate-fullbleed-2026-09-09.webp",
    "./assets/level-up-splash-pulse-fullbleed-2026-09-09.webp"
];

function isLocalAsset(value) {
    if (!value || /^(?:data:|blob:|https?:|\/\/|#)/i.test(value)) return false;
    return true;
}

function assetUrlsFromHtml(html) {
    const urls = new Set(CORE_ASSETS.map(path => new URL(path, self.registration.scope).href));
    const attributePattern = /(?:href|src)=["']([^"']+)["']/gi;
    let match;
    while ((match = attributePattern.exec(html))) {
        if (!isLocalAsset(match[1])) continue;
        const url = new URL(match[1], self.registration.scope);
        if (url.origin === self.location.origin) urls.add(url.href);
    }
    return [...urls];
}

function referencedAssetUrls(content, baseUrl, contentType = "") {
    const references = [];
    const patterns = [];
    if (contentType.includes("javascript") || /\.m?js(?:\?|$)/i.test(baseUrl)) {
        patterns.push(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["']([^"']+)["']/gi);
    }
    if (contentType.includes("css") || /\.css(?:\?|$)/i.test(baseUrl)) {
        patterns.push(/url\(\s*["']?([^"')]+)["']?\s*\)/gi);
    }
    for (const pattern of patterns) {
        let match;
        while ((match = pattern.exec(content))) {
            if (!isLocalAsset(match[1])) continue;
            const url = new URL(match[1], baseUrl);
            if (url.origin === self.location.origin) references.push(url.href);
        }
    }
    return references;
}

async function cacheAssetTree(seedUrls, cache) {
    const queued = [...new Set(seedUrls)];
    const visited = new Set();
    while (queued.length) {
        const batch = queued.splice(0, 8).filter(url => !visited.has(url));
        batch.forEach(url => visited.add(url));
        const discoveries = await Promise.allSettled(batch.map(async url => {
            const assetResponse = await fetch(url, { cache: "reload" });
            if (!assetResponse.ok || assetResponse.type === "opaque") return [];
            await cache.put(url, assetResponse.clone());
            const contentType = assetResponse.headers.get("content-type") || "";
            if (!contentType.includes("javascript") && !contentType.includes("css")) return [];
            const content = await assetResponse.text();
            return referencedAssetUrls(content, url, contentType);
        }));
        for (const result of discoveries) {
            if (result.status !== "fulfilled") continue;
            for (const url of result.value) {
                if (!visited.has(url) && !queued.includes(url)) queued.push(url);
            }
        }
    }
}

async function cacheFreshAppShell() {
    const cache = await caches.open(SHELL_CACHE);
    const indexUrl = new URL("./index.html", self.registration.scope);
    const response = await fetch(indexUrl, { cache: "reload" });
    if (!response.ok) throw new Error(`App shell request failed: ${response.status}`);
    const html = await response.clone().text();
    await cache.put(indexUrl, response.clone());
    await cache.put(new URL("./", self.registration.scope), response.clone());
    const seedUrls = assetUrlsFromHtml(html).filter(url => url !== indexUrl.href);
    await cacheAssetTree(seedUrls, cache);
}

self.addEventListener("install", event => {
    event.waitUntil(cacheFreshAppShell().then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        const cacheNames = await caches.keys();
        await Promise.all(
            cacheNames
                .filter(name => name.startsWith(CACHE_PREFIX) && ![SHELL_CACHE, RUNTIME_CACHE].includes(name))
                .map(name => caches.delete(name))
        );
    })());
});

async function networkFirst(request, fallbackToShell = false) {
    const cache = await caches.open(RUNTIME_CACHE);
    try {
        const forceFresh = fallbackToShell || request.destination === "script" || request.destination === "style";
        const response = await fetch(request, forceFresh ? { cache: "reload" } : undefined);
        if (response.ok && response.type !== "opaque") await cache.put(request, response.clone());
        return response;
    } catch (error) {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (fallbackToShell) {
            const indexUrl = new URL("./index.html", self.registration.scope);
            const shell = await caches.match(indexUrl);
            if (shell) return shell;
        }
        throw error;
    }
}

self.addEventListener("fetch", event => {
    const { request } = event;
    if (request.method !== "GET" || request.headers.has("range")) return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    if (request.mode === "navigate") {
        event.respondWith(networkFirst(request, true));
        return;
    }
    // Hashed preview assets are safe to reuse without a network round trip.
    if (/\/assets\/exercise-thumbnails\/[a-f0-9]{14}\.webp$/.test(url.pathname) || /\/assets\/equipment-art\/[a-z-]+-v\d+\.webp$/.test(url.pathname)) {
        event.respondWith((async () => {
            const cached = await caches.match(request);
            return cached || networkFirst(request);
        })());
        return;
    }
    event.respondWith(networkFirst(request));
});

self.addEventListener("notificationclick", event => {
    event.notification.close();
    event.waitUntil(
        clients.matchAll({ type: "window", includeUncontrolled: true }).then(async windows => {
            const existing = windows.find(client => "focus" in client);
            if (existing) {
                await existing.focus();
                existing.postMessage({ type: "levelup:open-active-workout" });
                return existing;
            }
            return clients.openWindow("./?resumeWorkout=1");
        })
    );
});
