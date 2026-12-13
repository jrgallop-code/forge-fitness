import test from 'node:test';
import assert from 'node:assert/strict';
import {randomToken,tokenHash,verifyPKCE,ACCESS_TOKEN_SECONDS,AUTHORIZATION_CODE_SECONDS} from '../src/mcp-auth-primitives.js';
test('PKCE RFC 7636 vector',async()=>{assert.equal(await verifyPKCE('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk','E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'),true)});
test('reject invalid verifier',async()=>{assert.equal(await verifyPKCE('bad','E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'),false)});
test('tokens are random and hashed',async()=>{const a=randomToken(),b=randomToken();assert.match(a,/^[a-f0-9]{64}$/);assert.notEqual(a,b);assert.notEqual(await tokenHash(a),a);assert.equal(await tokenHash(a),await tokenHash(a))});
test('short lifetimes',()=>{assert.equal(ACCESS_TOKEN_SECONDS,900);assert.equal(AUTHORIZATION_CODE_SECONDS,120)});
