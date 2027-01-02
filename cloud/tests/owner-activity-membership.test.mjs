import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {accountUUID} from '../src/apple-account.js';
import {currentMembershipStatuses} from '../src/owner-activity-membership.js';
test('owner list reports current founder, referral, verified production subscription and free without granting access',async()=>{
 const sql=new DatabaseSync(':memory:');
 sql.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,created_at TEXT);CREATE TABLE membership_entitlements(user_id TEXT,tier TEXT);CREATE TABLE growth_pro_access(user_id TEXT,lifetime INTEGER,expires_at TEXT);CREATE TABLE membership_policy(id INTEGER,founding_cutoff_utc TEXT);CREATE TABLE apple_memberships(account_token TEXT,environment TEXT,revoked INTEGER,expires_ms INTEGER);
 INSERT INTO membership_policy VALUES(1,NULL);
 INSERT INTO users VALUES('founder','2026-12-01'),('referral','2026-12-01'),('apple','2026-12-01'),('free','2026-12-01'),('sandbox','2026-12-01'),('expired','2026-12-01');
 INSERT INTO membership_entitlements VALUES('founder','founder');
 INSERT INTO growth_pro_access VALUES('referral',1,NULL);`);
 const now=Date.parse('2027-01-01T15:00:00Z');
 const put=sql.prepare('INSERT INTO apple_memberships VALUES(?,?,?,?)');
 put.run(await accountUUID('apple'),'Production',0,now+100000);put.run(await accountUUID('sandbox'),'Sandbox',0,now+100000);put.run(await accountUUID('expired'),'Production',0,now-100000);
 const db={prepare:q=>({first:async()=>sql.prepare(q).get(),bind:(...args)=>({all:async()=>({results:sql.prepare(q).all(...args)})})})};
 const status=await currentMembershipStatuses(db,['founder','referral','apple','free','sandbox','expired'],now);
 assert.deepEqual(Object.fromEntries(status),{founder:'pro',referral:'pro',apple:'pro',free:'free',sandbox:'free',expired:'free'});
});