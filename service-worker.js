const CACHE_VERSION = "monthly-reports-dedicated-20261228-web-backup-ack-20261229-1-form-guide-preview-1-full-size-20261229-3-equipment-visual-20261229-4-usage-review-20270101-1";
const CACHE_PREFIX = "level-up-";
const SHELL_CACHE = `${CACHE_PREFIX}shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-${CACHE_VERSION}`;

const CORE_ASSETS = [
    "./js/workouts/equipment-visual-picker.js",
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
    "./css/pwa-splash-screen.css?v=traverse-launch-20261124",
    "./css/pwa-splash-spin.css?v=traverse-launch-20261124",
    "./css/appearance-themes.css?v=traverse-macros-20261124",
    "./js/core/appearance-theme.js?v=traverse-pwa-1",
    "./js/core/muscle-map-colors.js?v=traverse-pwa-1",
    "./js/core/pwa-gym-tools.js?v=stopwatch-blank-20261120",
    "./js/core/gym-tools-math.js",
    "./css/pwa-gym-tools.css?v=stopwatch-blank-20261120",
    "./js/core/pwa-quick-log.js?v=nav-side-log-20261123",
    "./css/pwa-quick-log.css?v=nav-stack-fix-20261124",
    "./js/dashboard/pwa-release-notes.js?v=theme-sync-20261120",
    "./css/pwa-release-notes.css?v=theme-sync-20261120",
    "./js/nutrition/food-nutrients.js",
    "./assets/food/category-12.webp",
    "./assets/food/category-15.webp",
    "./assets/food/category-20.webp",
    "./assets/food/category-4.webp",
    "./assets/food/guide-12.webp",
    "./assets/food/portion-1.webp",
    "./assets/food/category-8.webp",
    "./assets/food/guide-4.webp",
    "./assets/food/category-23.webp",
    "./assets/food/guide-11.webp",
    "./assets/food/guide-8.webp",
    "./assets/food/guide-3.webp",
    "./assets/food/portion-0.webp",
    "./assets/food/category-3.webp",
    "./assets/food/category-19.webp",
    "./assets/food/category-0.webp",
    "./assets/food/category-18.webp",
    "./assets/food/category-21.webp",
    "./assets/food/category-14.webp",
    "./assets/food/category-2.webp",
    "./assets/food/portion-3.webp",
    "./assets/food/guide-7.webp",
    "./assets/food/category-11.webp",
    "./assets/food/category-1.webp",
    "./assets/food/category-9.webp",
    "./assets/food/category-13.webp",
    "./assets/food/category-5.webp",
    "./assets/food/category-6.webp",
    "./assets/food/guide-1.webp",
    "./assets/food/guide-10.webp",
    "./assets/food/category-7.webp",
    "./assets/food/portion-2.webp",
    "./assets/food/category-17.webp",
    "./assets/food/guide-9.webp",
    "./assets/food/guide-2.webp",
    "./assets/food/category-22.webp",
    "./assets/food/guide-6.webp",
    "./assets/food/guide-0.webp",
    "./assets/food/guide-5.webp",
    "./assets/food/category-24.webp",
    "./assets/food/category-16.webp",
    "./assets/food/category-10.webp",
    "./css/food-portion-editor.css",
    "./js/nutrition/food-photo.js",
    "./js/nutrition/food-portion-units.js",
    "./js/nutrition/food-portion-editor.js",
    "./js/nutrition/food-macro-chart.js",
    "./js/nutrition/food-portion-guide-data.js",
    "./js/nutrition/food-counted-portions.js",

    "./css/circuit-round-logger.css?v=pwa-shared-oct09",
    "./css/feature-board.css?v=owner-feature-review-1",
    "./js/more/feature-board.js?v=owner-feature-review-1",
    "./js/nutrition/expenditure-changes-summary.js?v=expenditure-changes-1",
    "./css/lifting-goals.css?v=compact-dashboard-210",
    "./css/circuit-library.css",
    "./js/goals/lifting-goals-ui.js?v=balanced-goals-209",
    "./js/workouts/circuit-library.js",
    "./js/nutrition/calorie-range-card.js?v=calorie-range-1",
    "./",
    "./index.html",
    "./manifest.webmanifest",
    "./css/machine-profile.css?v=machine-profile-sheet-pwa-1",
    "./assets/games/gym-chopper/couch-potato-a.png?v=1",
    "./assets/games/gym-chopper/couch-potato-b.png?v=1",
    "./assets/games/gym-chopper/couch-potato-c.png?v=1",
    "./assets/games/gym-chopper/couch-potato-d.png?v=1",
    "./assets/games/gym-chopper/helicopter-a.png?v=1",
    "./assets/audio/arcade/menu-select.wav",
    "./assets/audio/arcade/game-start.wav",
    "./assets/audio/arcade/protein-pickup.wav",
    "./assets/audio/arcade/power-up.wav",
    "./assets/audio/arcade/whey-shot.wav",
    "./assets/audio/arcade/couch-hit.wav",
    "./assets/audio/arcade/ghost-crush.wav",
    "./assets/audio/arcade/enemy-explosion.wav",
    "./assets/audio/arcade/player-hit.wav",
    "./assets/audio/arcade/helicopter-rotor.wav",
    "./assets/audio/arcade/damage-grunt-1.wav",
    "./assets/audio/arcade/damage-grunt-2.wav",
    "./assets/audio/arcade/damage-grunt-3.wav",
    "./assets/audio/arcade/game-over-scream.wav",
    "./js/account/cloud-backup-history-ui.js?v=backup-history-ui-1",
    "./js/account/cloud-background-sync.js?v=usage-review-1",
    "./js/privacy/basic-engagement.js",
    "./js/privacy/analytics-consent.js",
    "./css/analytics-consent.css?v=app-review-privacy-1",
    "./js/analytics/product-state.js?v=user-demographics-1",
    "./js/core/body-composition.js?v=female-body-fat-ranges-1",
    "./js/core/muscle-map-colors.js?v=set-spectrum-1",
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
    "./css/monthly-report.css?v=pwa-monthly-reports-2",
    "./css/appearance-volume-goals-fix.css?v=appearance-volume-goals-3",
    "./js/more/body-composition-health-records.js?v=body-comp-health-records-2",
    "./js/more/interactive-workout-tutorial-v5.js?v=browser-form-guide-pointer-1",
    "./js/dashboard/workout-tutorial-prompt.js?v=workout-tutorial-prompt-2",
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
    "./js/nutrition/weekly-check-in-status.js?v=weekly-checkin-status-1-weekly-informational-checkin-1",
    "./js/nutrition/check-in-calendar.js?v=checkin-calendar-1-weekly-informational-checkin-1",
    "./js/nutrition/tdee-calorie-expenditure-carousel.js?v=energy-balance-range-3",
    "./js/nutrition/energy-balance-state.js?v=energy-balance-range-1",
    "./js/nutrition/tdee-energy-balance-summary.js?v=energy-balance-range-3",
    "./js/nutrition/tdee-expenditure-swipe-card.js?v=energy-card-height-1",
    "./assets/level-up-home-icon.svg",
    "./assets/level-up-mark-transparent.svg",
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
    // Content-addressed exercise thumbnails never need a new network round
    // trip on every guide or workout row. Keep all other requests unchanged.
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



