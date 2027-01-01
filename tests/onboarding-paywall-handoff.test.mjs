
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
  assert.equal(options.preview,false);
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
test("verified Pro, non-iOS and failed setup do not auto-present or count the real offer",async()=>{
 for(const config of [{pro:true},{native:false},{storageFails:true},{alreadyOpen:true}]){
  const {calls}=await run("both",config);
  assert.ok(!calls.includes("offer"),JSON.stringify(config));assert.ok(!calls.includes("onboarding_paywall_viewed"));
 }
});
test("failed presentation does not count as a paywall impression",async()=>{
 const {calls}=await run("nutrition",{opens:false});
 assert.ok(calls.includes("offer"));assert.ok(!calls.includes("onboarding_paywall_viewed"));
});

test("an admin replay can display the same paywall even with existing Pro, without saving or counting impressions",async()=>{
 for(const intent of ["training","nutrition","both"]){
  const {calls,prefs,options}=await run(intent,{preview:true,pro:true});
  assert.equal(prefs.onboardingComplete,undefined);
  assert.equal(options.preview,true);assert.equal(options.onboarding,true);
  assert.equal(options.complimentaryPlanReady,intent!=="nutrition");
  assert.equal(options.nutritionEnabled,intent!=="training");
  assert.deepEqual(calls,["render","offer"]);
 }
});
test("the owner replay is discoverable directly in More and independently verified by the server",async()=>{
 const ui=readFileSync(new URL("../js/more/account-cloud-ui.js",import.meta.url),"utf8");
 const more=readFileSync(new URL("../js/more/more-ui-v2.js",import.meta.url),"utf8");
 const access=readFileSync(new URL("../js/core/referral-membership.js",import.meta.url),"utf8");
 const code=ui.slice(ui.indexOf("function showOwnerReplay("),ui.indexOf("function initializeGoogleButton")).replace("export function","function");
 assert.match(more,/data-owner-onboarding-replay hidden style="display:none!important"/);
 assert.match(more,/Onboarding simulator/);
 assert.match(more,/initializeMore\(\) \{[\s\S]*?initializeOnboardingReplay\(\)/);
 assert.doesNotMatch(code,/canTestPurchases|testEnvironment|setPurchaseTest|readJson|ACCOUNT_KEY/);
 assert.match(access,/if\(!environment\?\.sandbox\)throw/);
 assert.match(access,/user\?\.isAdmin===true/);
 const settle=()=>new Promise(resolve=>setImmediate(resolve));
 for(const scenario of ["admin","not-admin","changed-user","changed-session","revoked","expired-session","offline","initial-offline","non-ios","no-token"]){
  const calls=[];let trigger, token=scenario==="no-token"?null:"session", requests=0,display="none";
  const status={textContent:""};
  const host={hidden:true,isConnected:true,disabled:false,matches:()=>true,querySelector:()=>status,
    style:{setProperty:(_,value)=>{display=value;},removeProperty:()=>{display="";}},
    addEventListener:(_,fn)=>{trigger=fn;}};
  const ctx={document:{querySelectorAll:()=>[host],dispatchEvent:e=>calls.push(e.type)},isNativeIOS:()=>scenario!=="non-ios",getSession:()=>({token}),CustomEvent:class{constructor(type){this.type=type;}},api:async path=>{
   assert.equal(path,"/v1/me"); requests++;
   if(scenario==="initial-offline" || (requests===2&&scenario==="offline"))throw Error("offline");
   if(requests===2&&scenario==="expired-session")throw Object.assign(Error("expired"),{status:401});
   if(requests===2&&scenario==="changed-session")token="other";
   return {user:{id:requests===2&&scenario==="changed-user"?"someone-else":"owner",isAdmin:scenario!=="not-admin"&&!(requests===2&&scenario==="revoked")}};
  }};
  vm.runInNewContext(code+"\ninitializeOnboardingReplay()",ctx);
  await settle();
  const shouldShow=!["not-admin","initial-offline","non-ios","no-token"].includes(scenario);
  assert.equal(host.hidden,!shouldShow,scenario);
  assert.equal(display,shouldShow?"":"none",scenario);
  if(shouldShow){trigger();await settle();}
  assert.equal(host.disabled,false,scenario);
  assert.deepEqual(calls,scenario==="admin"?["levelup:preview-onboarding"]:[],scenario);
  if(scenario==="offline")assert.match(status.textContent,/Unable to verify owner access/);
  if(["changed-user","changed-session","revoked","expired-session"].includes(scenario))assert.equal(host.hidden,true,scenario);
 }
});

test("owner onboarding replay starts with new-user defaults and never saves the flow",()=>{
 const source=readFileSync(new URL("../js/onboarding/onboarding.js",import.meta.url),"utf8");
 assert.match(source,/answers=loadAnswers\(\{fresh:previewLaunch\}\)/);
 const code=source.slice(source.indexOf("function loadAnswers("),source.indexOf("function goalWeightLbFromAnswers("));
 const live={displayName:"Existing user",age:47,sex:"female"};
 const context={getTrainingPreferences:()=>{throw Error("must not load account training preferences")},getNutritionProfile:()=>{throw Error("must not load account profile")},readJson:()=>{throw Error("must not read reported source")},getUnitPreferences:()=>{throw Error("must not use account units")},getMaintenanceUpdateMode:()=>{throw Error("must not use account mode")},getAppearanceTheme:()=>"elevate-dark",TRAINING_SETUPS:[["full_gym","Commercial gym","Full equipment",["Full Gym"]]],FEATURED_THEMES:[],trainingDaysForCount:()=>[1,2,4,5],ACTIVITY_LEVELS:{},suggestNutritionGoal:()=>"",poundsToKilograms:x=>x/2.2,navigator:{language:"en-CA"}};
 vm.runInNewContext(code+"\nresult=loadAnswers({fresh:true});",context);
 assert.equal(context.result.displayName,"");
 assert.equal(context.result.age,"");
 assert.equal(context.result.sex,"");
 assert.equal(context.result.primaryGoal,"");
 assert.equal(context.result.trainingSetup,"full_gym");
 assert.deepEqual(Array.from(context.result.equipment),["Full Gym"]);
 assert.equal(context.result.unitPreferences.distance,"km");
 assert.match(source,/function finishRoute\(dest\)\{if\(previewLaunch\)return closeOnboarding\(\)/);
 assert.match(source,/if\(!adaptive\|\|previewLaunch\|\|step>=screenKeys\(\)\.length\)return/);
});
