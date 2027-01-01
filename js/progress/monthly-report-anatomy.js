import { detailedBodyMarkup, detailedImagePath, detailedPaths, BODY_DISPLAY_WIDTH_PX, BODY_VIEWBOX, DETAILED_OVERLAY_OPACITY } from "../core/detailed-anatomy.js?v=body-test-2";

// Keep the existing monthly report semantics: highlight any muscle credited
// with sets, leave untrained muscles neutral. The shared detailed anatomy
// renderer supplies the translucent overlay and matching front/back masks.
function monthlyVolumeAttributes(rows, fill) {
    const active = new Set(rows.filter(row => Number(row.sets) > 0).map(row => row.name));
    return muscle => active.has(muscle) ? `fill="${fill}" stroke="none"` : null;
}

export function monthlyVolumeAnatomyMarkup(rows, sex, side) {
    const label = (side === "front" ? "Front" : "Back") + " monthly muscle volume";
    return detailedBodyMarkup(sex, side, "monthly-anatomy-svg", label, monthlyVolumeAttributes(rows, "var(--accent)"));
}

function imageFromUrl(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("The detailed muscle map could not be loaded."));
        img.src = src;
    });
}

// The report has a white print surface irrespective of the app's theme.
// Embed the light illustration and flatten the shared SVG to a PNG so
// the native PDF renderer has no external image/font or SVG-use dependencies.
export async function monthlyVolumePdfData(rows, sex, side) {
    const image = await imageFromUrl(detailedImagePath(sex, side, "light"));
    // Draw the bundled anatomy directly, then paint only the shared SVG
    // masks above it. This avoids nesting raster images inside an SVG in
    // WKWebView and keeps the source anatomy's proportions intact.
    const width = BODY_DISPLAY_WIDTH_PX;
    const height = 2048;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    const sourceWidth = image.naturalHeight * width / height;
    ctx.drawImage(image, (image.naturalWidth - sourceWidth) / 2, 0, sourceWidth, image.naturalHeight,
        0, 0, width, height);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${BODY_VIEWBOX}"><g opacity="${DETAILED_OVERLAY_OPACITY}">${detailedPaths(sex, side, monthlyVolumeAttributes(rows, "#175bb5"))}</g></svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    try {
        const composite = await imageFromUrl(url);
        ctx.drawImage(composite, 0, 0, width, height);
        return canvas.toDataURL("image/png");
    } finally {
        URL.revokeObjectURL(url);
    }
}
