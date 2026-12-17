import {loginPage} from './pilot-page.js';
import {verifiedUser,getSummary} from './pilot-data.js';
import {oauthStorage} from "./oauth-storage.js";
import OAuthProvider from '@cloudflare/workers-oauth-provider';
import {check,definitions,scopes,call} from './core.js';
const deny=()=>new Response('Access denied',{status:403});
const web={async fetch(req,env){
 const url=new URL(req.url),p=url.pathname;
 if(p==='/authorize'&&req.method==='GET'){
  const a=await env.OAUTH_PROVIDER.parseAuthRequest(req);check(a,env);
  if(env.LIVE_ACCOUNT==='1')return Response.redirect('https://leveluphypertrophy.com/level-up-connect.html#'+encodeURIComponent(url.search),302);
  if(env.PILOT_EMAIL)return loginPage(url.search,a.scope);
  return Response.redirect(env.APP+'/connect.html#'+encodeURIComponent(url.search),302)
 }
 const browserOrigin=env.LIVE_ACCOUNT==='1'?'https://leveluphypertrophy.com':env.APP;
 if(req.headers.get('Origin')!==browserOrigin)return deny();
 if(p==='/pilot-login'&&env.PILOT_EMAIL&&req.method==='POST'){
  if(Number(req.headers.get('Content-Length')||0)>16384)return deny();
  const raw=await req.text();if(raw.length>16384)return deny();const {email,password}=JSON.parse(raw);
  if(typeof email!=='string'||typeof password!=='string'||email.trim().toLowerCase()!==env.PILOT_EMAIL.toLowerCase()||password.length>1024)return deny();
  const r=await fetch('https://api.leveluphypertrophy.com/v1/session/email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password}),redirect:'error'});
  if(!r.ok)return deny();const {token}=await r.json();if(!await verifiedUser(token,env))return deny();return Response.json({token},{headers:{'Cache-Control':'no-store'}});
 }
 const headers={'Access-Control-Allow-Origin':browserOrigin,'Access-Control-Allow-Headers':'authorization, content-type','Access-Control-Allow-Methods':'POST','Cache-Control':'no-store'};
 if(req.method==='OPTIONS')return new Response(null,{headers});
 if(req.method!=='POST'||!req.headers.get('Authorization')?.startsWith('Bearer '))return deny();
 const me=await fetch('https://api.leveluphypertrophy.com/v1/me',{headers:{Authorization:req.headers.get('Authorization')},redirect:'error'});
 if(!me.ok)return deny();
 const user=(await me.json()).user;const uid=user.id;
 if(!uid||(env.LIVE_ACCOUNT==='1'?(user.betaStatus!=='active'||uid!==env.PILOT_USER_ID):env.PILOT_EMAIL?(user.betaStatus!=='active'||String(user.email).toLowerCase()!==env.PILOT_EMAIL.toLowerCase()):uid!==env.PILOT_USER_ID))return deny();
 const json=x=>Response.json(x,{headers});
 if(p==='/verify')return json({verified:true});
 if(p==='/disconnect'){
  await env.DB.prepare('DELETE FROM ai_links WHERE user_id=?').bind(uid).run();
  return json({disconnected:true})
 }
 if(p==='/drafts')return json((await env.DB.prepare("SELECT body,created FROM ai_drafts WHERE user_id=? AND created>datetime('now','-7 days') ORDER BY created DESC LIMIT 10").bind(uid).all()).results);
 if(p!=='/approve')return deny();
 const {query}=await req.json();
 if(typeof query!=='string'||!query.startsWith('?'))return deny();
 const a=await env.OAUTH_PROVIDER.parseAuthRequest(new Request(env.ISSUER+'/authorize'+query));
 check(a,env);
 if(env.PILOT_EMAIL||env.LIVE_ACCOUNT==='1')await env.DB.prepare("INSERT OR IGNORE INTO users(id,beta_status) VALUES(?,'active')").bind(uid).run();
 const nonce=crypto.randomUUID();
 const grant=await env.OAUTH_PROVIDER.completeAuthorization({request:a,userId:uid,scope:a.scope,metadata:{client:'ChatGPT'},props:{uid,nonce,scopes:a.scope,...((env.PILOT_EMAIL||env.LIVE_ACCOUNT==='1')?{levelUpToken:req.headers.get('Authorization').slice(7)}:{})},revokeExistingGrants:true});
 await env.DB.prepare('INSERT OR REPLACE INTO ai_links(user_id,nonce) VALUES(?,?)').bind(uid,nonce).run();
 return json({url:grant.redirectTo})
}};
const api={async fetch(req,env,ctx){
 if(req.method!=='POST')return new Response(null,{status:405});
 const props=ctx.props;
 if((!env.PILOT_EMAIL&&props?.uid!==env.PILOT_USER_ID)||!props?.uid||!await env.DB.prepare("SELECT 1 FROM ai_links a JOIN users u ON u.id=a.user_id WHERE a.user_id=? AND a.nonce=? AND u.beta_status='active'").bind(props.uid,props.nonce).first())return deny();
 if(env.PILOT_EMAIL||env.LIVE_ACCOUNT==='1'){const u=await verifiedUser(props.levelUpToken,env);if(!u||u.id!==props.uid)return deny();}
 const raw=await req.text();
 if(raw.length>32000)return new Response(null,{status:413});
 const {method,id,params}=JSON.parse(raw);
 const reply=result=>Response.json({jsonrpc:'2.0',id,result},{headers:{'Cache-Control':'no-store'}});
 if(id===undefined)return new Response(null,{status:202});
 if(method==='initialize')return reply({protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'level-up',version:'0.3.0'}});
 if(method==='ping')return reply({});
 if(method==='tools/list')return reply({tools:definitions.filter(d=>props.scopes.includes(d[1])).map(([name,scope,description,properties])=>({name,description,inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false},annotations:{readOnlyHint:name!=='save_draft',destructiveHint:false,openWorldHint:false},_meta:{securitySchemes:[{type:'oauth2',scopes:[scope]}]}}))});
 if(method==='tools/call'){
  try{let result;if((env.PILOT_EMAIL||env.LIVE_ACCOUNT==='1')&&['training_summary','nutrition_summary'].includes(params.name)){const scope=params.name==='training_summary'?'training.read':'nutrition.read';if(!props.scopes.includes(scope)||Object.keys(params.arguments??{}).length)throw Error();result=await getSummary(props.levelUpToken,env,props.uid,params.name)}else result=await call(env.DB,props,params.name,params.arguments??{});return reply({content:[{type:'text',text:JSON.stringify(result)}]})}
  catch{return reply({isError:true,content:[{type:'text',text:'Check permissions, exercise data and cloud backup availability.'}]})}
 }
 return Response.json({jsonrpc:'2.0',id,error:{code:-32601,message:'Unknown method'}})
}};
const makeProvider=issuer=>new OAuthProvider({resourceMetadata:{resource:issuer+'/mcp'},apiRoute:'/mcp',apiHandler:api,defaultHandler:web,authorizeEndpoint:'/authorize',tokenEndpoint:'/token',clientRegistrationEndpoint:'/register',scopesSupported:scopes,accessTokenTTL:900,refreshTokenTTL:604800});
export default {async fetch(req,env,ctx){
 const url=new URL(req.url);
 if(url.origin!==env.ISSUER)return deny();
 // Public discovery is safe before pilot activation; all other paths remain closed.
 if((!env.PILOT_USER_ID&&!env.PILOT_EMAIL)||!env.CALLBACK){
  if(req.method==='GET'&&url.pathname==='/.well-known/oauth-protected-resource/mcp')
   return Response.json({resource:env.ISSUER+'/mcp',authorization_servers:[env.ISSUER],scopes_supported:scopes},{headers:{'Cache-Control':'no-store'}});
  if(req.method==='GET'&&url.pathname==='/.well-known/oauth-authorization-server')
   return Response.json({issuer:env.ISSUER,authorization_endpoint:env.ISSUER+'/authorize',token_endpoint:env.ISSUER+'/token',registration_endpoint:env.ISSUER+'/register',response_types_supported:['code'],grant_types_supported:['authorization_code','refresh_token'],token_endpoint_auth_methods_supported:['none'],code_challenge_methods_supported:['S256'],scopes_supported:scopes},{headers:{'Cache-Control':'no-store'}});
  // Bootstrap only client registration; authorization, tokens and MCP remain locked.
  if(req.method==='POST'&&url.pathname==='/register'){
   try{
    const raw=await req.text();if(raw.length>8192)return deny();
    const client=JSON.parse(raw);
    if(!Array.isArray(client.redirect_uris)||client.redirect_uris.length!==1)return deny();
    const redirect=client.redirect_uris[0];
    if(typeof redirect!=='string'||!/^https:\/\/chatgpt\.com\/(?:connector_platform_oauth_redirect|connector\/oauth\/[A-Za-z0-9_-]{1,200})$/.test(redirect))return deny();
    if(env.CALLBACK&&redirect!==env.CALLBACK)return deny();
    return await makeProvider(env.ISSUER).fetch(new Request(req.url,{method:'POST',headers:req.headers,body:raw}),{...env,OAUTH_KV:env.OAUTH_KV||oauthStorage(env.DB)},ctx);
   }catch{return deny()}
  }
  return deny();
 }
 // Exact-origin CORS for consent endpoints only; never bypass account verification.
 const browserOrigin=env.LIVE_ACCOUNT==='1'?'https://leveluphypertrophy.com':env.APP;
 const browserRoute=['/verify','/approve','/drafts','/disconnect','/pilot-login'].includes(url.pathname)&&req.headers.get('Origin')===browserOrigin;
 const cors={'Access-Control-Allow-Origin':browserOrigin,'Access-Control-Allow-Headers':'authorization, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
 if(browserRoute&&req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 let response;
 try{response=await makeProvider(env.ISSUER).fetch(req,{...env,OAUTH_KV:env.OAUTH_KV||oauthStorage(env.DB)},ctx)}catch{response=deny()}
 if(!browserRoute)return response;
 const h=new Headers(response.headers);for(const [k,v] of Object.entries(cors))h.set(k,v);
 return new Response(response.body,{status:response.status,headers:h});
},async scheduled(_,env){await env.DB.prepare("DELETE FROM ai_drafts WHERE created<=datetime('now','-7 days')").run()}};
