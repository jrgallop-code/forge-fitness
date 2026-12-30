import { getAllExercises } from "./exercise-library.js?v=exercise-library-guides-1";
import { expandedExercises } from "./exercise-library-expansion.js?v=exercise-library-expansion-video-1";
import { getFormGuideVideo } from "./exercise-guide-video-resolver.js?v=uploaded-form-videos-2";

import { getGuidePreview, exerciseYoutubeSearchUrl } from "./exercise-guide-media-utils.js?v=1";

import { createGuideMotionGate } from "./exercise-guide-motion-gate.js?v=1";
import { installGuideVideoPreloading } from "./exercise-guide-preload.js?v=1";

const preloading = installGuideVideoPreloading({doc:document,win:window,resolveVideo:getFormGuideVideo});
const mountedVideoCards = new Map();
const startVideoCard = new WeakMap();
const STYLE_ID = "level-up-form-guide-video-styles";

function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
        .exercise-guide-video-card {
            margin: 14px 0 6px;
            overflow: hidden;
            border: 1px solid rgba(255,255,255,.11);
            border-radius: 16px;
            background: #050506;
        }

        .exercise-guide-video-label {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            padding: 10px 12px 8px;
        }

        .exercise-guide-video-label strong {
            color: #f4f4f4;
            font-size: 12px;
            line-height: 1.2;
        }

        .exercise-guide-video-label span {
            color: #8f8f94;
            font-size: 9px;
            font-weight: 800;
            letter-spacing: .08em;
            text-transform: uppercase;
        }

        .exercise-guide-video-stage {
            position: relative;
            width: 100%;
            aspect-ratio: 16 / 9;
            max-height: 280px;
            overflow: hidden;
            background: #fff;
        }

        .exercise-guide-video-card video,
        .exercise-guide-video-preview {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            object-fit: contain;
            object-position: center;
        }

        .exercise-guide-video-card video {
            display: block;
            background: #fff;
        }

        .exercise-guide-video-stage[data-ready="true"] .exercise-guide-video-placeholder {
            display: none;
        }

        .exercise-guide-video-placeholder {
            position: absolute;
            inset: 0;
            display: grid;
            place-items: center;
            overflow: hidden;
            background: #fff;
            color: #49515d;
            z-index: 2;
        }

        /* List thumbnails use a light-grey square backing. Fit the still at
           the full stage height and merge that backing with the white animation
           canvas, so the figure does not grow or acquire dark side margins. */
        .exercise-guide-video-placeholder[data-preview="true"] {
            background: #fff;
        }

        .exercise-guide-video-preview {
            display: block;
            filter: brightness(1.045);
        }


        .exercise-guide-video-status {
            position: relative;
            align-self: end;
            max-width: calc(100% - 20px);
            margin: 0 10px 8px;
            padding: 5px 10px;
            border-radius: 6px;
            background: #15171b;
            color: #e2e5eb;
            font-size: 11px;
            text-align: center;
        }

        .exercise-guide-video-placeholder:not([data-preview="true"]) .exercise-guide-video-status {
            align-self: center;
            background: transparent;
            color: #49515d;
        }
        .exercise-guide-video-retry {
            position: relative;
            min-height: 44px;
            padding: 8px 18px;
            border-radius: 8px;
            border: 1px solid #3478f6;
            color: #175bb5;
            background: #fff;
            font: inherit;
        }
        .exercise-guide-video-retry[hidden] { display: none !important; }

        .exercise-guide-screen .exercise-guide-youtube-link {
            display: inline-flex;
            width: fit-content;
            max-width: 100%;
            min-height: 44px;
            box-sizing: border-box;
            align-items: center;
            gap: 8px;
            padding: 6px 8px;
            margin: 0 0 10px;
            color: inherit;
            font-size: 13px;
            font-weight: 600;
            text-decoration: none;
            border-radius: 8px;
        }

        .exercise-guide-youtube-link:focus-visible {
            outline: 2px solid #3478f6;
            outline-offset: 2px;
        }

        .exercise-guide-youtube-icon {
            display: inline-grid;
            flex: 0 0 22px;
            width: 22px;
            height: 15px;
            place-items: center;
            background: #ff0033;
            border-radius: 5px;
        }

        .exercise-guide-youtube-icon::after {
            content: "";
            width: 0;
            height: 0;
            border-top: 4px solid transparent;
            border-bottom: 4px solid transparent;
            border-left: 6px solid white;
        }

        .exercise-guide-youtube-external { font-size: 12px; opacity: .65; }

        .exercise-guide-video-card video::-webkit-media-controls,
        .exercise-guide-video-card video::-webkit-media-controls-enclosure,
        .exercise-guide-video-card video::-webkit-media-controls-panel,
        .exercise-guide-video-card video::-webkit-media-controls-play-button,
        .exercise-guide-video-card video::-webkit-media-controls-start-playback-button {
            display: none !important;
            -webkit-appearance: none;
        }

        @media (max-width: 430px) {
            .exercise-guide-video-stage {
                max-height: 230px;
            }
        }
    `;
    document.head.appendChild(style);
}

function normalizeGuideName(value) {
    return String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[–—]/g, "-")
        .replace(/\s+/g, " ");
}

function exerciseIdForGuide(screen) {
    const explicitId = String(screen?.dataset?.exerciseId || "").trim();
    if (explicitId) return explicitId;

    const title = screen?.querySelector(".exercise-guide-header h2")?.textContent?.trim();
    if (!title) return "";

    const normalizedTitle = normalizeGuideName(title);
    const exercise = [
        ...expandedExercises,
        ...getAllExercises()
    ].find(candidate => normalizeGuideName(candidate?.name) === normalizedTitle);

    return exercise?.id || "";
}

function createVideoCard(exerciseId, config) {
    const figure = document.createElement("figure");
    figure.className = "exercise-guide-video-card";
    figure.dataset.formGuideVideo = exerciseId;
    figure.dataset.formGuideSrc = config.src;
    figure.innerHTML = `
        <figcaption class="exercise-guide-video-label">
            <strong>Form demonstration</strong>
            <span>Loading video…</span>
        </figcaption>
    `;

    if (config.credits) {
        const credit = document.createElement("figcaption");
        credit.className = "exercise-guide-video-credits";
        credit.style.cssText = "padding:8px 12px;font-size:11px;line-height:1.5;color:#8f8f94";
        const source = document.createElement("a");
        source.href = config.credits.sourcePage;
        source.textContent = `${config.credits.author} / wger`;
        const license = document.createElement("a");
        license.href = config.credits.licenseUrl;
        license.textContent = config.credits.license;
        credit.append(source, " · ", license, `. ${config.credits.changes}`);
        figure.append(credit);
    }

    const stage = document.createElement("div");
    stage.className = "exercise-guide-video-stage";
    stage.dataset.ready = "false";

    const placeholder = document.createElement("div");
    placeholder.className = "exercise-guide-video-placeholder";
    const status = document.createElement("span");
    status.className = "exercise-guide-video-status";
    status.setAttribute("role", "status");
    status.textContent = "Loading demonstration…";
    // A still is only offered after a permanent video failure, never while
    // loading a playable demonstration. Do not assign a poster at all.
    const showFailurePreview = () => {
        const previewSrc = getGuidePreview(exerciseId, config);
        if (!previewSrc || placeholder.querySelector("img")) return;
        const preview = document.createElement("img");
        preview.className = "exercise-guide-video-preview";
        preview.alt = "Static exercise illustration (video unavailable)";
        preview.decoding = "async";
        const previewLoaded = () => {
            if (preview.naturalWidth > 0) placeholder.dataset.preview = "true";
        };
        preview.addEventListener("load", previewLoaded, {once:true});
        preview.addEventListener("error", () => preview.remove(), {once:true});
        preview.src = previewSrc;
        if (preview.complete) previewLoaded();
        placeholder.prepend(preview);
    };
    placeholder.appendChild(status);
    const retry = document.createElement("button");
    retry.className = "exercise-guide-video-retry";
    retry.type = "button";
    retry.hidden = true;
    retry.textContent = "Play demonstration";
    placeholder.appendChild(retry);

    const preparedVideo = preloading.take(config);
    const video = preparedVideo || document.createElement("video");
    video.removeAttribute("poster");
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = "auto";
    video.controls = false;
    video.setAttribute("muted", "");
    video.setAttribute("autoplay", "");
    video.setAttribute("loop", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("disablepictureinpicture", "");
    video.removeAttribute("controls");
    video.setAttribute("aria-label", `${exerciseId.replaceAll("-", " ")} form demonstration`);

    const captionStatus = figure.querySelector(".exercise-guide-video-label span");
    captionStatus?.setAttribute("aria-live", "polite");
    const setCaption = text => {
        if (captionStatus && captionStatus.textContent !== text) captionStatus.textContent = text;
    };
    const revealFrame = () => {
        stage.dataset.ready = "true";
        retry.hidden = true;
        setCaption("Looping example");
    };
    const motion = createGuideMotionGate(video, revealFrame);
    const onPlaying = () => {
        retry.hidden = true;
        motion.onPlaying();
        if (stage.dataset.ready === "true") setCaption("Looping example");
    };
    const onTimeUpdate = () => motion.onTimeUpdate();
    const resumePlayback = () => {
        if (!video.isConnected || figure.dataset.formGuideFailed === "true") return;
        void video.play().catch(error => {
            if (error?.name !== "NotAllowedError" || !video.isConnected || stage.dataset.ready === "true") return;
            status.textContent = "Tap to start the demonstration.";
            retry.hidden = false;
            setCaption("Tap to play");
        });
    };
    retry.addEventListener("click", resumePlayback);
    // loadeddata only means the decoder has a static first frame. Wait
    // for actual playback advancement before uncovering the video.
    video.addEventListener("loadeddata", resumePlayback);
    video.addEventListener("canplay", resumePlayback);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("timeupdate", onTimeUpdate);
    const onWaiting = () => {
        if (stage.dataset.ready === "true") setCaption("Buffering…");
    };
    const onEnded = () => {
        video.currentTime = 0;
        resumePlayback();
    };
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("ended", onEnded);

    const handleVideoError = () => {
        stage.dataset.ready = "false";
        motion.reset();
        retry.hidden = true;
        status.textContent = "Loading demonstration…";
        setCaption("Loading video…");
        if (
            config.fallbackSrc &&
            video.dataset.formGuideFallbackTried !== "true" &&
            video.src !== config.fallbackSrc
        ) {
            video.dataset.formGuideFallbackTried = "true";
            video.src = config.fallbackSrc;
            video.load();
            return;
        }

        figure.dataset.formGuideFailed = "true";
        setCaption("Video unavailable");
        motion.dispose();
        placeholder.dataset.failed = "true";
        showFailurePreview();
        status.textContent = "Demonstration unavailable. See technique videos below.";
        video.removeEventListener("error", handleVideoError);
    };

    video.addEventListener("error", handleVideoError);

    stage.append(video, placeholder);
    figure.appendChild(stage);
    // Reuse the warmed element and buffered source; never reset it to a
    // still. The motion gate is the sole path that reveals the video.
    if (!preparedVideo) video.src = config.src;
    startVideoCard.set(figure, resumePlayback);
    mountedVideoCards.set(figure, () => {
        motion.dispose();
        retry.removeEventListener("click", resumePlayback);
        video.removeEventListener("loadeddata", resumePlayback);
        video.removeEventListener("canplay", resumePlayback);
        video.removeEventListener("playing", onPlaying);
        video.removeEventListener("timeupdate", onTimeUpdate);
        video.removeEventListener("waiting", onWaiting);
        video.removeEventListener("ended", onEnded);
        video.removeEventListener("error", handleVideoError);
        delete video.dataset.formGuideFallbackTried;
        preloading.remember(config, video);
    });
    return figure;
}

function enhanceYoutubeLink(screen, anchor, exerciseName) {
    const url = exerciseYoutubeSearchUrl(exerciseName);
    let link = screen.querySelector(".exercise-guide-youtube-link");
    if (!url) {
        link?.remove();
        return;
    }
    if (!link) {
        link = document.createElement("a");
        link.className = "exercise-guide-youtube-link";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.addEventListener("click", event => {
            const capacitor = window.Capacitor;
            const browser = capacitor?.Plugins?.Browser;
            if (!capacitor?.isNativePlatform?.() || !browser?.open) return;
            // On the packaged iOS app, use its existing browser plugin rather
            // than relying on WKWebView to create a new window.
            event.preventDefault();
            void browser.open({ url: link.href }).catch(() => {
                window.open(link.href, "_blank", "noopener,noreferrer");
            });
        });
        link.innerHTML = '<span class="exercise-guide-youtube-icon" aria-hidden="true"></span><span>YouTube technique videos</span><span class="exercise-guide-youtube-external" aria-hidden="true">↗</span>';
    }
    if (link.href !== url) {
        link.href = url;
        link.setAttribute("aria-label", `Search YouTube for how to perform ${exerciseName} (opens externally)`);
    }
    if (anchor.nextElementSibling !== link) anchor.insertAdjacentElement("afterend", link);
}

function enhanceGuide(screen) {
    if (!(screen instanceof Element) || !screen.matches(".exercise-guide-screen")) return;

    const exerciseId = exerciseIdForGuide(screen);
    const config = getFormGuideVideo(exerciseId);
    const existing = screen.querySelector(".exercise-guide-video-card");

    ensureStyles();
    const header = screen.querySelector(".exercise-guide-header");
    if (!header) return;
    const exerciseName = header.querySelector("h2")?.textContent?.trim() || "";
    if (!config) {
        existing?.remove();
        const guideImage = screen.querySelector(".exercise-guide-hero-figure");
        enhanceYoutubeLink(screen, guideImage || header, exerciseName);
        return;
    }

    const card = existing?.dataset.formGuideVideo === exerciseId && existing?.dataset.formGuideSrc === config.src
        ? existing
        : createVideoCard(exerciseId, config);

    if (existing && existing !== card) existing.remove();

    // Keep the demonstration directly beneath the exercise title. Other visual
    // enhancers may also insert after the header, so re-anchoring here preserves
    // the requested video-first Form Guide layout.
    if (header.nextElementSibling !== card) {
        header.insertAdjacentElement("afterend", card);
    }

    enhanceYoutubeLink(screen, card, exerciseName);
    const video = card.querySelector("video");
    if (card.dataset.formGuideFailed !== "true") {
        if (video?.paused) startVideoCard.get(card)?.();
    }
}

function enhanceGuides(root = document) {
    const screens = [];
    if (root instanceof Element && root.matches(".exercise-guide-screen")) screens.push(root);
    root.querySelectorAll?.(".exercise-guide-screen").forEach(screen => screens.push(screen));
    screens.forEach(enhanceGuide);
}

ensureStyles();
enhanceGuides(document);

let refreshQueued = false;
function queueGuideRefresh() {
    if (refreshQueued) return;
    refreshQueued = true;
    requestAnimationFrame(() => {
        refreshQueued = false;
        enhanceGuides(document);
    });
}

// Start the selected clip immediately when its guide is inserted. Also
// re-anchor the link if another guide enhancer inserts a hero image later.
const observer = new MutationObserver(mutations => {
    const screens = new Set();
    for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
            if (!(node instanceof Element)) continue;
            if (node.matches(".exercise-guide-screen")) screens.add(node);
            node.querySelectorAll(".exercise-guide-screen").forEach(screen => screens.add(screen));
            if (node.matches(".exercise-guide-hero-figure, .exercise-guide-header")) {
                const screen = node.closest(".exercise-guide-screen");
                if (screen) screens.add(screen);
            }
        }
    }
    screens.forEach(enhanceGuide);
    // Only reclaim removed guide cards, not ones moved during re-anchoring.
    for (const [card, dispose] of mountedVideoCards) {
        if (card.isConnected) continue;
        mountedVideoCards.delete(card);
        dispose();
    }
});
observer.observe(document.documentElement, {childList:true, subtree:true});

document.addEventListener("levelup:open-exercise-guide", () => queueMicrotask(() => enhanceGuides(document)));
function refreshForProfileChange() {
    queueGuideRefresh();
}

document.addEventListener("levelup:profile-updated", refreshForProfileChange);
document.addEventListener("levelup:nutrition-updated", refreshForProfileChange);
document.addEventListener("visibilitychange", () => {
    if (!document.hidden) queueGuideRefresh();
});
