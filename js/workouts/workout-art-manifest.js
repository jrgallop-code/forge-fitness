import heroMaleArt from "./generated-art/hero-male.js?v=themed-workout-art-1";
import villainArt from "./generated-art/villain.js?v=themed-workout-art-1";
import bodybuilderArt from "./generated-art/bodybuilder.js?v=themed-workout-art-1";
import fighterArt from "./generated-art/fighter.js?v=themed-workout-art-1";

const unsplash = id => `https://unsplash.com/photos/${id}/download?force=true&w=1200`;

const ART_POOLS = {
    general: [
        "https://images.unsplash.com/photo-1745329532593-53a9ec306787?auto=format&fit=crop&w=1200&q=82",
        "https://images.unsplash.com/photo-1704223523204-504405c9331a?auto=format&fit=crop&w=1200&q=82",
        "https://images.unsplash.com/photo-1741478551825-e7e5c77a2247?auto=format&fit=crop&w=1200&q=82"
    ],
    bodybuilderMale: [
        unsplash("7kEpUPB8vNk"),
        unsplash("NJ_31LtPOU0"),
        unsplash("b-sz9vKfkrc"),
        unsplash("_XixBSI85gE")
    ],
    femaleStrength: [
        unsplash("SMWRje9f4uk"),
        unsplash("mZisJGLWtOM"),
        unsplash("O9PXp4h6kx4"),
        unsplash("6eRG8TFF0Iw")
    ],
    powerlifting: [
        "https://images.unsplash.com/photo-1541600383005-565c949cf777?auto=format&fit=crop&w=1200&q=82",
        unsplash("mZisJGLWtOM")
    ],
    bodyweightMale: [
        unsplash("WGPzWNn3RmY"),
        unsplash("wTWU_Rg2dWc")
    ],
    bodyweightFemale: [
        unsplash("VB6l0RBVQkc"),
        unsplash("6eRG8TFF0Iw")
    ],
    dumbbellMale: [
        unsplash("7kEpUPB8vNk"),
        unsplash("_XixBSI85gE")
    ],
    dumbbellFemale: [
        unsplash("O9PXp4h6kx4"),
        unsplash("SMWRje9f4uk")
    ],
    boxingMale: [
        unsplash("AknKXOJOsoA"),
        unsplash("fsH6E3PDpFQ")
    ],
    boxingFemale: [
        unsplash("fLFHS2RGIfk")
    ],
    athleticMale: [
        unsplash("WGPzWNn3RmY"),
        unsplash("AknKXOJOsoA"),
        "https://images.unsplash.com/photo-1772450014094-8ecd08c5a589?auto=format&fit=crop&w=1200&q=82"
    ],
    athleticFemale: [
        unsplash("VB6l0RBVQkc"),
        unsplash("SMWRje9f4uk"),
        unsplash("fLFHS2RGIfk")
    ],
    cinematicMale: [
        unsplash("NJ_31LtPOU0"),
        unsplash("b-sz9vKfkrc"),
        unsplash("7kEpUPB8vNk")
    ],
    cinematicFemale: [
        unsplash("SMWRje9f4uk"),
        unsplash("mZisJGLWtOM"),
        unsplash("6eRG8TFF0Iw")
    ],
    classicPhysique: [
        unsplash("NJ_31LtPOU0"),
        unsplash("7kEpUPB8vNk")
    ],
    backSpecialization: [
        unsplash("WGPzWNn3RmY"),
        unsplash("NJ_31LtPOU0")
    ],
    legSpecialization: [
        "https://images.unsplash.com/photo-1541600383005-565c949cf777?auto=format&fit=crop&w=1200&q=82",
        unsplash("mZisJGLWtOM")
    ]
};

