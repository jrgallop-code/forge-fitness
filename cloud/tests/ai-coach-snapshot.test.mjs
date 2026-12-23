import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {SNAPSHOT_SQL,readAiCoachSnapshot} from '../src/ai-coach-snapshot.js';
const now='2026-12-22T12:00:00Z';
const published={schemaVersion:1,source:'level-up-app',asOfDate:'2026-12-22',training:{sets:9},nutrition:{calories:2500},weight:{lb:170.4}};
function setup(){
 const sql=new DatabaseSync(':memory:');
 sql.exec(readFileSync(new URL('../migrations/0001_beta_accounts.sql',import.meta.url),'utf8'));
 const user=sql.prepare('INSERT INTO users(id,email,beta_status,created_at,updated_at) VALUES(?,?,?,?,?)');
 const session=sql.prepare('INSERT INTO sessions VALUES(?,?,?,?)');
 const backup=sql.prepare('INSERT INTO backups(user_id,payload,byte_size,created_at,updated_at) VALUES(?,?,?,?,?)');
 for(let i=0;i<5000;i++){user.run('u'+i,'u'+i+'@example.com','active',now,now);session.run('token'+i,'u'+i,'9999',now);}
 for(const id of ['a','b','paused','empty'])user.run(id,id+'@example.com',id==='paused'?'paused':'active',now,now);
 for(const id of ['a','b','paused','empty'])session.run(id,id,'9999',now);
 session.run('expired','a','2020',now);
 backup.run('a',JSON.stringify({summary:{publishedAppMetrics:published},data:{private:'NOT RETURNED'}}),100,now,now);
 backup.run('b',JSON.stringify({summary:{publishedAppMetrics:{...published,training:{sets:99}}}}),100,now,now);
 let calls=0;const db={prepare(q){calls++;return{bind(...args){return{all:async()=>({results:sql.prepare(q).all(...args)})}}}}};
 return {sql,db,calls:()=>calls};
}
test('one indexed own-account lookup, only published app metric fields',async()=>{
 const {sql,db,calls}=setup();
 const r=await readAiCoachSnapshot(db,'a',now,'combined');
 assert.equal(calls(),1);assert.equal(r.status,200);assert.equal(r.body.userId,'a');
 assert.deepEqual(r.body.appPublishedMetrics,{training:published.training,nutrition:published.nutrition,weight:published.weight});
 assert.doesNotMatch(JSON.stringify(r),/NOT RETURNED/);
 const plan=sql.prepare('EXPLAIN QUERY PLAN '+SNAPSHOT_SQL).all('a',now).map(r=>r.detail).join('\n');
 assert.match(plan,/SEARCH s USING INDEX/);assert.match(plan,/SEARCH u USING INDEX/);assert.match(plan,/SEARCH b USING INDEX/);assert.doesNotMatch(plan,/SCAN [sub]/);
});
test('reject invalid, revoked, expired, paused sessions and never select another account',async()=>{
 const {db,sql,calls}=setup();
 for(const token of [null,'nope','expired','paused'])assert.equal((await readAiCoachSnapshot(db,token,now,'combined')).status,401);
 sql.prepare('DELETE FROM sessions WHERE token_hash=?').run('a');
 assert.equal((await readAiCoachSnapshot(db,'a',now,'combined')).status,401);
 assert.equal((await readAiCoachSnapshot(db,'b',now,'training')).body.appPublishedMetrics.training.sets,99);
 assert.equal((await readAiCoachSnapshot(db,'empty',now,'combined')).body.status,'not_published');
 const before=calls();assert.equal((await readAiCoachSnapshot(db,'b',now,'bad')).status,400);assert.equal(calls(),before);
});
test('training and nutrition remain independently scoped, missing data stays missing',async()=>{
 const {db}=setup();
 assert.deepEqual((await readAiCoachSnapshot(db,'a',now,'training')).body.appPublishedMetrics,{training:published.training});
 assert.deepEqual((await readAiCoachSnapshot(db,'a',now,'nutrition')).body.appPublishedMetrics,{weight:published.weight,nutrition:published.nutrition});
});
test('snapshot route hashes the session bearer before bypassing generic full-account verification',()=>{
 const code=readFileSync(new URL('../src/index.js',import.meta.url),'utf8');
 assert.match(code,/url\.pathname === "\/v1\/ai-coach\/snapshot" && request\.method === "GET"[\s\S]*?readAiCoachSnapshot\(env\.DB, token \? await sha256\(token\) : null/);
});
