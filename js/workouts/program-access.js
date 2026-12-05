import { simulatorAvailable, membershipMode, isSimulatedLocked, openProPreview } from "../core/membership-simulator.js";

// Explicit editorial selection. Default to Free; original and imported personal routines remain free.
const PRO_IDS = new Set(["hypertrophy-lab","stimulus-protocol","adaptive-overload","sleeve-splitter","wingspan","glute-strength-specialization","golden-era-antagonist-supersets","high-intensity-mass-rotation","eight-time-heavy-mass","classic-physique-ppl","olympia-delt-specialization","god-of-thunder-mass","reacher-power-build","beast-back-specialization","four-time-olympia-volume","seven-time-physique-detail","quad-legend-specialization","predator-back-detail","dragon-slayer-arms","mountain-dog-hypertrophy"]);
export function programTier(plan) {
    const id = String(plan?.sourceTemplateId || plan?.id || "");
    return id.startsWith("signature-") || PRO_IDS.has(id) || plan?.catalogueCategory === "signature" || plan?.accessTier === "pro" ? "pro" : "free";
}
export function programTierVisible() { return simulatorAvailable() && membershipMode() !== "off"; }
export function programLocked(plan) { return isSimulatedLocked() && programTier(plan) === "pro"; }
export function allowProgramAction(plan) { if (!programLocked(plan)) return true; openProPreview("Premium workout programs"); return false; }
export function programTierBadge(plan) {
    if (!programTierVisible()) return "";
    const tier = programTier(plan);
    return '<span class="program-tier-chip is-'+tier+'" aria-label="'+(tier==="pro"?"Pro program":"Free program")+'">'+tier.toUpperCase()+'</span>';
}
