import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {call,check} from './core.js';
const raw=new DatabaseSync(':memory:');
raw.exec("CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES ('a'),('b'); CREATE TABLE backups(user_id TEXT,payload TEXT,updated_at TEXT);"+readFileSync('schema.sql','utf8'));
const db={prepare:s=>({bind:(...v)=>({first:()=>raw.prepare(s).get(...v),run:()=>raw.prepare(s).run(...v)})})};
const who={uid:'a',scopes:['training.read','drafts.write']},args={days:[[{id:'barbell-bench-press',sets:3,low:6,high:8}]]};
const write=(x,a)=>call(db,x,'save_draft',a);
test('reject wrong scope, invalid IDs and owner injection',async()=>{
 for(const x of [{...args,user_id:'b'},{days:[[{...args.days[0][0],id:'__proto__'}]]},{days:[]}])await assert.rejects(write(who,x));
 await assert.rejects(write({...who,scopes:['training.read']},args))
});
test('deduplicate and scope to caller',async()=>{
 await write(who,args);await write(who,args);
 assert.equal(raw.prepare('select count(*) as n from ai_drafts').get().n,1);
 assert.equal(raw.prepare('select user_id from ai_drafts').get().user_id,'a')
});
test('filter private data and prevent cross-account reads',async()=>{
 const row={date:new Date().toISOString(),notes:'SECRET',exercises:[{exerciseId:'barbell-bench-press',sets:[{completed:true,reps:7,weight:100,notes:'SECRET'},{completed:false,reps:8}]}]};
 raw.prepare('INSERT INTO backups VALUES (?,?,?)').run('a',JSON.stringify({data:{forge_workout_sessions:JSON.stringify([row]),other:'SECRET'}}),'today');
 const r=await call(db,who,'training_summary',{});
 assert.equal(r.sessions[0].exercises[0].sets.length,1);
 assert(!JSON.stringify(r).includes('SECRET'));
 await assert.rejects(call(db,{...who,uid:'b'},'training_summary',{}))
});
test('OAuth audience, redirect, scopes and S256',()=>{
 const env={ISSUER:'https://example.org',CALLBACK:'https://chatgpt.com/connector_platform_oauth_redirect'};
 const a={redirectUri:env.CALLBACK,responseType:'code',state:'state',codeChallengeMethod:'S256',codeChallenge:'x'.repeat(43),resource:env.ISSUER+'/mcp',scope:['training.read']};
 check(a,env);
 for(const patch of [{redirectUri:'https://example.com'},{resource:'wrong'},{scope:['admin']},{codeChallengeMethod:'plain'}])assert.throws(()=>check({...a,...patch},env))
})

test('nutrition is separately consented, dated and owner scoped',async()=>{
 const date=new Date().toISOString().slice(0,10);raw.prepare('DELETE FROM backups').run();raw.prepare('INSERT INTO backups VALUES (?,?,?)').run('a',JSON.stringify({data:{level_up_food_log_v1:{[date]:[{name:'SECRET',nutrition:{calories:300,protein:25,carbs:30,fat:10}}]},level_up_food_log_complete_days_v1:{[date]:true},forge_weight_entries:[{date,weight:165}]}}),'today');
 await assert.rejects(call(db,who,'nutrition_summary',{}));const r=await call(db,{...who,scopes:['nutrition.read']},'nutrition_summary',{});assert.equal(r.days[0].calories,300);assert.equal(r.weights[0].weightLb,165);assert(!JSON.stringify(r).includes('SECRET'));await assert.rejects(call(db,{uid:'b',scopes:['nutrition.read']},'nutrition_summary',{}));
});
