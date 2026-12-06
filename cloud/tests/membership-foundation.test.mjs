import test from 'node:test';
import assert from 'node:assert/strict';
import { readMembership } from '../src/membership-foundation.js';
function env(cutoff, grant=null) {
 const writes=[];
 return {writes,DB:{prepare(sql){return {bind(...args){this.args=args;return this;},async first(){return sql.includes('membership_policy')?{founding_cutoff_utc:cutoff}:grant;},async run(){writes.push({sql,args:this.args});}};}}};
}
test('unset cutoff never grants or changes billing',async()=>{
 const e=env(null); const result=await readMembership({id:'a',created_at:'2026-01-01T00:00:00Z'},e);
 assert.equal(result.tier,'unassigned');assert.equal(result.billingActive,false);assert.equal(e.writes.length,0);
});
test('permanent grant remains active even with no cutoff',async()=>{
 const e=env(null,{tier:'founder',granted_at:'2026-12-03T00:00:00Z'});
 assert.equal((await readMembership({id:'a'},e)).permanentPro,true);
});
test('configured past cutoff binds authenticated account and uses inclusive cutoff date',async()=>{
 const cutoff='2026-01-01T00:00:00Z';const e=env(cutoff);
 await readMembership({id:'a'},e);assert.equal(e.writes.length,1);
 assert.deepEqual(e.writes[0].args,[cutoff,'a',cutoff]);assert.ok(e.writes[0].sql.includes('julianday(created_at) <= julianday(?)'));
});
