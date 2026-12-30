import { EXERCISE_THUMBNAILS } from "./exercise-thumbnail-manifest.js";

// Reuse the same small, local images already used in exercise lists. Never
// substitute an unrelated exercise or request the full animation in advance.
export function getGuidePreview(exerciseId, config) {
    const sex = config?.sex === "female" ? "female" : "male";
    const images = EXERCISE_THUMBNAILS[exerciseId];
    const src = images?.[sex] || images?.male || images?.female || "";
    // Resolve to the root of the bundled Capacitor app, not a nested page.
    return src ? new URL(src, new URL("../../", import.meta.url)).href : "";
}

export function exerciseYoutubeSearchUrl(name) {
    const exerciseName = String(name || "").trim().replace(/\s+/g, " ");
    if (!exerciseName) return "";
    const url = new URL("https://www.youtube.com/results");
    url.searchParams.set("search_query", `how to perform ${exerciseName}`);
    return url.href;
}
