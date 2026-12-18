import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,next){return s==='cloudflare:workers'?{shortCircuit:true,url:'data:text/javascript,export class WorkerEntrypoint {}'}:next(s,c)}});
const {default:w}=await import('./worker.js');
const env={ISSUER:'https://connect.leveluphypertrophy.com',CALLBACK:'https://chatgpt.com/connector_platform_oauth_redirect',PILOT_USER_ID:'fake',OAUTH_KV:{get:async()=>null,put:async()=>{}}};
for(let path of ['/mcp','/.well-known/oauth-protected-resource/mcp','/.well-known/oauth-authorization-server']){
 const r=await w.fetch(new Request(env.ISSUER+path),env,{});
 console.log(path,r.status,r.headers.get('www-authenticate'),(await r.text()).slice(0,180))
}
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const store=new Map();
env.APP='https://app.leveluphypertrophy.com';
env.OAUTH_KV={get:async(k,t)=>!store.has(k)?null:t==='json'||t?.type==='json'?JSON.parse(store.get(k)):store.get(k),put:async(k,v)=>store.set(k,v),delete:async k=>store.delete(k),list:async()=>({keys:[],list_complete:true})};
const run=(path,opt)=>w.fetch(new Request(env.ISSUER+path,opt),env,{waitUntil(){}});
const post=body=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const reg=await run('/register',post({client_name:'Test',redirect_uris:[env.CALLBACK],token_endpoint_auth_method:'none'}));
assert.equal(reg.status,201);
const {client_id}=await reg.json();
const verifier='v'.repeat(64);
const query='?'+new URLSearchParams({client_id,redirect_uri:env.CALLBACK,state:'state',response_type:'code',resource:env.ISSUER+'/mcp',scope:'training.read',code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url')});
assert.equal((await run('/authorize'+query)).status,302);
globalThis.fetch=async()=>Response.json({user:{id:'fake'}});
env.DB={prepare:()=>({bind:()=>({run:async()=>{},first:async()=>({})})})};
const ok=await run('/approve',{...post({query}),headers:{Origin:env.APP,Authorization:'Bearer test','Content-Type':'application/json'}});
assert.equal(ok.status,200);
const code=new URL((await ok.json()).url).searchParams.get('code');
const token=await run('/token',{method:'POST',body:new URLSearchParams({client_id,code,code_verifier:verifier,grant_type:'authorization_code',redirect_uri:env.CALLBACK,resource:env.ISSUER+'/mcp'})});
assert.equal(token.status,200);
const t=await token.json();
const tools=await run('/mcp',{...post({id:1,jsonrpc:'2.0',method:'tools/list'}),headers:{Authorization:'Bearer '+t.access_token,'Content-Type':'application/json'}});
const descriptors=(await tools.json()).result.tools;
assert.deepEqual(descriptors.map(x=>x.name),['training_summary','analysis_options']);
assert(!descriptors.some(x=>['build_workout','save_draft','nutrition_summary'].includes(x.name)));
const menu=await run('/mcp',{...post({id:2,jsonrpc:'2.0',method:'tools/call',params:{name:'analysis_options',arguments:{}}}),headers:{Authorization:'Bearer '+t.access_token,'Content-Type':'application/json'}});
assert.equal((await menu.json()).result.structuredContent.prompts.length,3);
console.log('read-only grant passed')

