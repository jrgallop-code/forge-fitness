import { simulatorAvailable, membershipMode, isSimulatedLocked, openProPreview } from "../core/membership-simulator.js";

// Curated catalogue: 20 starter programs remain Free. Explicit IDs protect personal and imported routines from accidental paywalls.
const FREE_IDS = new Set(["full-body-foundation","upper-lower-balanced","ppl-compact","two-day-full-body-gym-hypertrophy","two-day-dumbbell-only-full-body","bodyweight-no-equipment-foundation","three-day-full-body-home-hypertrophy","four-day-upper-lower-express","five-day-ppl-upper-lower","stronglifts-5x5-adapted","phul-adapted","metallicadpa-ppl-adapted","glute-foundations","the-booty-maker","busy-dad","minimum-effective-dose","the-comeback","strength-iron-foundations","two-day-strength-cardio-starter","four-day-cardio-fitness-builder"]);
const PRO_IDS = new Set(["adaptive-overload","aesthetic-golden-proportions","amazon-hero-athletic-strength","amazon-warrior-conditioning","assassin-strength-conditioning","beast-back-specialization","blade-consistency-split","bodyweight-four-day-upper-lower","bodyweight-two-day-full-body","boxing-corner-athletic","bronze-age-warrior-mass","classic-physique-ppl","classic-stage-detail","comic-vigilante-strength","cosmic-captain-strength","cosmic-hero-foundation","cosmic-king-muscle","dragon-slayer-arms","eight-time-heavy-mass","eight-time-symmetry-split","fight-club-lean-definition","first-avenger-build","five-day-balanced-gym-cardio","five-day-cardio-variety","five-day-home-dumbbell-cardio","four-day-bodyweight-upper-lower","four-day-dumbbell-upper-lower","four-day-gym-muscle-cardio-balance","four-day-strength-endurance","four-time-olympia-volume","fullness-and-density","galactic-titan-mass","galactic-warrior-conditioning","glute-strength-specialization","god-of-thunder-mass","golden-era-antagonist-supersets","grainy-hardness-split","heavy-duty-rotation","high-intensity-mass-rotation","home-glute-sculpt","hulking-classic-mass","hypertrophy-lab","iron-anywhere","jungle-lord-athletic","jungle-veteran-strength","king-snake-mass","level-up-circuit-bodyweight","level-up-circuit-dumbbells","level-up-circuit-upper","lifeguard-physique","martial-arts-hero-strength","masked-villain-strength","mercenary-hero-muscle","metropolis-hero-mass","mighty-heroine-strength","mma-warrior-build","monster-hunter-athletic-muscle","monster-slayer-athletic","mountain-dog-hypertrophy","mutant-strength","myth-era-mass","natural-ascension","ocean-warrior-strength","olympia-delt-specialization","philadelphia-boxer-conditioning","physical-culture-foundation","predator-back-detail","pro-back-dominion","pro-built-to-last","pro-chest-armour","pro-engine-iron","pro-femme-fortis","pro-glute-goddess","pro-gravity-defied","pro-maximum-minimum","pro-titan-protocol","pro-v-taper-project","project-peach","quad-legend-specialization","reacher-power-build","relic-raider-athletic","ringside-champion","road-house-fighter","sardinian-power-physique","secret-agent-athletic","seven-time-physique-detail","signature-classic-crown","signature-glute-architecture","signature-golden-iron","signature-intensity-forge","signature-mass-foundry","signature-precision-hypertrophy","signature-quad-dynasty","signature-steel-silhouette","silver-era-powerbuilding","sleeve-splitter","southpaw-boxing-strength","spartan-300-challenge","star-lord-athletic-muscle","stimulus-protocol","strength-1rm-project","strength-bench-breaker","strength-big-three","strength-deadlift-dynasty","strength-heavy-metal","strength-limit-breaker","strength-power-mass","strength-primal-force","strength-squat-dominion","sultan-symmetry-split","three-day-bodyweight-home-progression","three-day-dumbbell-upper-lower-full-body","three-day-gym-strength-conditioning","three-day-push-pull-legs-express","three-day-upper-lower-full-body","two-day-bodyweight-strength-foundation","vampire-hunter-athletic","wakandan-queen-strength","web-slinger-athletic-strength","weekend-warrior","widow-combat-athletic","wingspan"]);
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
