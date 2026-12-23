import {definitions,searchExercises,previewPlan,analysisPrompts} from './core.js';
import {UI_URI,UI_HTML} from './preview-ui.js';
import {PROMPTS_URI,PROMPTS_HTML} from './prompts-ui.js';
const buildNames=['search_exercises','build_workout','preview_plan'];
const description='Open the Level Up prompt menu and workout builder.';
const newTools=definitions.filter(d=>buildNames.includes(d[0])).map(([name,scope,description,properties])=>({name,description,inputSchema:{type:'object',properties,required:name==='search_exercises'?[]:Object.keys(properties),additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},_meta:{securitySchemes:[{type:'oauth2',scopes:[scope]}],...(name==='search_exercises'?{}:{ui:{resourceUri:UI_URI},'openai/outputTemplate':UI_URI})}}));
const menuTool={name:'analysis_options',description,inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},_meta:{ui:{resourceUri:PROMPTS_URI},'openai/outputTemplate':PROMPTS_URI}};
const json=(id,result)=>Response.json({jsonrpc:'2.0',id,result},{headers:{'Cache-Control':'no-store'}});
const error=(id,msg)=>json(id,{isError:true,content:[{type:'text',text:msg}]});
const toolResult=(id,result)=>json(id,{content:[{type:'text',text:JSON.stringify(result)}],structuredContent:result});
const parse=async r=>{try{return await r.clone().json()}catch{return null}};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const NATIVE_ORIGIN='capacitor://localhost';
const nativeCors={'Access-Control-Allow-Origin':NATIVE_ORIGIN,'Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'authorization','Cache-Control':'no-store','Vary':'Origin'};
async function readNativeDrafts(legacy,req,env,ctx){
 if(req.headers.get('Origin')!==NATIVE_ORIGIN)return new Response('Access denied',{status:403});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:nativeCors});
 const auth=req.headers.get('Authorization');
 if(req.method!=='GET'||!auth?.startsWith('Bearer '))return new Response('Access denied',{status:403,headers:nativeCors});
 // Forward to the existing, account-verified, read-only draft route. No user ID is accepted.
 const url=new URL(req.url);url.pathname='/drafts';url.search='';
 const result=await legacy.fetch(new Request(url,{method:'POST',headers:{Origin:'https://leveluphypertrophy.com',Authorization:auth}}),env,ctx);
 const headers=new Headers(nativeCors);headers.set('Content-Type','application/json');
 if(!result.ok)return Response.json({error:'Drafts unavailable. Check your Level Up account.'},{status:result.status,headers});
 let rows;try{rows=await result.json()}catch{return Response.json({error:'Invalid draft response'},{status:502,headers})}
 if(!Array.isArray(rows))return Response.json({error:'Invalid draft response'},{status:502,headers});
 return Response.json({drafts:rows.slice(0,10).filter(x=>typeof x?.body==='string'&&x.body.length<=32000).map(x=>({body:x.body,created:typeof x.created==='string'?x.created:null,...(typeof x.title==='string'?{title:x.title}:{}),...(typeof x.description==='string'?{description:x.description}:{})}))},{headers});
}
export function makeCompatibilityWorker(legacy){
 return {...legacy,async fetch(req,env,ctx){
  if(new URL(req.url).pathname==='/ios-drafts')return readNativeDrafts(legacy,req,env,ctx);
  if(req.method!=='POST'||new URL(req.url).pathname!=='/mcp')return legacy.fetch(req,env,ctx);
  let m;try{const raw=await req.clone().text();if(raw.length>32000)return legacy.fetch(req,env,ctx);m=JSON.parse(raw)}catch{return legacy.fetch(req,env,ctx)}
  if(!m||typeof m!=='object'||m.id===undefined)return legacy.fetch(req,env,ctx);
  const invoke=(method,params)=>{const h=new Headers(req.headers);h.delete('content-length');return legacy.fetch(new Request(req.url,{method:'POST',headers:h,body:JSON.stringify({jsonrpc:'2.0',id:m.id,method,params})}),env,ctx)};
  if(m.method==='initialize'){const r=await legacy.fetch(req,env,ctx),x=await parse(r);if(!r.ok||!x?.result)return r;x.result.capabilities={...x.result.capabilities,resources:{},prompts:{}};return json(m.id,x.result)}
  if(m.method==='tools/list'){const r=await legacy.fetch(req,env,ctx),x=await parse(r);if(!r.ok||!Array.isArray(x?.result?.tools))return r;const existing=x.result.tools;const draft=existing.some(t=>t.name==='exercise_catalog')&&existing.some(t=>t.name==='save_draft');return json(m.id,{...x.result,tools:[...existing,...(draft?newTools:[]),menuTool]})}
  const resource=['resources/list','resources/read','prompts/list','prompts/get'].includes(m.method);
  const name=m.params?.name;
  const newCall=m.method==='tools/call'&&(buildNames.includes(name)||name==='analysis_options');
  if(!resource&&!newCall)return legacy.fetch(req,env,ctx);
  // The original live server validates the exact bearer token and account for every new call.
  // No tool is exposed or executed unless the original server returns the relevant permission.
  const auth=await invoke('tools/list',{}),allowed=await parse(auth);
  if(!auth.ok||!Array.isArray(allowed?.result?.tools))return auth;
  const names=new Set(allowed.result.tools.map(t=>t.name));
  const draft=names.has('exercise_catalog')&&names.has('save_draft');
  const suggestions=analysisPrompts.filter((_,i)=>i===3?names.has('nutrition_summary'):i===4?draft:names.has('training_summary')).map((p,i)=>i===0?p:p);
  if(m.method==='resources/list')return json(m.id,{resources:[{uri:PROMPTS_URI,name:'Level Up AI Coach',mimeType:'text/html;profile=mcp-app'},...(draft?[{uri:UI_URI,name:'Level Up workout preview',mimeType:'text/html;profile=mcp-app'}]:[])]});
  if(m.method==='resources/read'){
   const uri=m.params?.uri;if(uri!==PROMPTS_URI&&!(draft&&uri===UI_URI))return Response.json({jsonrpc:'2.0',id:m.id,error:{code:-32602,message:'Unknown resource'}});
   return json(m.id,{contents:[{uri,mimeType:'text/html;profile=mcp-app',text:uri===PROMPTS_URI?PROMPTS_HTML:UI_HTML,_meta:{ui:{prefersBorder:true,csp:{resourceDomains:['https://app.leveluphypertrophy.com']}}}}]});
  }
  if(m.method==='prompts/list')return json(m.id,{prompts:suggestions.map(p=>({name:p.label.toLowerCase().replaceAll(' ','_'),description:p.prompt}))});
  if(m.method==='prompts/get'){const p=suggestions.find(p=>p.label.toLowerCase().replaceAll(' ','_')===name);return p?json(m.id,{messages:[{role:'user',content:{type:'text',text:p.prompt}}]}):Response.json({jsonrpc:'2.0',id:m.id,error:{code:-32602,message:'Unknown prompt'}})}
  if(name==='analysis_options')return toolResult(m.id,{prompts:suggestions});
  if(!draft)return error(m.id,'Workout draft permission required.');
  const catResponse=await invoke('tools/call',{name:'exercise_catalog',arguments:{}}),catData=await parse(catResponse);
  if(!catResponse.ok||catData?.result?.isError)return catResponse;
  let catalog;try{catalog=JSON.parse(catData.result.content.find(c=>c.type==='text').text)}catch{return error(m.id,'Exercise catalogue unavailable.')}
  const args=m.params?.arguments||{};
  try{
   if(name==='search_exercises'){
    const all=searchExercises({...args,limit:100}); // filter against the actual save-capable live catalogue
    const exercises=all.exercises.filter(e=>own(catalog,e.id));return toolResult(m.id,{...all,total:exercises.length,exercises:exercises.slice(0,args.limit||30),coverage:'Supported built-in Level Up exercises available to save.'});
   }
   if(typeof args.title!=='string'||args.title.length>120||!Array.isArray(args.days)||args.days.some(d=>!Array.isArray(d)||d.some(e=>!e||!own(catalog,e.id))))throw Error();
   return toolResult(m.id,previewPlan(args));
  }catch{return error(m.id,'Choose exact built-in exercise IDs from the live Level Up catalogue, with valid set and rep ranges.')}
 }};
}
