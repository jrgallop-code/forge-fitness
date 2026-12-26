import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {growthApi} from '../src/growth-api.js';
const sql=new DatabaseSync(':memory:');
sql.exec("CREATE TABLE users(id TEXT PRIMARY KEY, created_at TEXT NOT NULL);");
for(const name of ['20261213_referral_foundation.sql','20261213_signup_referrals.sql','20261213_z_referral_pro_access.sql'])sql.exec(readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
const db={prepare(q){return {bind(...args){return {first:async()=>sql.prepare(q).get(...args),run:async()=>({meta:{changes:Number(sql.prepare(q).run(...args).changes)}})}}}},async batch(stmts){sql.exec('BEGIN');try{for(const s of stmts)await s.run();sql.exec('COMMIT')}catch(e){sql.exec('ROLLBACK');throw e}}};
const env={DB:db,GROWTH_REFERRALS_ENABLED:'true'};
function user(id,old=false){sql.prepare("INSERT INTO users VALUES(?,datetime('now',?))").run(id,old?'-2 days':'-1 minute')}
async function call(id,code){const r=await growthApi(new Request('https://test.invalid/v1/growth/referral'+(code===undefined?'':'/redeem'),code===undefined?{}:{method:'POST',body:JSON.stringify({code})}),env,id);return {status:r.status,...await r.json()}}
user('sender',true);user('old',true);
const first=await call('sender');assert.equal(first.status,200);assert.match(first.code,/^LU-[A-F0-9]{24}$/);assert.equal((await call('sender')).code,first.code);
assert.equal((await call('sender',first.code)).status,409);assert.equal((await call('old',first.code)).status,409);assert.equal((await call(null)).status,401);
for(let i=1;i<=25;i++){const id='friend'+i;user(id);const result=await call(id,first.code);assert.equal(result.status,200,JSON.stringify(result));assert.equal(result.proGranted,true);assert.equal((await call(id,first.code)).status,200);assert.equal((await call('sender')).qualifiedReferrals,i);assert.equal(sql.prepare('SELECT COUNT(*) n FROM growth_pro_grants WHERE user_id=?').get(id).n,1);assert.equal(sql.prepare('SELECT days FROM growth_pro_grants WHERE user_id=?').get(id).days,30);if(i===3){assert.equal(sql.prepare('SELECT days FROM growth_pro_grants WHERE user_id=?').get('sender').days,90);assert.equal(sql.prepare("SELECT ABS(julianday(expires_at)-julianday('now')-90)<0.001 AS correct FROM growth_pro_access WHERE user_id=?").get('sender').correct,1);}}
assert.equal(sql.prepare('SELECT COUNT(*) n FROM growth_pro_grants WHERE user_id=?').get('sender').n,3);
assert.equal(sql.prepare('SELECT lifetime FROM growth_pro_access WHERE user_id=?').get('sender').lifetime,1);
console.log('PASS: persistent code, authentication, old/self rejection, 25 actual API redemptions, duplicate idempotency, 30-day invitee and 90-day sender rewards, lifetime milestone.');
