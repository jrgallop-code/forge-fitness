import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { exerciseYoutubeSearchUrl, getGuidePreview } from "../js/workouts/exercise-guide-media-utils.js";

test("YouTube search uses the full exercise name including punctuation", () => {
    for (const name of ["Dumbbell Bench Press", "Cable Fly & Press / Standing", "Élévation latérale"]) {
        const url = new URL(exerciseYoutubeSearchUrl(name));
        assert.equal(url.origin, "https://www.youtube.com");
        assert.equal(url.pathname, "/results");
        assert.deepEqual([...url.searchParams.keys()], ["search_query"]);
        assert.equal(url.searchParams.get("search_query"), "how to perform " + name);
    }
    assert.equal(exerciseYoutubeSearchUrl("   "), "");
});

test("preview uses the matching exercise and video variant when available", () => {
    assert.equal(getGuidePreview("dumbbell-bench-press", {sex: "male"}), new URL("../assets/exercise-thumbnails/a74dbe6233d4b9.webp", import.meta.url).href);
    assert.equal(getGuidePreview("dumbbell-bench-press", {sex: "female"}), new URL("../assets/exercise-thumbnails/20f6b1c9beb708.webp", import.meta.url).href);
    assert.equal(getGuidePreview("elliptical", {sex: "female"}), new URL("../assets/exercise-thumbnails/de26de557785ff.webp", import.meta.url).href);
    assert.equal(getGuidePreview("missing-exercise", {}), "");
});

test("normal startup is motion-first, with an illustration reserved for permanent failure", () => {
    const source = readFileSync("js/workouts/exercise-guide-videos.js", "utf8");
    assert.match(source, /createGuideMotionGate\(video, revealFrame\)/);
    assert.match(source, /video\.removeAttribute\("poster"\)/);
    assert.doesNotMatch(source, /video\.poster\s*=/);
    assert.match(source, /placeholder\.dataset\.failed = "true";\s*showFailurePreview\(\)/);
    assert.match(source, /queueMicrotask\(\(\) => enhanceGuides\(document\)\)/);
    assert.match(source, /video\.addEventListener\("playing", onPlaying\)/);
    assert.match(source, /stage\.dataset\.ready = "false"/);
    assert.match(source, /Demonstration unavailable\. See technique videos below\./);
    assert.match(source, /enhanceYoutubeLink\(screen, guideImage \|\| header, exerciseName\)/);
    assert.match(source, /enhanceYoutubeLink\(screen, card, exerciseName\)/);
    assert.match(source, /link\.target = "_blank"/);
    assert.match(source, /link\.rel = "noopener noreferrer"/);
    assert.match(source, /browser\.open\(\{ url: link\.href \}\)/);
});

test("cache-first policy is scoped to hashed exercise thumbnails, not MP4s", () => {
    const worker = readFileSync("service-worker.js", "utf8");
    assert.match(worker, /exercise-thumbnails\\\/\[a-f0-9\]\{14\}\\\.webp\$/);
    assert.match(worker, /return cached \|\| networkFirst\(request\)/);
    assert.match(worker, /request\.headers\.has\("range"\)/);
});

test("the still and playing video occupy the same full-size canvas without distortion", () => {
    const source = readFileSync("js/workouts/exercise-guide-videos.js", "utf8");
    const shared = source.match(/\.exercise-guide-video-card video,\s*\.exercise-guide-video-preview\s*\{([^}]+)\}/)?.[1];
    assert.ok(shared, "preview and video share a sizing rule");
    for (const rule of [/width: 100%/, /height: 100%/, /inset: 0/, /padding: 0/, /margin: 0/, /object-fit: contain/, /object-position: center/]) {
        assert.match(shared, rule);
    }
    const still = source.match(/\.exercise-guide-video-preview\s*\{([^}]+)\}/g)?.at(-1);
    assert.ok(still);
    assert.doesNotMatch(still, /padding:|object-fit:\s*(?:cover|fill)|transform:/);
    assert.match(source, /\.exercise-guide-video-placeholder\[data-preview="true"\]\s*\{\s*background: #fff/);
    assert.match(source, /\.exercise-guide-video-card video\s*\{[^}]*background: #fff/);
    assert.match(source, /placeholder\.dataset\.failed = "true"/);
});
