import test from "node:test";
import assert from "node:assert/strict";
import {createGuideMotionGate} from "../js/workouts/exercise-guide-motion-gate.js";
function fixture(warm=0,frameApi=true) {
    let callback, count=0;
    const video={currentTime:warm,readyState:2,paused:true,seeking:false};
    if (frameApi) Object.assign(video,{requestVideoFrameCallback(fn){callback=fn;return 1;},cancelVideoFrameCallback(){callback=null;}});
    const gate=createGuideMotionGate(video,()=>count++);
    return {video,gate,frame(t){const fn=callback;callback=null;fn?.(0,{mediaTime:t});},get count(){return count;}};
}
test("cold clip does not reveal a still frame; only moving playback reveals",()=>{
    const f=fixture();f.gate.onTimeUpdate();assert.equal(f.count,0);
    f.video.paused=false;f.gate.onPlaying();f.frame(0);assert.equal(f.count,0);
    f.frame(.033);assert.equal(f.count,1);f.video.currentTime=.25;f.gate.onTimeUpdate();assert.equal(f.count,1);
});
test("warm video reuses its playback position without exposing a still",()=>{
    const f=fixture(2.5);f.video.paused=false;f.gate.onPlaying();f.frame(2.5);assert.equal(f.count,0);
    f.frame(2.533);assert.equal(f.count,1);
});
test("older WebKit uses advancing time and guards against seeking/paused frames",()=>{
    const f=fixture(0,false);f.video.paused=false;f.gate.onPlaying();f.video.seeking=true;f.video.currentTime=.1;f.gate.onTimeUpdate();assert.equal(f.count,0);f.video.seeking=false;f.gate.onTimeUpdate();assert.equal(f.count,1);
});
test("fallback source resets startup and disposal cancels callbacks",()=>{
    const f=fixture(1);f.gate.onPlaying();f.gate.reset();f.video.paused=false;f.video.currentTime=0;f.gate.onPlaying();f.frame(0);assert.equal(f.count,0);f.gate.dispose();f.frame(.05);assert.equal(f.count,0);
});