const EXACT_ART_BY_ID = {
    "metropolis-hero-mass": { src: heroMaleArt, family: "cinematicMale" },
    "first-avenger-build": { src: heroMaleArt, family: "cinematicMale" },
    "mercenary-hero-muscle": { src: heroMaleArt, family: "cinematicMale" },
    "cosmic-king-muscle": { src: heroMaleArt, family: "cinematicMale" },
    "star-lord-athletic-muscle": { src: heroMaleArt, family: "cinematicMale" },

    "masked-villain-strength": { src: villainArt, family: "cinematicMale" },
    "bronze-age-warrior-mass": { src: villainArt, family: "cinematicMale" },
    "monster-slayer-athletic": { src: villainArt, family: "cinematicMale" },
    "jungle-lord-athletic": { src: villainArt, family: "cinematicMale" },
    "galactic-titan-mass": { src: villainArt, family: "cinematicMale" },

    "fight-club-lean-definition": { src: fighterArt, family: "boxingMale" },
    "philadelphia-boxer-conditioning": { src: fighterArt, family: "boxingMale" },
    "road-house-fighter": { src: fighterArt, family: "boxingMale" },
    "southpaw-boxing-strength": { src: fighterArt, family: "boxingMale" },
    "mma-warrior-build": { src: fighterArt, family: "boxingMale" },
    "martial-arts-hero-strength": { src: fighterArt, family: "boxingMale" },

    "four-time-olympia-volume": { src: bodybuilderArt, family: "bodybuilderMale" },
    "seven-time-physique-detail": { src: bodybuilderArt, family: "bodybuilderMale" },
    "myth-era-mass": { src: bodybuilderArt, family: "bodybuilderMale" },
    "hulking-classic-mass": { src: bodybuilderArt, family: "bodybuilderMale" },
    "reacher-power-build": { src: bodybuilderArt, family: "bodybuilderMale" },
    "beast-back-specialization": { src: bodybuilderArt, family: "bodybuilderMale" },
    "blade-consistency-split": { src: bodybuilderArt, family: "bodybuilderMale" },
    "predator-back-detail": { src: bodybuilderArt, family: "bodybuilderMale" },
    "fullness-and-density": { src: bodybuilderArt, family: "bodybuilderMale" }
};

const FAMILY_BY_ID = {
    "full-body-foundation": "general",
    "upper-lower-balanced": "general",
    "ppl-compact": "general",
    "two-day-full-body-gym-hypertrophy": "general",
    "two-day-dumbbell-only-full-body": "dumbbellMale",
    "two-day-bodyweight-strength-foundation": "bodyweightMale",

    "fight-club-lean-definition": "boxingMale",
    "bronze-age-warrior-mass": "cinematicMale",
    "philadelphia-boxer-conditioning": "boxingMale",
    "jungle-veteran-strength": "athleticMale",
    "metropolis-hero-mass": "cinematicMale",
    "monster-slayer-athletic": "cinematicMale",
    "first-avenger-build": "cinematicMale",
    "mercenary-hero-muscle": "cinematicMale",
    "galactic-titan-mass": "bodybuilderMale",
    "star-lord-athletic-muscle": "athleticMale",
    "road-house-fighter": "boxingMale",
    "southpaw-boxing-strength": "boxingMale",
    "mma-warrior-build": "boxingMale",
    "masked-villain-strength": "powerlifting",
    "secret-agent-athletic": "athleticMale",
    "reacher-power-build": "bodybuilderMale",
    "jungle-lord-athletic": "cinematicMale",
    "cosmic-king-muscle": "cinematicMale",
    "martial-arts-hero-strength": "athleticMale",
    "beast-back-specialization": "backSpecialization",

    "cosmic-captain-strength": "cinematicFemale",
    "amazon-warrior-conditioning": "cinematicFemale",
    "mighty-heroine-strength": "cinematicFemale",
    "widow-combat-athletic": "boxingFemale",
    "assassin-strength-conditioning": "boxingFemale",
    "vampire-hunter-athletic": "athleticFemale",
    "comic-vigilante-strength": "cinematicFemale",
    "wakandan-queen-strength": "cinematicFemale",
    "boxing-corner-athletic": "boxingFemale",
    "galactic-warrior-conditioning": "cinematicFemale",

    "four-time-olympia-volume": "bodybuilderMale",
    "seven-time-physique-detail": "bodybuilderMale",
    "eight-time-symmetry-split": "classicPhysique",
    "aesthetic-golden-proportions": "classicPhysique",
    "myth-era-mass": "bodybuilderMale",
    "heavy-duty-rotation": "powerlifting",
    "quad-legend-specialization": "legSpecialization",
    "hulking-classic-mass": "bodybuilderMale",
    "sardinian-power-physique": "classicPhysique",
    "silver-era-powerbuilding": "powerlifting",
    "blade-consistency-split": "bodybuilderMale",
    "predator-back-detail": "backSpecialization",
    "sultan-symmetry-split": "classicPhysique",
    "classic-stage-detail": "classicPhysique",
    "fullness-and-density": "bodybuilderMale"
};

