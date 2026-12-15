import test from 'node:test';
import assert from 'node:assert/strict';
import {referralReport} from '../src/subscription-report.js';
test('referral reporting includes active, expired, lifetime and historical grants',async()=>{
 const now=Date.parse('2026-12-15T12:00:00Z');
 const rows=[{id:'a',expires_at:'2027-01-01 00:00:00',lifetime:0},{id:'b',expires_at:'2026-12-01 00:00:00',lifetime:0},{id:'c',expires_at:null,lifetime:1}];
 const grants=[{user_id:'a',grant_key:'invite:a',days:30,granted_at:'2026-12-01 00:00:00'}];
 const db={prepare(sql){return {all:async()=>({results:sql.includes('JOIN users')?rows:grants}),first:async()=>({signups:3,qualified:3,grants:1})}}};
 const result=await referralReport(db,now);
 assert.equal(result.active,2);assert.equal(result.expired,1);assert.equal(result.lifetime,1);
 assert.equal(result.people[0].history[0].days,30);assert.equal(result.signups,3);
});
