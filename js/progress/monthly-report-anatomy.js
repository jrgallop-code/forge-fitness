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

// Each anatomy is printed at approximately 110 x 250 CSS pixels. 900px
// tall is over 3x print resolution; rendering the original 2048px PNGs
// made the document exceed the native 2.5 MB HTML payload limit.
export const PDF_ANATOMY_HEIGHT = 900;
export const PDF_ANATOMY_WIDTH = Math.round(BODY_DISPLAY_WIDTH_PX * PDF_ANATOMY_HEIGHT / 2048);
export const PDF_ANATOMY_MAX_CHARS = 180_000;
export const PDF_LOGO_MAX_CHARS = 24_000;

// JPEG has no alpha channel, so callers first draw on the PDF's white
// background. Bound the ASCII data URL (not only the raw image bytes).
// Try high quality at full print resolution before reducing quality/size.
export function encodePdfJpeg(canvas, maxChars) {
    for (const scale of [1, 0.8, 0.6, 0.45]) {
        let output = canvas;
        if (scale !== 1) {
            output = document.createElement("canvas");
            output.width = Math.max(1, Math.round(canvas.width * scale));
            output.height = Math.max(1, Math.round(canvas.height * scale));
            const context = output.getContext("2d");
            context.fillStyle = "#fff";
            context.fillRect(0, 0, output.width, output.height);
            context.drawImage(canvas, 0, 0, output.width, output.height);
        }
        for (const quality of [0.88, 0.76, 0.64]) {
            const data = output.toDataURL("image/jpeg", quality);
            if (data.startsWith("data:image/jpeg;base64,") && data.length <= maxChars) return data;
        }
    }
    throw new Error("The report artwork could not be compressed for PDF export.");
}

// The report has a white print surface irrespective of the app's theme.
// Composite the light image and vector masks into a compact, opaque JPEG.
// The in-app full-resolution anatomy and underlying set counts are unchanged.
export async function monthlyVolumePdfData(rows, sex, side) {
    const image = await imageFromUrl(detailedImagePath(sex, side, "light"));
    // Draw the bundled anatomy directly, then paint only the shared SVG
    // masks above it. This avoids nesting raster images inside an SVG in
    // WKWebView and keeps the source anatomy's proportions intact.
    const width = PDF_ANATOMY_WIDTH;
    const height = PDF_ANATOMY_HEIGHT;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    const sourceWidth = image.naturalHeight * BODY_DISPLAY_WIDTH_PX / 2048;
    ctx.drawImage(image, (image.naturalWidth - sourceWidth) / 2, 0, sourceWidth, image.naturalHeight,
        0, 0, width, height);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${BODY_VIEWBOX}"><g opacity="${DETAILED_OVERLAY_OPACITY}">${detailedPaths(sex, side, monthlyVolumeAttributes(rows, "#175bb5"))}</g></svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    try {
        const composite = await imageFromUrl(url);
        ctx.drawImage(composite, 0, 0, width, height);
        return encodePdfJpeg(canvas, PDF_ANATOMY_MAX_CHARS);
    } finally {
        URL.revokeObjectURL(url);
    }
}
