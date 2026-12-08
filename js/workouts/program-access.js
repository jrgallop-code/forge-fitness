import { simulatorAvailable, membershipMode, isSimulatedLocked, openProPreview } from "../core/membership-simulator.js";

// Explicit editorial selection. Default to Free; original and imported personal routines remain free.
const PRO_IDS = new Set(["strength-1rm-project","strength-bench-breaker","strength-squat-dominion","strength-deadlift-dynasty","strength-limit-breaker","hypertrophy-lab","stimulus-protocol","adaptive-overload","sleeve-splitter","wingspan","glute-strength-specialization","golden-era-antagonist-supersets","high-intensity-mass-rotation","eight-time-heavy-mass","classic-physique-ppl","olympia-delt-specialization","god-of-thunder-mass","reacher-power-build","beast-back-specialization","four-time-olympia-volume","seven-time-physique-detail","quad-legend-specialization","predator-back-detail","dragon-slayer-arms","mountain-dog-hypertrophy"]);
export function programTier(plan) {
    const id = String(plan?.sourceTemplateId || plan?.id || "");
    return id.startsWith("signature-") || PRO_IDS.has(id) || plan?.catalogueCategory === "signature" || plan?.accessTier === "pro" ? "pro" : "free";
}
export function programTierVisible() { return true; }
export function programLocked(plan) { return isSimulatedLocked() && programTier(plan) === "pro"; }
export function allowProgramAction(plan) { if (!programLocked(plan)) return true; openProPreview("Premium workout programs"); return false; }
export function programTierBadge(plan) {
    if (!programTierVisible()) return "";
    const tier = programTier(plan);
    return '<span class="program-tier-chip is-'+tier+'" aria-label="'+(tier==="pro"?"Pro program":"Free program")+'">'+tier.toUpperCase()+'</span>';
}

export function programAccessMessage(plan) {
    if (programTier(plan) === "free") return "Available with Level Up Free";
    if (programLocked(plan)) return "Unlock with Level Up Pro";
    switch (membershipMode()) {
        case "founder": return "Included with your lifetime Pro access";
        case "pro": return "Included with your Pro membership";
        case "trial": return "Included with your Pro trial";
        default: return "Level Up Pro program";
    }
}
