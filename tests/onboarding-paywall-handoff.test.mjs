
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const source=readFileSync(new URL("../js/onboarding/onboarding.js",import.meta.url),"utf8");
const offer=source.slice(source.indexOf("function shouldOfferMembership()"),source.indexOf("function renderCompletion()"));
const complete=source.slice(source.indexOf("async function completeAdaptive()"),source.indexOf("async function complete(){")).replace('await import("../workouts/smart-build.js?v=adaptive-onboarding-1")','await loadBuilder()');

async function run(intent,{preview=false,pro=false,native=true,storageFails=false,opens=true,alreadyOpen=false}={}){
 const calls=[],prefs={},answers={intent,trackNutrition:intent!=="training",nutritionMode:"coach",coachUpdateMode:"automatic",unitPreferences:{},referralCode:""};
 let options;
 const noOp=()=>{};
 const ctx={answers,finishing:false,completionStorageWarning:false,previewLaunch:preview,manualLaunch:false,adaptive:true,createdPlan:null,createdNutritionPlan:null,step:0,
  overlay:{isConnected:true,querySelector:q=>q===".levelup-onboarding-body"?{classList:{remove:noOp}}:null},
  screenKeys:()=>["build"], profileStepValid:()=>true, trainingSelected:i=>i!=="nutrition",nutritionSelected:i=>i!=="training",
  loadBuilder:async()=>({renderCoachBuildStep:()=>"",COACH_BUILD_DURATION_MS:0,previewOnboardingPlan:()=>({id:"preview"}),createComplimentaryOnboardingPlan:()=>"plan"}),
  requestAnimationFrame:fn=>fn(),setTimeout:fn=>fn(),getTrainingPreferences:()=>prefs,saveTrainingPreferences:p=>Object.assign(prefs,p),setUnitPreferences:()=>{if(storageFails)throw Error("test storage failure");},
  nutritionProfileFromAnswers:()=>({heightCm:180,weightLb:175}),centimetersToInches:x=>x/2.54,saveNutritionProfile:noOp,getNutritionProfile:()=>({}),saveInitialWeight:noOp,saveOnboardingGoalWeight:noOp,goalWeightLbFromAnswers:()=>170,saveNutritionOnboarding:()=>({target:2200}),nutritionPreview:()=>({target:2200}),setMaintenanceUpdateMode:m=>calls.push("mode:"+m),
  hasVerifiedPro:()=>pro,simulatorAvailable:()=>native,setNutritionEnabled:noOp,markOnboardingComplete:()=>{prefs.onboardingComplete=true;},readJson:()=>[{id:"plan"}],localStorage:{setItem:noOp,removeItem:noOp},MANUAL_TARGET_KEY:"target",DRAFT_KEY:"draft",
  trackStage:(name,stage)=>calls.push(stage?name+":"+stage:name),window:{dispatchEvent:noOp},CustomEvent:class{},console:{warn:noOp},render:()=>calls.push("render"),document:{getElementById:()=>alreadyOpen?{}:null},
  openMembershipOffer:o=>{options=o;calls.push("offer");return opens;},finishRoute:d=>calls.push("route:"+d)};
 const context=vm.createContext(ctx);
 await vm.runInContext(offer+"\n"+complete+"\ncompleteAdaptive()",context);
 return {calls,prefs,options};
}
for(const intent of ["training","nutrition","both"]){
 test("completed "+intent+" onboarding automatically presents the current membership offer",async()=>{
  const {calls,prefs,options}=await run(intent);
  assert.equal(prefs.onboardingComplete,true);
  assert.equal(options.onboarding,true);
  assert.equal(options.complimentaryPlanReady,intent!=="nutrition");
  assert.equal(options.nutritionEnabled,intent!=="training");
  assert.ok(calls.indexOf("onboarding_completed")<calls.indexOf("render"));
  assert.deepEqual(calls.slice(-3),["render","offer","onboarding_paywall_viewed"]);
  options.onOfferAction("trial_selected");
  assert.equal(calls.at(-1),"onboarding_membership_choice:trial_selected");
  options.onSelect("free");
  assert.deepEqual(calls.slice(-1),["route:home"]);
  assert.ok(calls.includes("onboarding_membership_choice:free"));
 });
}
test("previews, verified Pro, non-iOS and failed setup do not auto-present or count the offer",async()=>{
 for(const config of [{preview:true},{pro:true},{native:false},{storageFails:true},{alreadyOpen:true}]){
  const {calls}=await run("both",config);
  assert.ok(!calls.includes("offer"),JSON.stringify(config));assert.ok(!calls.includes("onboarding_paywall_viewed"));
 }
});
test("failed presentation does not count as a paywall impression",async()=>{
 const {calls}=await run("nutrition",{opens:false});
 assert.ok(calls.includes("offer"));assert.ok(!calls.includes("onboarding_paywall_viewed"));
});
