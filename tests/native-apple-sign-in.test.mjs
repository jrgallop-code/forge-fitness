import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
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
    assert.match(source, /if \(localDataPresent && \(sameAccount \|\| sameOwner[\s\S]*saveSession\(payload\)[\s\S]*await uploadPreservedLocalData/);
    assert.match(source, /verifyBackupSnapshot\(payload\.backup\)/);
});
