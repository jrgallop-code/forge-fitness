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
 const r=await call(db,who,'training_summary',{days:14});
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
 await assert.rejects(call(db,who,'nutrition_summary',{}));const r=await call(db,{...who,scopes:['nutrition.read']},'nutrition_summary',{days:14});assert.equal(r.days[0].calories,300);assert.equal(r.weights[0].weightLb,165);assert(!JSON.stringify(r).includes('SECRET'));await assert.rejects(call(db,{uid:'b',scopes:['nutrition.read']},'nutrition_summary',{}));
});


import {history,nutritionHistory,previewPlan,analysisPrompts} from './core.js';
import {oauthStorage} from './oauth-storage.js';
import {UI_HTML,UI_URI} from './preview-ui.js';
const now=Date.parse('2026-12-18T15:00:00Z');
const row=(data)=>({payload:JSON.stringify({data}),updated_at:'2026-12-18'});
test('explicit 60 day history, inclusive dates, use logged date, canonical pounds and retain custom or expanded exercises',()=>{
 const result=history(row({forge_workout_sessions:[
  {id:'older',date:'2026-10-19',exercises:[]},
  {id:'edge',date:'2026-10-20',completedAt:'2026-10-21T05:00:00Z',exercises:[{exerciseId:'incline-machine-chest-press',equipment:'Machine',sets:[{completed:true,reps:10,weight:100}]}]},
  {id:'manual',date:'2026-12-18',exercises:[{exerciseId:'custom-foo',name:'My Chest Press',sets:[{reps:10,weight:45,dropSets:[{reps:5,weight:25}]},{completed:false,reps:12},{completed:true,reps:5,isWarmup:true}]}]}
 ]}),now,60);
 assert.equal(result.range.start,'2026-10-20');assert.equal(result.sessions.length,2);assert.equal(result.sessions[0].day,'2026-10-20');
 assert.equal(result.sessions[0].exercises[0].sets[0].unit,'lb');
 assert.equal(result.sessions[1].exercises[0].exercise,'My Chest Press');assert.equal(result.quality.workingSets,2);
 assert.equal(result.sessions[1].exercises[0].sets[0].dropSets.length,1);assert.equal(result.quality.unmatchedExercises,1);
 assert.throws(()=>history(row({forge_workout_sessions:[]}),now,61));
 assert.equal(history(row({forge_workout_sessions:[]}),now).range.start,'2026-12-12');
});
test('FatSecret reference is missing not a zero; report known subtotal separately and retain weights',()=>{
 const date='2026-12-18';const r=nutritionHistory(row({level_up_food_log_v1:{[date]:[{source:'fatsecret',fatSecretFoodId:'123',quantity:1},{nutrition:{calories:400,protein:40,carbs:20,fat:10}}]},level_up_food_log_complete_days_v1:{[date]:true},forge_weight_entries:[{date,weight:165}]}),now);
 assert.equal(r.days[0].calories,null);assert.equal(r.days[0].knownSubtotal.calories,400);
 assert.equal(r.days[0].providerMissing,1);assert.equal(r.days[0].complete,false);assert.equal(r.weights[0].weightLb,165);
 assert.equal(r.quality.completeCaloriesDays,0);
});
test('preview is separate from write, includes exact Level Up exercises and image reference',async()=>{
 const input={title:'Chest priority',days:[[{id:'barbell-bench-press',sets:3,low:6,high:8}]]};
 const before=raw.prepare('SELECT count(*) n FROM ai_drafts').get().n;
 const p=await call(db,who,'preview_plan',input);
 assert.equal(p.routines[0].workingSets,3);assert.equal(p.routines[0].exercises[0].name,'Barbell Bench Press');
 assert.equal(p.routines[0].exercises[0].imageUrl?.startsWith('https://app.leveluphypertrophy.com/assets/exercise-thumbnails/'),true);
 assert.equal(raw.prepare('SELECT count(*) n FROM ai_drafts').get().n,before);
 assert.throws(()=>previewPlan({title:'bad',days:[[{id:'unknown',sets:3,low:6,high:8}]]}));
 assert.match(UI_HTML,/ui\/notifications\/tool-result/);assert.match(UI_URI,/^ui:\/\//);assert.equal(analysisPrompts.length,5);
});
test('indexed OAuth prefix scan returns only relevant unexpired keys, with cursor',async()=>{
 const sql=new DatabaseSync(':memory:');
 sql.exec('CREATE TABLE oauth_storage(key TEXT PRIMARY KEY,value TEXT,expires INTEGER,metadata TEXT)');
 const ins=sql.prepare('INSERT INTO oauth_storage VALUES (?,?,?,?)');
 for (const key of ['a:1','grant:1','grant:2','grant:3','z:1'])ins.run(key,'v',null,null);
 const reads=[];const kv=oauthStorage({prepare:q=>({bind:(...args)=>({all:async()=>{reads.push(q);return {results:sql.prepare(q).all(...args)}}})})});
 const first=await kv.list({prefix:'grant:',limit:2});
 assert.deepEqual(first.keys.map(k=>k.name),['grant:1','grant:2']);assert.equal(first.list_complete,false);
 const next=await kv.list({prefix:'grant:',cursor:first.cursor,limit:2});
 assert.deepEqual(next.keys.map(k=>k.name),['grant:3']);assert.equal(next.list_complete,true);
 assert.match(reads[0],/key>=\? AND key<\?/);
});

import {canBuild,searchExercises} from './core.js';
import {PROMPTS_HTML,PROMPTS_URI} from './prompts-ui.js';
import {LOGO_DATA_URI} from './brand.js';
import vm from 'node:vm';
test('workout builder catalog exclusively returns built-in rep exercise IDs',async()=>{
 const catalog=await call(db,who,'exercise_catalog',{});
 assert.equal(Object.keys(catalog).length,327);
 assert(Object.keys(catalog).every(canBuild));
 const matches=searchExercises({query:'chest press',equipment:'Machine',limit:30});
 assert(matches.total>0);
 assert(matches.exercises.every(e=>canBuild(e.id)&&e.equipment==='Machine'));
 assert.equal(searchExercises({query:'imaginary custom exercise'}).total,0);
 assert(!canBuild('custom-chest-press'));
 assert(!canBuild('wall-sit'));
 const input={title:'Test',days:[[{id:'barbell-bench-press',sets:3,low:6,high:8}]]};
 assert.equal((await call(db,who,'build_workout',input)).draft.days[0][0].id,'barbell-bench-press');
 for(const item of [{id:'custom-chest-press',sets:3,low:6,high:8},{id:'wall-sit',sets:3,low:6,high:8},{id:'barbell-bench-press',name:'Spoofed name',sets:3,low:6,high:8}]){
  await assert.rejects(call(db,who,'build_workout',{title:'Test',days:[[item]]}));
  await assert.rejects(call(db,who,'save_draft',{days:[[item]]}));
 }
});
test('prompt and preview widget embed original Level Up logo and executable UI bridge',()=>{
 assert(LOGO_DATA_URI.startsWith('data:image/webp;base64,'));
 for(const html of [PROMPTS_HTML,UI_HTML]){
  assert(html.includes(LOGO_DATA_URI));assert.match(html,/ui\/initialize/);
  const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];assert(script);new vm.Script(script);
 }
 assert.match(PROMPTS_URI,/^ui:\/\/level-up\//);
 assert.match(PROMPTS_HTML,/Ask coach/);assert.match(PROMPTS_HTML,/ui\/message/);
 assert.match(UI_HTML,/Save draft/);assert.match(UI_HTML,/tools\/call/);
});

import {decodeDraftMetadata} from './draft-metadata.js';
test('approved title and description round-trip with legacy compatibility',async()=>{
 const description='Build chest strength and size with progressive resistance.';
 const preview=await call(db,who,'build_workout',{title:'Chest priority',description,...args});
 assert.equal(preview.description,description);assert.equal(preview.draft.description,description);
 const saved=await write(who,preview.draft);assert.equal(saved.description,description);
 const rows=raw.prepare('SELECT body FROM ai_drafts WHERE user_id=?').all('a').map(decodeDraftMetadata);
 assert(rows.some(x=>x.description===description&&x.title==='Chest priority'&&x.body===saved.body));
 assert.equal(decodeDraftMetadata({body:'Day 1'}).body,'Day 1');
 assert(previewPlan({title:'Test',...args}).description.length>0);
 await assert.rejects(write(who,{...args,description:42}));
});

test('default seven-day analysis returns only app-published fields or unavailable',async()=>{
 raw.prepare('DELETE FROM backups').run();
 const snapshot={schemaVersion:1,source:'level-up-app',asOfDate:'2026-12-22',training:{sets:9},weight:{lb:170.4},nutrition:{calories:2500}};
 raw.prepare('INSERT INTO backups VALUES(?,?,?)').run('a',JSON.stringify({summary:{publishedAppMetrics:snapshot},data:{SECRET:true}}),'today');
 const combined=await call(db,{...who,scopes:['training.read','nutrition.read']},'analysis_snapshot',{});
 assert.deepEqual(combined.appPublishedMetrics,{training:snapshot.training,weight:snapshot.weight,nutrition:snapshot.nutrition});
 assert.deepEqual((await call(db,who,'training_summary',{})).appPublishedMetrics,{training:snapshot.training});
 await assert.rejects(call(db,who,'analysis_snapshot',{}));
 raw.prepare('UPDATE backups SET payload=? WHERE user_id=?').run('{}','a');
 assert.equal((await call(db,who,'training_summary',{})).status,'not_published');
});
