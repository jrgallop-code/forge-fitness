import test from "node:test";
import assert from "node:assert/strict";
import {requestAnalytics,clearAnalyticsCache} from "../admin/analytics-request-cache.js";

test("owner analytics request cache coalesces, expires, isolates owners and retries failures", async () => {
  let now=1000, calls=0, fail=false;
  const savedFetch=globalThis.fetch, savedNow=Date.now;
  Date.now=()=>now;
  globalThis.fetch=async (url, opts)=>{
    calls++;
    return {ok:!fail,json:async()=>fail?{error:"blocked"}:{call:calls,token:opts.headers.Authorization,path:url}};
  };
  try {
    clearAnalyticsCache();
    const path="/v1/admin/analytics?days=30";
    const [a,b]=await Promise.all([requestAnalytics(path,"one"),requestAnalytics(path,"one")]);
    assert.deepEqual(a,b);assert.equal(calls,1);
    assert.equal((await requestAnalytics(path,"one")).call,1);
    await requestAnalytics(path+"0","one");assert.equal(calls,2);
    now+=300001;
    await requestAnalytics(path,"one");assert.equal(calls,3);
    const other=await requestAnalytics(path,"two");assert.equal(calls,4);assert.equal(other.token,"Bearer two");
    fail=true;
    await assert.rejects(requestAnalytics("/v1/admin/daily-activity?date=2026-12-18","two"),/blocked/);
    fail=false;
    await requestAnalytics("/v1/admin/daily-activity?date=2026-12-18","two");assert.equal(calls,6);
    clearAnalyticsCache();await requestAnalytics(path,"two");assert.equal(calls,7);
    await assert.rejects(requestAnalytics(path,""),/sign-in/);
  } finally {clearAnalyticsCache();globalThis.fetch=savedFetch;Date.now=savedNow;}
});
