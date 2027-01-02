import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {onboardingScreens,trainingSelected,nutritionSelected,referralCodeValid,profileStepValid} from "../js/onboarding/adaptive-onboarding-model.js";
const read=p=>readFile(new URL("../"+p,import.meta.url),"utf8");
test("all onboarding branches ask personal details and nutrition adds goal weight",()=>{
 assert.deepEqual(onboardingScreens("training"),["welcome","intent","name","goal","experience","schedule","duration","equipment","priorities","preferences","units","age","sex","height","current-weight","referral","acquisition","reviews","build"]);
 assert.deepEqual(onboardingScreens("nutrition"),["welcome","intent","name","units","age","sex","height","current-weight","goal-weight","nutrition-activity","nutrition-goal","nutrition-mode","referral","acquisition","reviews","build"]);
 assert.equal(onboardingScreens("both").length,23);
 assert.equal(trainingSelected("nutrition"),false);assert.equal(nutritionSelected("training"),false);
 assert.deepEqual(onboardingScreens(""),["welcome","intent","name","referral","acquisition","reviews","build"]);
});
test("new onboarding omits redundant age checkbox but retains age validation, drafts, previews and saved plans",async()=>{
 const s=await read("js/onboarding/onboarding.js"),more=await read("js/more/more-ui-v2.js"),smart=await read("js/workouts/smart-build.js");
 assert.doesNotMatch(s,/data-adult-confirm|I confirm that I am 18 or older|answers\.adultConfirmed/);assert.match(s,/if\(adaptive&&key==="build"\)return profileStepValid\("age",answers\)/);assert.equal(profileStepValid("age",{age:"17",intent:"both"}),false);assert.equal(profileStepValid("age",{age:"18",intent:"both"}),true);assert.equal(profileStepValid("age",{age:"",intent:"nutrition"}),false);assert.match(s,/if\(!adaptive\|\|previewLaunch\|\|step>=screenKeys\(\)\.length\)return/);
 assert.match(s,/if\(previewLaunch\)\{if\(builder\).*previewOnboardingPlan/s);
 assert.match(s,/createComplimentaryOnboardingPlan\(\)/);assert.match(s,/openWorkoutLogger\(plan,0,\{startImmediately:true\}\)/);
 assert.match(s,/AshleyNowadays/);assert.match(s,/AlisonMarieFitness/);assert.match(s,/Canadian App Store/);
 assert.doesNotMatch(more,/data-more-page="onboarding-preview"|data-review-only|Preview Onboarding/);assert.match(smart,/finally\{Object.assign\(state,previous\);\}/);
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
 assert.match(cloud,/summarizeOnboarding\(/);
 assert.match(dash,/forge_workout_sessions/);assert.match(dash,/level_up_food_log_v1/);assert.match(dash,/onboarding_checklist_dismissed_v3/);
 assert.match(admin,/Onboarding & activation/);
});

test("membership simulator is isolated from purchase and restore",async()=>{const [s,m]=await Promise.all([read("js/core/membership-simulator.js"),read("js/more/more-ui-v2.js")]);assert.match(s,/openMembershipReviewSimulator/);assert.match(s,/if\(preview\)\{note.textContent="Preview only — no purchase was made.";return;\}/);assert.match(s,/if\(preview\)\{note.textContent="Preview only — no restore request sent.";return;\}/);assert.match(s,/openMembershipOffer\(\{preview:true\}\)/);assert.doesNotMatch(m,/data-more-page="membership-review"|Membership Simulator|data-review-only/);assert.match(m,/data-more-page="membership"/);assert.match(m,/data-more-page="learn"/);});

test("membership paywall includes feature images and attributed App Store social proof",async()=>{
 const s=await read("js/core/membership-simulator.js");
 assert.match(s,/heading\+rating\+featureHighlights\+testimonials/);
 assert.match(s,/5\.0 out of 5/);assert.match(s,/4 ratings · Canadian App Store/);
 assert.match(s,/AshleyNowadays/);assert.match(s,/AlisonMarieFitness/);assert.match(s,/id6810024008/);
 const {paywallFeatureVisual}=await import("../js/core/paywall-feature-previews.js");assert.match(s,/Feature previews · illustrative data/);assert.match(paywallFeatureVisual("muscle"),/polyline/);assert.match(paywallFeatureVisual("nutrition"),/polyline/);assert.match(paywallFeatureVisual("volume"),/male-front-light\.webp/);assert.match(paywallFeatureVisual("recovery"),/male-back-dark\.webp/);assert.match(paywallFeatureVisual("support"),/♥/);assert.match(paywallFeatureVisual("premium"),/strength-big-three.webp/);
});

test("name and optional referral are standalone slides, not grouped into testimonials or nutrition",async()=>{const s=await read("js/onboarding/onboarding.js");for(const mode of ["training","nutrition","both"]){const keys=onboardingScreens(mode);assert.ok(keys.indexOf("name")<keys.indexOf("referral"));assert.ok(keys.indexOf("referral")<keys.indexOf("reviews"));assert.equal(keys.filter(k=>k==="name").length,1);}const reviews=s.match(/function socialProof\(\)\{[^\n]+/)[0];assert.doesNotMatch(reviews,/displayName|referralCode|acquisition\(/);assert.match(s,/if\(key==="name"\)return nameScreen\(\)/);assert.match(s,/if\(key==="referral"\)return referralScreen\(\)/);assert.match(s,/if\(adaptive&&key==="acquisition"\)return true/);assert.equal(referralCodeValid(""),true);assert.equal(referralCodeValid("abc-123"),true);assert.equal(referralCodeValid("bad!"),false);});

test("onboarding keeps training inputs separate and mounts actual read-only workout overview",async()=>{const [s,details]=await Promise.all([read("js/onboarding/onboarding.js"),read("js/workouts/workout-plan-details.js")]);assert.doesNotMatch(s,/function combinedSchedule|function combinedEquipment|function nutritionDetails/);assert.match(s,/renderDraftProgramPreview\(host,plan\)/);assert.match(s,/if\(done&&createdPlan\?\.days\?\.length\)void mountOnboardingProgramOverview/);assert.match(details,/export function renderDraftProgramPreview/);assert.match(details,/enhancePlanDetails\(screen\)/);assert.equal(onboardingScreens("both").at(-1),"build");});

test("generated programs include the actual builder summary in their overview",async()=>{const s=await read("js/workouts/smart-build.js");assert.match(s,/description:String\(state.generated.summary\|\|""\)/);});

test("training-only personal profile is validated and weight remains optional",()=>{const a={intent:"training",age:"38",sex:"male",heightFeet:"6",heightInches:"1",weightLb:"",unitPreferences:{length:"in",bodyWeight:"lb"}};for(const key of ["age","sex","height","current-weight"])assert.equal(profileStepValid(key,a),true);assert.equal(profileStepValid("current-weight",{...a,intent:"both"}),false);assert.equal(profileStepValid("height",{...a,heightFeet:""}),false);assert.equal(profileStepValid("sex",{...a,sex:""}),false);assert.equal(profileStepValid("current-weight",{...a,weightLb:"-1"}),false);});
test("onboarding shares Smart Build loader, equipment art, and no-overlap coach badge",async()=>{const [s,smart,css]=await Promise.all([read("js/onboarding/onboarding.js"),read("js/workouts/smart-build.js"),read("css/onboarding-flow-integration.css")]);assert.match(s,/builder\.renderCoachBuildStep\(\)/);assert.match(s,/builder\.COACH_BUILD_DURATION_MS/);assert.match(smart,/export function renderCoachBuildStep/);assert.match(smart,/export const COACH_BUILD_DURATION_MS=2600/);assert.match(css,/onboarding-nutrition-mode-card em\{position:static/);for(const id of ["full_gym","home_gym","minimal","bodyweight"])assert.ok((await readFile(new URL("../assets/onboarding-equipment/"+id+".webp",import.meta.url))).length>0);});
test("nutrition summary follows workout overview and uses persisted rounded calorie target",async()=>{const s=await read("js/onboarding/onboarding.js");assert.match(s,/target=roundCalorieTarget\(maintenance\+presetAdjustment\)/);assert.match(s,/createdNutritionPlan=saveNutritionOnboarding\(\)/);assert.match(s,/target:saved\.calculatedCalories/);assert.match(s,/data-ob-plan-overview[\s\S]*?hasNutrition\?renderNutritionCompletionCard\(\)/);assert.match(s,/previewLaunch\?"Preview only — nothing is saved/);});

test("illustrated intent, goals and experience preserve selectable buttons and available assets",async()=>{const s=await read("js/onboarding/onboarding.js");assert.match(s,/group==="intent"&&\["training","nutrition","both"\]/);assert.match(s,/ob-illustrated-option/);assert.match(s,/onboarding-goal-art/);assert.match(s,/onboarding-experience-art/);assert.match(s,/data-choice-value="\$\{esc\(value\)\}"/);for(const id of ["training","nutrition","both","beginner","intermediate","advanced"])assert.ok((await readFile(new URL("../assets/onboarding-choices/"+id+".webp",import.meta.url))).length>0);});

test("each training goal and experience has dedicated offline-ready artwork",async()=>{const [s,css,sw]=await Promise.all([read("js/onboarding/onboarding.js"),read("css/onboarding.css"),read("service-worker.js")]);const ids=["goal-build-muscle","goal-lose-body-fat","goal-recomposition","goal-get-stronger","goal-maintain-perform","experience-new","experience-some","experience-experienced","experience-advanced"];for(const id of ids){assert.ok(s.includes(id),id);assert.ok(sw.includes("assets/onboarding-choices/"+id+".webp"),id);const image=await readFile(new URL("../assets/onboarding-choices/"+id+".webp",import.meta.url));assert.equal(image.toString("ascii",8,12),"WEBP");assert.ok(image.length>1000);}assert.match(css,/prefers-reduced-motion:no-preference/);assert.match(css,/ob-topic-art-pop/);});


test("paywall keeps Free directly under trial and billing terms outside the scrollable purchase context",async()=>{
 const s=await read("js/core/membership-simulator.js");
 assert.match(s,/<div class="sim-purchase-context">[\s\S]*?<\/div>\s*<div class="sim-purchase-actions">\s*<button[^>]*data-sim-trial[^>]*>[\s\S]*?<p[^>]*data-sim-terms[^>]*><\/p>\s*<button[^>]*data-sim-continue/);
 assert.match(s,/\.sim-purchase-context\{[^}]*overflow-y:auto/);
 assert.match(s,/\.sim-purchase-actions\{[^}]*flex:0 0 auto/);
 assert.match(s,/\.sim-purchase-footer\{position:relative;[^}]*overflow:hidden/);
 assert.match(s,/#membership-simulator-dialog:has\(\.sim-universal\)\{[^}]*height:min\(780px,calc\(var\(--sim-visible-height,100dvh\)/);
 assert.match(s,/\.sim-universal\{height:100%!important;[^}]*grid-template-rows:auto minmax\(0,1fr\) auto/);
 assert.doesNotMatch(s,/sim-purchase-footer" style="[^"]*overflow:auto/);
 assert.match(s,/continueButton\.onclick=\(\)=>\{if\(!busy\)exit\(hasVerifiedPro\(\)\?"pro":"free"\)\}/);
 assert.match(s,/restore\.disabled=continueButton\.disabled=false/);
 assert.match(s,/if\(onboarding\)onSelect\?\.\(selection\)/);
 assert.match(s,/data-sim-top-free>Continue free/);assert.match(s,/if\(topFree\)topFree\.onclick=continueButton\.onclick/);assert.match(s,/data-sim-continue>Continue with Free/);assert.match(s,/window\.visualViewport/);
});
test("in-app logo uses a borderless clip without changing the native icon asset",async()=>{
 const [s,css,audit]=await Promise.all([read("js/core/membership-simulator.js"),read("css/onboarding.css"),read("css/theme-surface-audit.css")]);
 assert.match(s,/\.sim-universal \.sim-brand img\{[^}]*clip-path:inset\(2\.5% round 27%\)/);
 assert.match(css,/\.onboarding-brand-lockup img\{[^}]*clip-path:inset\(2\.5% round 27%\)/);
 assert.match(audit,/img\[src\$="assets\/home-icons\/elevate-gradient\.png"\]\s*\{[^}]*clip-path: inset\(2\.5% round 27%\)/);
});

test("profile slides use interactive rulers without defaulting blank optional answers",async()=>{
 const {measurementRuler,rulerValue}=await import("../js/onboarding/measurement-ruler.js");
 const html=measurementRuler({id:"goalWeightLb",label:"Goal weight",unit:"lb",min:1,max:1100,initial:165,value:""});
 assert.match(html,/data-answer="goalWeightLb"/);assert.match(html,/value="" placeholder="165"/);
 assert.equal(rulerValue("",18,100,30),30);assert.equal(rulerValue("0",0,11,8),0);assert.equal(rulerValue("172.5",1,1100,165),172.5);
 const source=await read("js/onboarding/onboarding.js");assert.match(source,/bindMeasurementRulers\(body\)/);
 for(const key of ["age","heightCm","heightFeet","heightInches","weightKg","weightLb","goalWeightKg","goalWeightLb"])assert.ok(source.includes('ruler("'+key+'"'),key);
 assert.match(source,/button,\[data-ob-ruler\]/);
});
