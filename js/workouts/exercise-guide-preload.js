// Native iOS Form Guide preparation. Reuse the same HTMLVideoElement, not
// a second fetch or a second decoder for the same clip. Never play offscreen.
export const GUIDE_PRELOAD_LIMIT = 2;
const RETAIN_MS = 5 * 60 * 1000;

export function createGuideVideoPool({createVideo, park, limit = GUIDE_PRELOAD_LIMIT, retainMs = RETAIN_MS,
    setTimer = setTimeout, clearTimer = clearTimeout} = {}) {
    const entries = new Map();
    function dispose(video) {
        video.pause();
        video.removeAttribute("src");
        video.load(); // Cancel outstanding byte-range requests and free the decoder.
        video.remove();
    }
    function removeEntry(src, destroy = true) {
        const entry = entries.get(src);
        if (!entry) return null;
        entries.delete(src);
        clearTimer(entry.expiry);
        entry.video.removeEventListener("error", entry.error);
        if (destroy) dispose(entry.video);
        return entry.video;
    }
    function keep(src, video) {
        const prior = entries.get(src);
        if (prior?.video === video) return video;
        if (prior) removeEntry(src);
        while (entries.size >= limit) removeEntry(entries.keys().next().value);
        const error = () => removeEntry(src);
        const expiry = setTimer(() => removeEntry(src), retainMs);
        entries.set(src, {video, expiry, error});
        video.addEventListener("error", error, {once:true});
        return video;
    }
    return {
        get size() { return entries.size; },
        warm(src) {
            if (!src) return null;
            const old = entries.get(src);
            if (old) {
                // Most recently requested clips win when a different exercise is tapped.
                entries.delete(src);
                entries.set(src, old);
                return old.video;
            }
            const video = createVideo();
            video.muted = true;
            video.defaultMuted = true;
            video.playsInline = true;
            video.setAttribute("muted", "");
            video.setAttribute("playsinline", "");
            video.setAttribute("webkit-playsinline", "");
            video.preload = "auto";
            video.autoplay = false;
            video.controls = false;
            keep(src,video);
            park(video);
            video.src = src;
            return video;
        },
        take(src) {
            return removeEntry(src, false);
        },
        remember(src, video) {
            if (!src || !video || video.error || video.readyState < 2 || video.src !== src) {
                if (video) dispose(video);
                return false;
            }
            video.pause();
            video.autoplay = false;
            video.removeAttribute("autoplay");
            video.removeAttribute("poster");
            park(video);
            keep(src,video);
            return true;
        },
        dispose,
        clear() {
            for (const src of entries.keys()) removeEntry(src);
        }
    };
}

