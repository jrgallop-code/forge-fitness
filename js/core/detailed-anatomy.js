// Full-body artwork experiment only. Set false to restore all previous renderers.
import { MASKS } from "./detailed-anatomy-masks.js";
export const DETAILED_BODY_TEST = true;
export const DETAILED_OVERLAY_OPACITY = .68;
const PX2MM = 25.4 / 96;
export const BODY_WIDTH = 1365 * PX2MM;
export const BODY_HEIGHT = 2048 * PX2MM;
// Trim only the shared transparent side margins (actual alpha bounds across
// all 8 assets are x=186..1179). Retain the full-height coordinate system.
export const BODY_DISPLAY_WIDTH_PX = 1100;
export const BODY_VIEWBOX = `${(1365-BODY_DISPLAY_WIDTH_PX)*PX2MM/2} 0 ${BODY_DISPLAY_WIDTH_PX*PX2MM} ${BODY_HEIGHT}`;
const GROUP = {
  chest: "Chest", shoulders: "Shoulders", biceps: "Biceps", triceps: "Triceps",
  forearms: "Forearms", abs: "Core", obliques: "Core", serratus: "Core",
  upper_back: "Back", lats: "Back", lower_back: "Back", glutes: "Glutes",
  quads: "Quads", adductors: "Adductors", hamstrings: "Hamstrings", calves: "Calves",
  // Level Up groups the visible lower leg as Calves. Include the anterior
  // shin masks for display only; this does not award extra exercise credit.
  tibialis: "Calves"
};
export function detailedMasks(sex, side) {
  const selected = sex === "female" ? "female" : "male";
  return MASKS[selected][side === "back" ? "back" : "front"].flatMap(mask => {
    const group = mask.group === "shoulders" && side === "back" ? "Rear Delts" : GROUP[mask.group];
    if (!group) return [];
    return [{ ...mask, muscle: group }];
  });
}
export function detailedImagePath(sex, side, theme) {
  return `assets/detailed-anatomy/${sex === "female" ? "female" : "male"}-${side === "back" ? "back" : "front"}-${theme === "light" ? "light" : "dark"}.webp`;
}
function escapeAttr(value) { return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
export function detailedPaths(sex, side, attributes) {
  return detailedMasks(sex, side).map((mask, index) => {
    const attr = attributes(mask.muscle, index);
    if (attr == null) return "";
    const offset = mask.offset;
    const transform = offset && (offset.x || offset.y) ? ` transform="translate(${(offset.x || 0)*PX2MM} ${(offset.y || 0)*PX2MM})"` : "";
    return `<path data-detailed-mask="${escapeAttr(mask.id)}" d="${escapeAttr(mask.d)}"${transform} ${attr}/>`;
  }).join("");
}
function bodyImage(href, extra = "") {
  return `<image href="${escapeAttr(href)}" x="0" y="0" width="${BODY_WIDTH}" height="${BODY_HEIGHT}" preserveAspectRatio="xMidYMid meet" ${extra}/>`;
}
// Both theme variants share exactly the same coordinate space. Theme changes
// switch the base image using CSS without rerendering the calculated overlays.
export function detailedBodyMarkup(sex, side, className, label, attributes) {
  return `<svg class="${escapeAttr(className)} levelup-detailed-anatomy" data-detailed-sex="${escapeAttr(sex)}" data-detailed-side="${escapeAttr(side)}" viewBox="${BODY_VIEWBOX}" role="img" aria-label="${escapeAttr(label)}">${bodyImage(detailedImagePath(sex,side,"light"),'class="detailed-body-light"')}${bodyImage(detailedImagePath(sex,side,"dark"),'class="detailed-body-dark"')}<g class="detailed-anatomy-overlays" opacity="${DETAILED_OVERLAY_OPACITY}">${detailedPaths(sex,side,attributes)}</g></svg>`;
}
// Canvas-sharing requires a self-contained SVG; the local image is embedded
// by the caller so WKWebView never needs to resolve an external SVG image.
export function detailedExportSvg(sex, side, dataUrl, attributes) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${BODY_DISPLAY_WIDTH_PX}" height="2048" viewBox="${BODY_VIEWBOX}">${bodyImage(dataUrl)}<g opacity="${DETAILED_OVERLAY_OPACITY}">${detailedPaths(sex,side,attributes)}</g></svg>`;
}
