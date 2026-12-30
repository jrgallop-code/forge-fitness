import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {createGuideVideoPool,installGuideVideoPreloading,GUIDE_PRELOAD_LIMIT} from "../js/workouts/exercise-guide-preload.js";

const url = id => "https://media.leveluphypertrophy.com/form-videos/"+id+".mp4";
class FakeVideo extends EventTarget {
    constructor(){super();this._src="";this.assignments=0;this.loads=0;this.pauses=0;this.readyState=0;this.removed=false;this.error=null;}
    set src(value){this._src=value;this.assignments++;}
    get src(){return this._src;}
    setAttribute(){}
    removeAttribute(name){if(name==="src")this._src="";}
    pause(){this.pauses++;}
    load(){this.loads++;}
    remove(){this.removed=true;}
}
function fixture(){
    const created=[],parked=[],timers=new Map();
    let n=0;
    const pool=createGuideVideoPool({
        createVideo:()=>{const video=new FakeVideo();created.push(video);return video;},
        park:video=>parked.push(video),
        setTimer:fn=>{timers.set(++n,fn);return n;},
        clearTimer:id=>timers.delete(id)
    });
    return {pool,created,parked,timers};
}
test("preload is silent and the very same decoded clip is acquired without reassigning its source",()=>{
    const {pool,created,parked,timers}=fixture();
    const a=pool.warm(url("a"));
    assert.equal(a.autoplay,false);
    assert.equal(a.muted,true);
    assert.equal(a.playsInline,true);
    assert.equal(a.preload,"auto");
    assert.equal(a.assignments,1);
    assert.equal(parked[0],a);
    a.readyState=3;
    assert.equal(pool.warm(url("a")),a);
    assert.equal(created.length,1);
    assert.equal(pool.take(url("a")),a);
    assert.equal(a.assignments,1);
    assert.equal(a.loads,0);
    assert.equal(a.readyState,3);
    assert.equal(pool.size,0);
    assert.equal(timers.size,0);
});
test("memory is capped; expired, failed and evicted clips release their resources",()=>{
    const {pool,timers}=fixture();
    assert.equal(GUIDE_PRELOAD_LIMIT,2);
    const a=pool.warm(url("a")),b=pool.warm(url("b"));
    pool.warm(url("a")); // prioritize current over next
    const c=pool.warm(url("c"));
    assert.equal(pool.size,2);
    assert.equal(b.removed,true);
    assert.equal(b.src,"");
    assert.equal(b.loads,1);
    assert.equal(a.removed,false);
    c.dispatchEvent(new Event("error"));
    assert.equal(pool.size,1);
    assert.equal(c.removed,true);
    assert.equal(pool.take(url("c")),null);
    [...timers.values()][0]();
    assert.equal(pool.size,0);
    assert.equal(a.removed,true);
});
test("recently decoded clips can be retained but errors, cold clips and different variants cannot",()=>{
    const {pool}=fixture();
    const a=pool.warm(url("male/a"));
    pool.take(a.src);
    a.readyState=3;
    assert.equal(pool.remember(url("male/a"),a),true);
    assert.equal(a.pauses,1);
    assert.equal(pool.take(url("female/a")),null);
    assert.equal(pool.take(url("male/a")),a);
    assert.equal(a.assignments,1);
    assert.equal(a.loads,0);
    const failed=new FakeVideo();failed.src=url("other");failed.readyState=3;failed.error={};
    assert.equal(pool.remember(failed.src,failed),false);
    assert.equal(failed.removed,true);
    const cold=new FakeVideo();cold.src=url("cold");
    assert.equal(pool.remember(cold.src,cold),false);
    const fallback=new FakeVideo();fallback.src=url("fallback");fallback.readyState=3;
    assert.equal(pool.remember(url("original"),fallback),false);
    assert.equal(pool.size,0);
});
test("only native iOS prepares current then next after current loads, and opening a guide cancels speculative work", async ()=>{
    const makeEnv=platform=>{
        const requested=[];
        const doc=new EventTarget(),win=new EventTarget();
        const container=()=>({isConnected:true,appendChild(){},remove(){this.isConnected=false;},setAttribute(){},style:{}});
        Object.assign(doc,{hidden:false,body:container(),head:container(),querySelector:()=>null,getElementById:()=>null,
            createElement:tag=>tag==="video"?new FakeVideo():container()});
        Object.assign(win,{Capacitor:{isNativePlatform:()=>platform!=="web",getPlatform:()=>platform},navigator:{onLine:true}});
        const api=installGuideVideoPreloading({doc,win,resolveVideo:id=>{requested.push(id);return {src:url(id)};}});
        const send=(type,detail)=>doc.dispatchEvent(new CustomEvent(type,{detail}));
        return {doc,win,api,requested,send};
    };
    const web=makeEnv("web");
    web.send("levelup:prepare-form-guide",{logger:{isConnected:true},currentId:"a",nextId:"b"});
    web.send("levelup:open-exercise-guide",{exerciseId:"a"});
    assert.deepEqual(web.requested,[]);
    const native=makeEnv("ios");
    try{
        const logger={isConnected:true};
        native.send("levelup:prepare-form-guide",{logger,currentId:"a",nextId:"b"});
        native.send("levelup:prepare-form-guide",{logger,currentId:"a",nextId:"b"});
        await new Promise(r=>setTimeout(r,260));
        assert.deepEqual(native.requested,["a"]);
        // The warm clip is adopted by the real renderer, no repeat src assignment.
        native.send("levelup:open-exercise-guide",{exerciseId:"a"});
        const current=native.api.take({src:url("a")});
        assert.ok(current);
        assert.equal(current.assignments,1);
        current.readyState=3;
        current.dispatchEvent(new Event("loadeddata"));
        await new Promise(r=>setTimeout(r,420));
        assert.deepEqual(native.requested,["a","a"]); // no background next after opening
        native.api.remember({src:url("a")},current);
        assert.equal(native.api.take({src:url("a")}),current);
        // New active exercise is prepared; its next waits for its loaded frame.
        native.send("levelup:prepare-form-guide",{logger,currentId:"c",nextId:"d"});
        await new Promise(r=>setTimeout(r,260));
        assert.deepEqual(native.requested,["a","a","c"]);
        const c=native.api.take({src:url("c")});
        c.readyState=3;
        c.dispatchEvent(new Event("canplay"));
        await new Promise(r=>setTimeout(r,400));
        assert.deepEqual(native.requested,["a","a","c","d"]);
        native.doc.hidden=true;
        native.doc.dispatchEvent(new Event("visibilitychange"));
        assert.equal(native.api.take({src:url("d")}),null);
    } finally {native.win.dispatchEvent(new Event("pagehide"));}
});
test("renderer adopts prepared video and reveals its decoded frame synchronously without restarting it",()=>{
    const source=readFileSync("js/workouts/exercise-guide-videos.js","utf8");
    assert.match(source,/const preparedVideo = preloading\.take\(config\)/);
    assert.match(source,/const video = preparedVideo \|\| document\.createElement\("video"\)/);
    assert.match(source,/if \(previewSrc && video\.readyState < 2\) video\.poster = previewSrc/);
    assert.match(source,/if \(!preparedVideo\) video\.src = config\.src;\s*revealFrame\(\)/);
    assert.match(source,/if \(card\.isConnected\) continue;\s*mountedVideoCards\.delete\(card\);\s*dispose\(\)/);
    assert.match(source,/preloading\.remember\(config, video\)/);
    const logger=readFileSync("js/workouts/workout-logger-compact.js","utf8");
    assert.match(logger,/levelup:prepare-form-guide/);
    assert.match(logger,/currentId:card\.dataset\.exerciseId, nextId:latest\[index\+1\]\?\.dataset\.exerciseId/);
});
