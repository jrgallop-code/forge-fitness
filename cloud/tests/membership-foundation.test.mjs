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

import {grantLifetimePro,claimReservedLifetimePro} from '../src/membership-foundation.js';
import {DatabaseSync} from 'node:sqlite';
test('lifetime grant matches one existing account, is idempotent and preserves founders',async()=>{
 const db=new DatabaseSync(':memory:');
 db.exec("CREATE TABLE pending_lifetime_pro(email TEXT PRIMARY KEY COLLATE NOCASE,reserved_at TEXT DEFAULT CURRENT_TIMESTAMP,claimed_user_id TEXT,claimed_at TEXT,revoked_at TEXT);CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT);CREATE TABLE membership_entitlements(user_id TEXT PRIMARY KEY,tier TEXT,granted_at TEXT,source TEXT,cutoff_utc TEXT);INSERT INTO users VALUES('a','test@example.com'),('b','founder@example.com');INSERT INTO membership_entitlements VALUES('b','founder','original','founding_cutoff','cutoff')");
 const adapter=(sql,args=[])=>({bind:(...v)=>adapter(sql,v),all:()=>({results:db.prepare(sql).all(...args)}),first:()=>db.prepare(sql).get(...args),run:()=>db.prepare(sql).run(...args)});
 const d1={prepare:sql=>adapter(sql),batch:async statements=>{db.exec('BEGIN');try{for(const s of statements)s.run();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}};
 assert.equal((await grantLifetimePro(d1,'missing@example.com')).pending,true);
 assert.equal((await grantLifetimePro(d1,'TEST@example.com')).permanentPro,true);
 assert.equal((await grantLifetimePro(d1,'test@example.com')).tier,'complimentary');
 assert.equal((await grantLifetimePro(d1,'founder@example.com')).tier,'founder');
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM membership_entitlements').get().n,2);
 db.exec("INSERT INTO users VALUES('c','missing@example.com')");
 await claimReservedLifetimePro(d1,'c','MISSING@example.com');
 assert.equal(db.prepare("SELECT tier FROM membership_entitlements WHERE user_id='c'").get().tier,'complimentary');
 assert.equal(db.prepare("SELECT claimed_user_id FROM pending_lifetime_pro WHERE email='missing@example.com'").get().claimed_user_id,'c');
});