export function installGuideVideoPreloading({doc, win, resolveVideo}) {
    const isIOS = () => win.Capacitor?.isNativePlatform?.() && win.Capacitor?.getPlatform?.() === "ios";
    const permitted = () => isIOS() && !doc.hidden && win.navigator.onLine !== false &&
        !win.navigator.connection?.saveData && !/^(?:slow-)?2g$/.test(win.navigator.connection?.effectiveType || "");
    let host;
    const park = video => {
        if (!host?.isConnected) {
            host = doc.createElement("div");
            host.setAttribute("aria-hidden","true");
            host.inert = true;
            host.style.cssText = "position:fixed;left:-10000px;top:0;width:1px;height:1px;overflow:hidden;pointer-events:none;visibility:hidden";
            doc.body.appendChild(host);
        }
        host.appendChild(video);
    };
    const pool = createGuideVideoPool({createVideo: () => doc.createElement("video"), park});
    let scheduleTimer = null, secondTimer = null, intentTimer = null, epoch = 0, previous = null;
    let nextListener = null;
    function clearQueue() {
        epoch++;
        clearTimeout(scheduleTimer);
        clearTimeout(secondTimer);
        clearTimeout(intentTimer);
        if (nextListener) {
            nextListener.video.removeEventListener("loadeddata",nextListener.start);
            nextListener.video.removeEventListener("canplay",nextListener.start);
        }
        nextListener = null;
        scheduleTimer = secondTimer = intentTimer = null;
    }
    const warm = id => {
        if (!permitted() || !id) return null;
        const config = resolveVideo(id);
        return config?.src ? pool.warm(config.src) : null;
    };
    const visibleGuide = () => !!doc.querySelector(".exercise-guide-screen:not([hidden])");
    function scheduleWorkout({logger, currentId, nextId} = {}) {
        if (!permitted() || !logger?.isConnected || !currentId) return;
        const same = previous?.logger === logger && previous?.currentId === currentId && previous?.nextId === nextId;
        if (same) return;
        previous = {logger,currentId,nextId};
        clearQueue();
        const requestedEpoch = epoch;
        const usable = () => requestedEpoch === epoch && permitted() && logger.isConnected && !logger.hidden && !visibleGuide();
        // Let the logger finish rendering and processing the user's input first.
        scheduleTimer = setTimeout(() => {
            if (!usable()) return;
            const current = warm(currentId);
            if (!nextId || nextId === currentId) return;
            // Prepare the next clip only once the current one has a decoded
            // frame, so speculative traffic never competes with its startup.
            const start = () => {
                current?.removeEventListener("loadeddata",start);
                current?.removeEventListener("canplay",start);
                nextListener = null;
                if (usable()) secondTimer = setTimeout(() => { if (usable()) warm(nextId); }, 350);
            };
            if (!current || current.readyState >= 2) start();
            else {
                nextListener = {video:current,start};
                current.addEventListener("loadeddata",start,{once:true});
                current.addEventListener("canplay",start,{once:true});
            }
        }, 220);
    }
    // Exercise Library, workout logger and Program Builder use these exact
    // controls. Start on touch-down; a scroll gesture cancels the brief delay.
    function handleIntent(event) {
        if (!permitted()) return;
        const trigger = event.target?.closest?.("[data-library-guide], [data-manual-guide], .logger-form-guide-btn");
        if (!trigger) return;
        const id = trigger.dataset.libraryGuide || trigger.dataset.exerciseId || trigger.closest(".session-exercise-card")?.dataset.exerciseId;
        if (!id) return;
        clearTimeout(intentTimer);
        intentTimer = setTimeout(() => warm(id), 45);
    }
    function reset() {
        clearQueue();
        previous = null;
        pool.clear();
        host?.remove();
        host = null;
    }
    if (isIOS()) {
        const link = doc.createElement("link");
        link.rel = "preconnect";
        link.href = "https://media.leveluphypertrophy.com";
        doc.head.appendChild(link);
        doc.addEventListener("levelup:prepare-form-guide", event => scheduleWorkout(event.detail));
        doc.addEventListener("pointerdown",handleIntent,true);
        doc.addEventListener("pointercancel", () => clearTimeout(intentTimer),true);
        // All entry points also emit this event, including keyboard selection.
        // A pending speculative next clip must not displace the selected clip.
        doc.addEventListener("levelup:open-exercise-guide", event => {
            clearQueue();
            previous = null;
            warm(event.detail?.exerciseId);
        }, true);
        doc.addEventListener("visibilitychange", () => {
            if (doc.hidden) reset();
            else {
                const logger = doc.getElementById("workout-session-logger");
                const card = logger?.querySelector(".active-exercise-card");
                if (card && !logger.dataset.editingSessionId && !visibleGuide()) {
                    scheduleWorkout({logger,currentId:card.dataset.exerciseId,nextId:card.nextElementSibling?.dataset.exerciseId});
                }
            }
        });
        doc.addEventListener("levelup:profile-updated",reset);
        win.addEventListener("pagehide",reset);
    }
    return {
        take(config) { return isIOS() ? pool.take(config?.src) : null; },
        remember(config, video) {
            if (permitted()) pool.remember(config?.src,video);
            else pool.dispose(video);
        }
    };
}