function hashText(value) {
    return [...String(value || "")].reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

function inferFamily(plan) {
    const id = String(plan?.id || "").toLowerCase();
    const name = String(plan?.name || "").toLowerCase();
    const source = String(plan?.sourceLabel || "").toLowerCase();
    const type = String(plan?.trainingType || "").toLowerCase();
    const text = `${id} ${name} ${source} ${type}`;

    if (FAMILY_BY_ID[id]) return FAMILY_BY_ID[id];
    if (/woman|female|heroine|amazon|widow|queen|captain marvel|wonder woman/.test(text)) return "femaleStrength";
    if (/box|fighter|fight|mma|combat|martial/.test(text)) return /woman|female|heroine|queen|widow|amazon/.test(text) ? "boxingFemale" : "boxingMale";
    if (/bodyweight|calisthenic/.test(text)) return "bodyweightMale";
    if (/dumbbell/.test(text)) return "dumbbellMale";
    if (/powerbuild|powerlifting|5x5|strength/.test(text)) return "powerlifting";
    if (/quad|leg specialization/.test(text)) return "legSpecialization";
    if (/back specialization|back detail/.test(text)) return "backSpecialization";
    if (/bodybuilder|olympia|mass|physique|classic|symmetry|golden/.test(text)) return "bodybuilderMale";
    if (/hero|warrior|vigilante|cosmic|avenger|metropolis|titan|monster|slayer/.test(text)) return "cinematicMale";
    if (/athletic|conditioning|hybrid|cardio/.test(text)) return "athleticMale";
    return "general";
}

const ILLUSTRATED_IDS = new Set([
  "abs-ab-attack-20",
  "abs-anti-rotation-core",
  "abs-core-control",
  "abs-core-finisher",
  "abs-core-foundations",
  "abs-home-core",
  "abs-total-core",
  "abs-weighted-abs",
  "hybrid-foundations",
  "lift-and-run",
  "hybrid-hypertrophy",
  "strength-for-runners",
  "the-hybrid-engine",
  "tactical-hybrid",
  "hybrid-30",
  "hybrid-performance",
  "reddit-dumbbell-ppl",
  "reddit-basic-beginner",
  "parenthood-newborn-parent",
  "parenthood-nap-time-gains",
  "parenthood-dad-strength",
  "parenthood-strong-mama",
  "parenthood-minimalist",
  "parenthood-after-bedtime",
  "parenthood-early-bird",
  "parenthood-living-room-lift",
  "parenthood-parent-power",
  "parenthood-controlled-chaos",
  "hero-vigilante",
  "hero-superhero",
  "hero-god-of-thunder",
  "hero-gamma-hero",
  "hero-web-warrior",
  "hero-super-soldier",
  "hero-armored-genius",
  "hero-amazon-warrior",
  "new-beginning-flagship",
  "new-beginning-great-reset",
  "new-beginning-stronger-her",
  "new-beginning-project-90",
  "new-beginning-start-anywhere",
  "new-beginning-no-more-excuses",
  "new-beginning-built-different",
  "new-beginning-reinvention",
  "strength-iron-foundations",
  "strength-big-three",
  "strength-primal-force",
  "strength-heavy-metal",
  "strength-power-mass",
  "strength-1rm-project",
  "strength-bench-breaker",
  "strength-squat-dominion",
  "strength-deadlift-dynasty",
  "strength-limit-breaker",
  "pro-engine-iron",
  "pro-glute-goddess",
  "pro-v-taper-project",
  "pro-titan-protocol",
  "pro-maximum-minimum",
  "pro-femme-fortis",
  "pro-chest-armour",
  "pro-back-dominion",
  "pro-built-to-last",
  "pro-gravity-defied",
  "signature-classic-crown",
  "signature-glute-architecture",
  "signature-golden-iron",
  "signature-intensity-forge",
  "signature-mass-foundry",
  "signature-precision-hypertrophy",
  "signature-quad-dynasty",
  "signature-steel-silhouette",
  "weekend-warrior",
  "iron-anywhere",
  "sleeve-splitter",
  "natural-ascension",
  "wingspan",
  "busy-dad",
  "hypertrophy-lab",
  "the-comeback",
  "project-peach",
  "stimulus-protocol",
  "adaptive-overload",
  "minimum-effective-dose",
  "the-booty-maker",
  "glute-foundations",
  "home-glute-sculpt",
  "glute-strength-specialization",
  "aesthetic-golden-proportions",
  "amazon-hero-athletic-strength",
  "amazon-warrior-conditioning",
  "assassin-strength-conditioning",
  "beast-back-specialization",
  "blade-consistency-split",
  "boxing-corner-athletic",
  "bronze-age-warrior-mass",
  "classic-physique-ppl",
  "classic-stage-detail",
  "comic-vigilante-strength",
  "cosmic-captain-strength",
  "cosmic-hero-foundation",
  "cosmic-king-muscle",
  "dragon-slayer-arms",
  "eight-time-heavy-mass",
  "eight-time-symmetry-split",
  "fight-club-lean-definition",
  "first-avenger-build",
  "five-day-balanced-gym-cardio",
  "five-day-cardio-variety",
  "five-day-home-dumbbell-cardio",
  "five-day-ppl-upper-lower",
  "four-day-bodyweight-upper-lower",
  "four-day-cardio-fitness-builder",
  "four-day-dumbbell-upper-lower",
  "four-day-gym-muscle-cardio-balance",
  "four-day-strength-endurance",
  "four-day-upper-lower-express",
  "four-time-olympia-volume",
  "full-body-foundation",
  "fullness-and-density",
  "galactic-titan-mass",
  "galactic-warrior-conditioning",
  "god-of-thunder-mass",
  "golden-era-antagonist-supersets",
  "grainy-hardness-split",
  "heavy-duty-rotation",
  "high-intensity-mass-rotation",
  "hulking-classic-mass",
  "jungle-lord-athletic",
  "jungle-veteran-strength",
  "king-snake-mass",
  "level-up-circuit-bodyweight",
  "level-up-circuit-dumbbells",
  "level-up-circuit-upper",
  "lifeguard-physique",
  "martial-arts-hero-strength",
  "masked-villain-strength",
  "mercenary-hero-muscle",
  "metallicadpa-ppl-adapted",
  "metropolis-hero-mass",
  "mighty-heroine-strength",
  "mma-warrior-build",
  "monster-hunter-athletic-muscle",
  "monster-slayer-athletic",
  "mountain-dog-hypertrophy",
  "mutant-strength",
  "myth-era-mass",
  "ocean-warrior-strength",
  "olympia-delt-specialization",
  "philadelphia-boxer-conditioning",
  "phul-adapted",
  "physical-culture-foundation",
  "ppl-compact",
  "predator-back-detail",
  "quad-legend-specialization",
  "reacher-power-build",
  "relic-raider-athletic",
  "ringside-champion",
  "road-house-fighter",
  "sardinian-power-physique",
  "secret-agent-athletic",
  "seven-time-physique-detail",
  "silver-era-powerbuilding",
  "southpaw-boxing-strength",
  "spartan-300-challenge",
  "star-lord-athletic-muscle",
  "stronglifts-5x5-adapted",
  "sultan-symmetry-split",
  "three-day-bodyweight-home-progression",
  "three-day-dumbbell-upper-lower-full-body",
  "three-day-full-body-home-hypertrophy",
  "three-day-gym-strength-conditioning",
  "three-day-push-pull-legs-express",
  "three-day-upper-lower-full-body",
  "two-day-bodyweight-strength-foundation",
  "two-day-dumbbell-only-full-body",
  "two-day-full-body-gym-hypertrophy",
  "two-day-strength-cardio-starter",
  "upper-lower-balanced",
  "vampire-hunter-athletic",
  "wakandan-queen-strength",
  "web-slinger-athletic-strength",
  "widow-combat-athletic"
]);
const COVER_ROOT = "assets/program-covers/";
function stableCoverIndex(value) {
 let hash=2166136261;
 for(const ch of String(value||"custom")) hash=Math.imul(hash^ch.charCodeAt(0),16777619);
 return (hash>>>0)%10;
}
export const CUSTOM_PROGRAM_COVERS = Array.from({length:10},(_,i)=>COVER_ROOT+"custom/custom-"+String(i+1).padStart(2,"0")+".webp");
export function validProgramCover(value){return CUSTOM_PROGRAM_COVERS.includes(value)||(typeof value==="string" && /^assets\/program-covers\/covers\/[a-z0-9-]+\.webp(?:\?v=[a-zA-Z0-9-]+)?$/.test(value))|| (typeof value==="string" && value.length<=45000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value));}
export function getPlanArtwork(plan,index=0) {
 if(plan?.hotelTravel && /^assets\/program-covers\/hotel-travel\/[a-z0-9-]+\.webp$/.test(plan.coverImage||""))return {src:plan.coverImage+"?v=hotel-card-parity-1",family:"hotel-travel",titled:false};
 if(String(plan?.sourceTemplateId||plan?.id||"").startsWith("finisher-"))return {src:"assets/program-covers/finisher-series.webp",family:"finisher",titled:false};
 const chosen=plan?.programDetails?.coverImage;
 if(validProgramCover(chosen))return {src:chosen,family:"custom-illustrated",titled:false};
 const id=String(plan?.id||"").toLowerCase();
 const source=String(plan?.sourceTemplateId||"").toLowerCase();
 const key=ILLUSTRATED_IDS.has(id)?id:ILLUSTRATED_IDS.has(source)?source:"";
 if(key)return {src:COVER_ROOT+"covers/"+key+".webp"+((key.startsWith("reddit-")||key==="metallicadpa-ppl-adapted")?"?v=reddit-photo-covers-20261209":(["hybrid-foundations","lift-and-run","hybrid-hypertrophy","strength-for-runners","the-hybrid-engine","tactical-hybrid","hybrid-30","hybrid-performance"]).includes(key)?"?v=hybrid-portrait-20261211":key.startsWith("strength-")?"?v=vintage-comic-2":""),family:"illustrated",titled:true};
 const n=String(stableCoverIndex(id||plan?.name||index)+1).padStart(2,"0");
 return {src:COVER_ROOT+"custom/custom-"+n+".webp",family:"custom-illustrated",titled:false};
}

export function getPlanArtFamily(plan) {
    return inferFamily(plan);
}
