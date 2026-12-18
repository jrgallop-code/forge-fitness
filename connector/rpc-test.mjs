// Test actual JSON-RPC request dispatch with a simulation of an already-authenticated OAuth provider.
// This does not test cryptographic token validation; retain the existing OAuth smoke suite for that.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
const hook=registerHooks({resolve(specifier,context,next){
 if(specifier==='@cloudflare/workers-oauth-provider')return {shortCircuit:true,url:'data:text/javascript,'+encodeURIComponent('export default class Provider {constructor(options){this.api=options.apiHandler} fetch(req,env,ctx){return this.api.fetch(req,env,ctx)}}')};
 return next(specifier,context)
}});
const {default:worker}=await import('./worker.js');
hook.deregister();
const now=new Date().toISOString().slice(0,10);
let requests=[];
globalThis.fetch=async(url)=>{
 requests.push(String(url));
 if(url.endsWith('/v1/me'))return Response.json({user:{id:'test-user',betaStatus:'active'}});
 if(url.endsWith('/v1/backup'))return Response.json({updatedAt:now,backup:{data:{forge_workout_sessions:[{date:now,exercises:[{exerciseId:'barbell-bench-press',sets:[{completed:true,weight:100,reps:8}]}]}]}}});
 throw Error('unexpected URL');
};
const env={ISSUER:'https://connector.example',PILOT_USER_ID:'test-user',CALLBACK:'https://chatgpt.com/connector_platform_oauth_redirect',LIVE_ACCOUNT:'1',OAUTH_KV:{},DB:{prepare:()=>({bind:()=>({first:async()=>({})})})}};
const ctx={props:{uid:'test-user',nonce:'nonce',levelUpToken:'mock',scopes:['training.read','drafts.write']}};
const call=async(method,params={})=>{const response=await worker.fetch(new Request(env.ISSUER+'/mcp',{method:'POST',body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})}),env,ctx);assert.equal(response.status,200);return response.json()};
const tools=(await call('tools/list')).result.tools;
assert.deepEqual(tools.find(x=>x.name==='training_summary').inputSchema.required,[]);
assert(!tools.some(x=>x.name==='nutrition_summary'));
const preview=tools.find(x=>x.name==='preview_plan');
assert.equal(preview._meta.ui.resourceUri,'ui://level-up/plan-preview-v2.html');
assert.equal((await call('resources/read',{uri:preview._meta.ui.resourceUri})).result.contents[0].mimeType,'text/html;profile=mcp-app');
const pr=(await call('tools/call',{name:'preview_plan',arguments:{title:'Test',days:[[{id:'barbell-bench-press',sets:3,low:6,high:8}]]}})).result;
assert.equal(pr.structuredContent.title,'Test');
assert.equal(pr.structuredContent.routines[0].workingSets,3);
requests=[];
const data=JSON.parse((await call('tools/call',{name:'training_summary',arguments:{days:7}})).result.content[0].text);
assert.equal(data.range.days,7);
assert.deepEqual(requests,['https://api.leveluphypertrophy.com/v1/me','https://api.leveluphypertrophy.com/v1/backup']);
assert((await call('tools/call',{name:'training_summary',arguments:{days:90}})).result.isError);
assert((await call('tools/call',{name:'nutrition_summary',arguments:{}})).result.isError);
assert.equal((await call('prompts/list')).result.prompts.length,4);
console.log('MCP dispatch: optional dates, scoped prompts, preview resource, scoped data and reduced verification calls passed (mocked OAuth/API)');
const menu=(await call('tools/call',{name:'analysis_options',arguments:{}})).result;
assert(menu.structuredContent.prompts.some(x=>x.label==='Training plan'));
assert.equal(tools.find(x=>x.name==='analysis_options')._meta.ui.resourceUri,'ui://level-up/coach-home-v1.html');
const home=(await call('resources/read',{uri:'ui://level-up/coach-home-v1.html'})).result.contents[0];
assert.match(home.text,/Level Up logo/);
assert(tools.some(x=>x.name==='build_workout'));
assert.deepEqual(tools.find(x=>x.name==='search_exercises').inputSchema.required,[]);
const found=JSON.parse((await call('tools/call',{name:'search_exercises',arguments:{query:'bench press'}})).result.content[0].text);
assert(found.exercises.length>0);
const draft=(await call('tools/call',{name:'build_workout',arguments:{title:'Test',days:[[{id:'barbell-bench-press',sets:3,low:6,high:8}]]}})).result;
assert(draft.structuredContent.draft.days.length===1);
assert((await call('tools/call',{name:'build_workout',arguments:{title:'Bad',days:[[{id:'custom-fake',sets:3,low:6,high:8}]]}})).result.isError);
console.log('Branded prompt menu and validated build_workout RPC passed.');
const bound=[];
env.LEVEL_UP_API={fetch:async req=>{bound.push(new URL(req.url).pathname);assert.equal(req.headers.get('Authorization'),'Bearer mock');return globalThis.fetch(req.url)}};
assert((await call('tools/call',{name:'training_summary',arguments:{days:7}})).result.content.length);
assert.deepEqual(bound,['/v1/me','/v1/backup']);
console.log('Existing production API service binding used without public-network fallback.');
