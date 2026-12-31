import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import vm from "node:vm";
import { requestSignInJson, withDeadline } from "../js/account/signin-request.js";

test("an optional operation gets a bounded deadline and a result can finish normally", async () => {
    assert.equal(await withDeadline(async () => "ok", 500, "timeout"), "ok");
    await assert.rejects(withDeadline(() => new Promise(() => {}), 15, "metadata unavailable"), /metadata unavailable/);
});

test("Apple verification returns the response and payload", async () => {
    const response = { ok: true, json: async () => ({ token: "test-token" }) };
    const result = await requestSignInJson("/v1/session/apple", { method: "POST" }, {
        fetchImpl: async (_url, options) => {
            assert.equal(options.method, "POST");
            assert.equal(options.signal.aborted, false);
            return response;
        }
    });
    assert.equal(result.response, response);
    assert.equal(result.payload.token, "test-token");
});

test("a stalled request aborts, including a stalled response body", async () => {
    for (const stalledBody of [false, true]) {
        let signal;
        await assert.rejects(requestSignInJson("/v1/session/apple", {}, {
            timeoutMs: 15,
            timeoutMessage: "verification timed out",
            fetchImpl: async (_url, options) => {
                signal = options.signal;
                if (stalledBody) return { json: () => new Promise(() => {}) };
                return new Promise(() => {});
            }
        }), /verification timed out/);
        assert.equal(signal.aborted, true);
    }
});

test("native Apple authorization is retained, main-queue driven, and reset on completion", () => {
    const source = readFileSync("ios/App/App/LevelUpNativeAuthPlugin.swift", "utf8");
    assert.match(source, /DispatchQueue\.main\.async/);
    assert.match(source, /activeController = controller[\s\S]*controller\.performRequests\(\)/);
    assert.match(source, /guard activeController === controller/);
    assert.match(source, /resetAuthorization\(\)[\s\S]*call\.resolve/);
    assert.match(source, /timeout\?\.cancel\(\)/);
    assert.match(source, /activeController = nil/);
    assert.match(source, /request\.nonce = sha256\(nonce\)/);
    assert.match(source, /credential\.authorizationCode/);
});

test("the first-launch flow bounds optional metadata and still verifies and preserves account ownership", () => {
    const source = readFileSync("js/account/first-launch-login.js", "utf8");
    assert.match(source, /withDeadline\(analyticsRuntimeContext, 800/);
    assert.match(source, /requestSignInJson\(`\$\{API_URL\}\/v1\/session\/apple`/);
    assert.match(source, /!response\.ok \|\| !payload\?\.token[\s\S]*await activateSession\(payload\)/);
    assert.match(source, /if \(localDataPresent && !sameAccount && !sameOwner && \(previousAccount \|\| previousOwner\)\) \{[\s\S]*throw new Error/);
    assert.match(source, /if \(localDataPresent && \(sameAccount \|\| sameOwner[\s\S]*saveSession\(payload\)[\s\S]*return false/);
    assert.doesNotMatch(source, /await uploadPreservedLocalData/);
    assert.match(source, /await requestSignInJson\(`\$\{API_URL\}\$\{endpoint\}`/);
    assert.match(source, /await requestSignInJson\(`\$\{API_URL\}\/v1\/session\/transfer`/);
    assert.match(source, /verifyBackupSnapshot\(payload\.backup\)/);
});


test("returning member opens immediately with local history intact, instead of waiting for any backup operation", async () => {
    const source = readFileSync("js/account/first-launch-login.js", "utf8");
    const extract = (begin, end) => source.slice(source.indexOf(begin), source.indexOf(end, source.indexOf(begin)));
    const local = new Map([
        ["level_up_local_data_owner", "member-A"],
        ["forge_workout_sessions", JSON.stringify([{id:"offline-new-workout"}])],
        ["level_up_cloud_account", JSON.stringify({id:"member-A"})]
    ]);
    const context = vm.createContext({
        localStorage:{getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)},
        ACCOUNT_KEY:"level_up_cloud_account", SESSION_KEY:"level_up_cloud_session", LOCAL_DATA_OWNER_KEY:"level_up_local_data_owner",
        GUEST_MODE_KEY:"level_up_guest_mode", isNativeIOS:()=>true,
        requireNativeLoginStorageReady:()=>{}, withDeadline:()=>{throw new Error("Backing up or restoring should not happen here");}
    });
    vm.runInContext(extract("async function activateSession(", "function setEmailMode(") + extract("function saveSession(", "function continueWithoutAccount("), context);
    const result = await vm.runInContext('activateSession({token:"new-token", user:{id:"member-A"}})', context);
    assert.equal(result,false);
    assert.equal(JSON.parse(local.get("level_up_cloud_session")).token,"new-token");
    assert.equal(JSON.parse(local.get("forge_workout_sessions"))[0].id,"offline-new-workout");
    await assert.rejects(vm.runInContext('activateSession({token:"other-token", user:{id:"member-B"}})', context),/another account/);
    assert.equal(JSON.parse(local.get("level_up_cloud_session")).token,"new-token");
    assert.equal(JSON.parse(local.get("forge_workout_sessions"))[0].id,"offline-new-workout");
});

test("account refresh does not sign out based on backup failures or stale auth requests", async () => {
    const source = readFileSync("js/more/account-cloud-ui.js", "utf8");
    const code = source.slice(source.indexOf("async function refreshAccount()"), source.indexOf("async function uploadBackup()"));
    let sessionToken = "old";
    let cleared = 0;
    let saved = null;
    let me = Promise.resolve({ user: { id: "user" } });
    let meta = () => Promise.reject(Object.assign(new Error("backup failed"), { status: 401 }));
    const context = vm.createContext({
        getSession: () => ({ token: sessionToken }),
        api: path => path === "/v1/me" ? me : meta(),
        clearSession: () => { cleared++; },
        localStorage: { setItem: (_key, value) => { saved = JSON.parse(value); } },
        ACCOUNT_KEY: "account",
        renderSession() {},
        renderRemoteMeta() {},
        setMessage() {}
    });
    vm.runInContext(code, context);
    await context.refreshAccount();
    assert.equal(cleared, 0);
    assert.equal(saved.id, "user");
    let fail;
    me = new Promise((_resolve, reject) => { fail = reject; });
    const pending = context.refreshAccount();
    sessionToken = "new";
    fail(Object.assign(new Error("expired"), { status: 401 }));
    await pending;
    assert.equal(cleared, 0);
    me = Promise.reject(Object.assign(new Error("expired"), { status: 401 }));
    await context.refreshAccount();
    assert.equal(cleared, 1);
});
