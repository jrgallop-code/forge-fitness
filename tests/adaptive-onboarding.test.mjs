import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {onboardingScreens,trainingSelected,nutritionSelected,referralCodeValid} from "../js/onboarding/adaptive-onboarding-model.js";
const read=p=>readFile(new URL("../"+p,import.meta.url),"utf8");
test("onboarding branches without asking training-only users for measurements",()=>{
 assert.deepEqual(onboardingScreens("training"),["welcome","intent","name","goal","experience","schedule","duration","equipment","priorities","preferences","units","referral","acquisition","reviews","build"]);
 assert.deepEqual(onboardingScreens("nutrition"),["welcome","intent","name","units","nutrition-profile","measurements","nutrition-activity","nutrition-goal","nutrition-mode","referral","acquisition","reviews","build"]);
 assert.equal(onboardingScreens("both").length,20);
 assert.equal(trainingSelected("nutrition"),false);assert.equal(nutritionSelected("training"),false);
 assert.deepEqual(onboardingScreens(""),["welcome","intent","name","referral","acquisition","reviews","build"]);
});
test("new onboarding preserves age confirmation, draft, review-only preview and existing plan contents",async()=>{
 const s=await read("js/onboarding/onboarding.js"),more=await read("js/more/more-ui-v2.js"),smart=await read("js/workouts/smart-build.js");
 assert.match(s,/answers\.adultConfirmed===true/);assert.match(s,/if\(!adaptive\|\|previewLaunch\|\|step>=screenKeys\(\)\.length\)return/);
 assert.match(s,/if\(previewLaunch\)\{if\(hasTraining\).*previewOnboardingPlan/s);
 assert.match(s,/createComplimentaryOnboardingPlan\(\)/);assert.match(s,/openWorkoutLogger\(plan,0,\{startImmediately:true\}\)/);
 assert.match(s,/AshleyNowadays/);assert.match(s,/AlisonMarieFitness/);assert.match(s,/Canadian App Store/);
 assert.match(more,/data-more-page="onboarding-preview"/);assert.match(smart,/finally\{Object.assign\(state,previous\);\}/);
 assert.match(s,/if\(onboardingIsHandled\(\)\)return false/);
});
test("membership uses current StoreKit pricing, actual comparison and non-blocking purchase footer",async()=>{
 const s=await read("js/core/membership-simulator.js");
 assert.match(s,/sim-pro-highlights/);assert.match(s,/sim-paywall-scroll/);assert.match(s,/sim-faq/);
 assert.match(s,/p\.displayPrice/);assert.match(s,/introTrialEligible===true/);
 assert.match(s,/Continue with Free/);assert.match(s,/Restore Purchases/);assert.match(s,/Progressive overload logic",true/);
});
test("onboarding analytics are stage-only and the first-week card is real and dismissible",async()=>{
 const [s,cloud,dash,admin]=await Promise.all([read("js/onboarding/onboarding.js"),read("cloud/src/index.js"),read("js/dashboard/first-week-checklist.js"),read("admin/admin-analytics.js")]);
 assert.match(s,/metadata:stage\?\{stage\}:\{\}/);assert.match(cloud,/onboarding_step_viewed/);
 assert.match(cloud,/COUNT\(DISTINCT user_id\) AS users FROM product_events/);
 assert.match(dash,/forge_workout_sessions/);assert.match(dash,/level_up_food_log_v1/);assert.match(dash,/onboarding_checklist_dismissed_v3/);
 assert.match(admin,/Onboarding & activation/);
});

test("membership simulator is isolated from purchase and restore",async()=>{const [s,m]=await Promise.all([read("js/core/membership-simulator.js"),read("js/more/more-ui-v2.js")]);assert.match(s,/openMembershipReviewSimulator/);assert.match(s,/if\(preview\)\{note.textContent="Preview only — no purchase was made.";return;\}/);assert.match(s,/if\(preview\)\{note.textContent="Preview only — no restore request sent.";return;\}/);assert.match(s,/openMembershipOffer\(\{preview:true\}\)/);assert.match(m,/data-more-page="membership-review"/);});

test("membership paywall includes feature images and attributed App Store social proof",async()=>{
 const s=await read("js/core/membership-simulator.js");
 assert.match(s,/heading\+rating\+featureHighlights\+testimonials/);
 assert.match(s,/5\.0 out of 5/);assert.match(s,/4 ratings · Canadian App Store/);
 assert.match(s,/AshleyNowadays/);assert.match(s,/AlisonMarieFitness/);assert.match(s,/id6810024008/);
 assert.match(s,/assets\/pro-illustrations\//);for(const file of ["smart-build.webp","muscle-analytics.webp","recovery.webp","expenditure.webp","check-ins.webp","premium-programs.webp"]){assert.ok(s.includes(file));assert.ok((await readFile(new URL("../assets/pro-illustrations/"+file,import.meta.url))).length>0);}
});

test("name and optional referral are standalone slides, not grouped into testimonials or nutrition",async()=>{const s=await read("js/onboarding/onboarding.js");for(const mode of ["training","nutrition","both"]){const keys=onboardingScreens(mode);assert.ok(keys.indexOf("name")<keys.indexOf("referral"));assert.ok(keys.indexOf("referral")<keys.indexOf("reviews"));assert.equal(keys.filter(k=>k==="name").length,1);}const reviews=s.match(/function socialProof\(\)\{[^\n]+/)[0];assert.doesNotMatch(reviews,/displayName|referralCode|acquisition\(/);assert.match(s,/if\(key==="name"\)return nameScreen\(\)/);assert.match(s,/if\(key==="referral"\)return referralScreen\(\)/);assert.match(s,/if\(adaptive&&key==="acquisition"\)return true/);assert.equal(referralCodeValid(""),true);assert.equal(referralCodeValid("abc-123"),true);assert.equal(referralCodeValid("bad!"),false);});

test("onboarding keeps training inputs separate and mounts actual read-only workout overview",async()=>{const [s,details]=await Promise.all([read("js/onboarding/onboarding.js"),read("js/workouts/workout-plan-details.js")]);assert.doesNotMatch(s,/function combinedSchedule|function combinedEquipment|function nutritionDetails/);assert.match(s,/renderDraftProgramPreview\(host,plan\)/);assert.match(s,/if\(done&&createdPlan\?\.days\?\.length\)void mountOnboardingProgramOverview/);assert.match(details,/export function renderDraftProgramPreview/);assert.match(details,/enhancePlanDetails\(screen\)/);assert.equal(onboardingScreens("both").at(-1),"build");});

test("generated programs include the actual builder summary in their overview",async()=>{const s=await read("js/workouts/smart-build.js");assert.match(s,/description:String\(state.generated.summary\|\|""\)/);});
