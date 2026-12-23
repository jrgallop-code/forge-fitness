import assert from 'node:assert/strict';
import test from 'node:test';
import {makeSnapshotRolloutWorker} from './snapshot-rollout-router.js';
import {patchActive} from './patch-live-snapshot.mjs';
test('tools/list stays authorized and combined tool requires both permissions',async()=>{
 const env={PILOT_USER_ID:'a'};const reply=(scopes)=>({result:{tools:scopes.map(name=>({name,inputSchema:{properties:{days:{default:60}}}}))}});
 const active={async fetch(req){const token=req.headers.get('Authorization');if(!token)return new Response('denied',{status:401});const m=await req.json();if(m.method!=='tools/list')return Response.json({unchanged:true});return Response.json(reply(token==='both'?['training_summary','nutrition_summary','save_draft']:['training_summary']));}};
 const worker=makeSnapshotRolloutWorker(active);
 const request=(token,method='tools/list')=>worker.fetch(new Request('https://example.com/mcp',{method:'POST',headers:token?{Authorization:token}:{},body:JSON.stringify({method})}),env,{});
 assert.equal((await request(null)).status,401);
 const one=await (await request('one')).json();assert(!one.result.tools.some(t=>t.name==='analysis_snapshot'));assert.equal(one.result.tools[0].inputSchema.properties.days.default,7);
 const both=await (await request('both')).json();assert.deepEqual(both.result.tools.find(t=>t.name==='analysis_snapshot')._meta.securitySchemes[0].scopes,['training.read','nutrition.read']);assert(both.result.tools.some(t=>t.name==='save_draft'));
 assert.deepEqual(await (await request('both','tools/call')).json(),{unchanged:true});
});
test('patch fails closed when the current verified structure is absent',()=>{assert.throws(()=>patchActive('export default {}'));});

test('surgical patch preserves account checks, rejects one-scope combined calls and makes one snapshot request',async()=>{
 const fixture=`async function getSummary(token, env, uid, scope, args = {}, verified = null) {
 const account = verified || await verifiedUser(token, env);if (!account || account.id !== uid)throw Error();
 const r=await apiFetch(env,"/v1/backup",{});return publishedMetricResponse(await r.json(),scope);
 }
 async function dispatch(method,params,props,env){
 let verified=await verifiedUser(props.levelUpToken,env);if(!verified||verified.id!==props.uid)return {denied:true};
 const reply=result=>result;const suggestions=props.scopes;
 if(method === "tools/call") {if(!props.scopes.includes("training.read"))throw Error();return reply(await getSummary(props.levelUpToken,env,props.uid,params.name,params.arguments,verified));}
 }`;
 const calls=[];const fn=new Function('verifiedUser','apiFetch','publishedMetricResponse',patchActive(fixture)+'; return dispatch');
 const dispatch=fn(async token=>token==='good'?{id:'a'}:null,async(_env,url)=>{calls.push(url);return Response.json({userId:'a',source:'Level Up app',status:'app_published',appPublishedMetrics:{training:{sets:9}}});},()=>({legacy:true}));
 const m={name:'analysis_snapshot',arguments:{}},owner={uid:'a',levelUpToken:'good',scopes:['training.read','nutrition.read']},env={PILOT_USER_ID:'a'};
 assert((await dispatch('tools/call',m,{...owner,scopes:['training.read']},env)).isError);assert.equal(calls.length,0);
 assert((await dispatch('tools/call',m,{...owner,levelUpToken:'bad'},env)).denied);assert.equal(calls.length,0);
 const result=await dispatch('tools/call',m,owner,env);assert.equal(JSON.parse(result.content[0].text).appPublishedMetrics.training.sets,9);
 assert.deepEqual(calls,['/v1/ai-coach/snapshot?scope=combined']);
});

test('audited four-argument legacy is supported without undefined parameters',async()=>{
 const fixture=`async function getSummary(token, env, uid, scope) {
 const account=await verifiedUser(token,env);if(!account||account.id!==uid)throw Error();
 const r=await apiFetch(env,"/v1/backup",{});return publishedMetricResponse(await r.json(),scope);
 }
 async function dispatch(method,params,props,env){
 if(!props.uid)throw Error();const reply=result=>result;
 if(method === "tools/call") {if(!props.scopes.includes("training.read"))throw Error();return reply(await getSummary(props.levelUpToken,env,props.uid,params.name));}
 }`;
 let calls=0;const fn=new Function('verifiedUser','apiFetch','publishedMetricResponse',patchActive(fixture)+';return dispatch');
 const invoke=fn(async()=>{throw Error('Should not make redundant verification request')},async(_env,path,options)=>{calls++;assert.match(path,/snapshot/);return options.headers.Authorization==='Bearer good'?Response.json({userId:'a',source:'Level Up app',status:'app_published',appPublishedMetrics:{training:{sets:9}}}):new Response('Expired',{status:401});},()=>{throw Error('Full backup not allowed')});
 const owner={uid:'a',levelUpToken:'good',scopes:['training.read','nutrition.read']},env={PILOT_USER_ID:'a'},m={name:'analysis_snapshot',arguments:{}};
 assert((await invoke('tools/call',m,{...owner,scopes:['training.read']},env)).isError);assert.equal(calls,0);
 assert((await invoke('tools/call',m,{...owner,levelUpToken:'expired'},env)).isError);
 const result=await invoke('tools/call',m,owner,env);assert.equal(JSON.parse(result.content[0].text).appPublishedMetrics.training.sets,9);assert.equal(calls,2);
});
