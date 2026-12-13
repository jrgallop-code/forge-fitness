import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("new and manually reopened iOS onboarding use the shared membership offer after setup", () => {
 const onboarding = read("js/onboarding/onboarding.js");
 assert.ok(onboarding.includes('function shouldOfferMembership(){return simulatorAvailable()&&!hasVerifiedPro();}'));
 assert.ok(onboarding.includes('step=screenKeys().length;render();\n if(shouldOfferMembership())openOnboardingMembership();'.replace("\\n","\n")));
 assert.ok(onboarding.includes('openMembershipOffer({onboarding:true'));
 assert.ok(onboarding.includes('finishRoute("home")'));
 assert.ok(onboarding.includes('if(!manualLaunch&&shouldOfferMembership())selectOnboardingFreePreview()'));
 assert.ok(onboarding.includes('if(!manualLaunch&&selection==="free"'));
});
test("shared comparison retains free progressive overload and explicit preview terms", () => {
 const membership = read("js/core/membership-simulator.js");
 assert.ok(membership.includes('["Progressive overload logic",true]'));
 assert.ok(membership.includes('mode="free";d.close();onSelect?.("free")'));
 assert.ok(membership.includes('mode="trial";d.close();if(onboarding)onSelect?.("trial")'));
 assert.ok(membership.includes('No purchases or charges'));
 assert.ok(membership.includes('assets/level-up-mark-transparent.svg'));
});
