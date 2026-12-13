import test from "node:test";
import assert from "node:assert/strict";
import {routineLockLabel,showRoutineLock,openMembershipSimulator,selectOnboardingFreePreview,isSimulatedLocked} from "../js/core/membership-simulator.js";
import {refreshVerifiedMembership} from "../js/core/referral-membership.js";
import {programLocked} from "../js/workouts/program-access.js";

test("manual Free and Expired override verified access only in the simulator",async()=>{
  let membership={permanentPro:true};
  globalThis.window={Capacitor:{getPlatform:()=>"ios"}};
  globalThis.localStorage={getItem:()=>JSON.stringify({token:"test"})};
  globalThis.fetch=async()=>({status:200,json:async()=>({membership})});
  const buttons=["free","expired","pro","trial","off"].map(simMode=>({dataset:{simMode}}));
  globalThis.document={
    getElementById:id=>id==="sim-glass-style",
    body:{append(){}},dispatchEvent(){},
    createElement:()=>({setAttribute(){},addEventListener(){},querySelector:()=>({}),
      querySelectorAll:()=>buttons,showModal(){},close(){}})
  };
  selectOnboardingFreePreview();
  assert.equal(isSimulatedLocked(),true);
  assert.equal(await refreshVerifiedMembership(),true);
  assert.equal(isSimulatedLocked(),false);
  for(const access of [membership,{referralPro:true,referralExpiresAt:"2099-01-01"}]){
    membership=access;
    for(const mode of ["pro","free","trial","expired","off"]){
      openMembershipSimulator();
      buttons.find(b=>b.dataset.simMode===mode).onclick();
      assert.equal(await refreshVerifiedMembership(),true);
      const locked=mode==="free"||mode==="expired";
      assert.equal(isSimulatedLocked(),locked,mode);
      for(const action of ["smart","import","manual","schedule"]){
        const gated=locked && ["smart","import"].includes(action);
        assert.equal(routineLockLabel(action).includes("PRO"),gated);
        assert.equal(showRoutineLock(action),gated);
      }
      assert.equal(programLocked({id:"adaptive-overload"}),locked);
      assert.equal(programLocked({id:"full-body-foundation"}),false);
    }
  }
});
