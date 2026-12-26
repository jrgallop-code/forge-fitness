import test from "node:test";
import assert from "node:assert/strict";
import {summarizeOnboarding} from "../cloud/src/onboarding-metrics.js";
import {readFileSync} from "node:fs";
const event=(id,name,key,day)=>({user_id:id,event_name:name,event_key:key,occurred_at:"2026-12-"+day+"T14:00:00.000Z"});
test("cohorts match starts, deduplicate choices, exclude incomplete observation windows",()=>{
 const events=[event("a","onboarding_started","onboarding-v3","01"),event("a","onboarding_completed","onboarding-v3","01"),event("a","onboarding_paywall_viewed","onboarding-v3","01"),event("a","onboarding_membership_choice","onboarding-v3-trial_selected","01"),event("a","onboarding_membership_choice","onboarding-v3-free","01"),event("b","onboarding_started","onboarding-v3","09"),event("b","onboarding_completed","onboarding-v3","09"),event("c","onboarding_started","onboarding-v3","10"),event("d","onboarding_completed","onboarding-v3","02")];
 const usage=[event("a","app_active","1","02"),event("a","app_active","2","02"),event("a","app_active","7","08"),event("a","food_logged","meal","03"),event("a","food_logged","old","01"),event("b","app_active","1","10")];
 const workouts=[event("a","workout_completed","workout","04"),event("a","workout_completed","workout2","05"),event("d","workout_completed","late","09")];
 const {metrics:m}=summarizeOnboarding({events,usage,workouts,dateKey:t=>t.slice(0,10),today:"2026-12-10"});
 assert.equal(m.started,3);assert.equal(m.completedFromStarted,2);assert.equal(m.completed,3);assert.equal(m.paywallViewed,1);assert.equal(m.trialSelected,1);assert.equal(m.freeSelected,1);assert.equal(m.proConfirmed,0);assert.equal(m.activationEligible,2);assert.equal(m.firstWorkout,1);assert.equal(m.firstMeal,1);assert.equal(m.day1Eligible,2);assert.equal(m.day1Returned,1);assert.equal(m.day7Eligible,2);assert.equal(m.day7Returned,1);
});
test("onboarding uses real plan content and visibility-triggered animation rather than sample feature demo",()=>{
 const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
 const onboarding=read("js/onboarding/onboarding.js"),motion=read("js/onboarding/onboarding-motion.js"),css=read("css/onboarding.css");
 assert.doesNotMatch(onboarding,/renderOnboardingFeatureDemo|handleOnboardingDemoAction|onboarding-feature-demo/);
 assert.match(onboarding,/renderDraftProgramPreview\(host,plan\)/);
 assert.match(onboarding,/onboardingReveal\?\.observe\(host\.querySelectorAll/);
 assert.match(motion,/IntersectionObserver/);assert.match(motion,/prefers-reduced-motion/);
 assert.match(css,/\.ob-adaptive \.ob-reveal-in-view\{animation:ob-visible-card \.78s/);
 assert.match(css,/#workout-plan-detail-screen\{padding-bottom:0!important/);
});
