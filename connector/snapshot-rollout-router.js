// Add metadata only after the live OAuth server has authorized tools/list.
export function makeSnapshotRolloutWorker(active){
 return {...active,async fetch(request,env,ctx){
  if(request.method!=='POST'||new URL(request.url).pathname!=='/mcp')return active.fetch(request,env,ctx);
  let call;try{call=await request.clone().json()}catch{return active.fetch(request,env,ctx)}
  const response=await active.fetch(request,env,ctx);
  if(call?.method!=='tools/list'||!response.ok)return response;
  let document;try{document=await response.clone().json()}catch{return response}
  const tools=document?.result?.tools;if(!Array.isArray(tools))return response;
  for(const t of tools){
   if(t.name!=='training_summary'&&t.name!=='nutrition_summary')continue;
   t.description=(t.name==='training_summary'?'Retrieve exact latest seven-day app-published training metrics.':'Retrieve exact latest seven-day app-published nutrition and weight metrics.')+' Use the returned dates and units verbatim. For a combined report, call analysis_snapshot once if available. Never infer missing metrics.';
   if(t.inputSchema?.properties?.days)t.inputSchema.properties.days.default=7;
  }
  if(env.PILOT_USER_ID&&tools.some(t=>t.name==='training_summary')&&tools.some(t=>t.name==='nutrition_summary')&&!tools.some(t=>t.name==='analysis_snapshot')){
   tools.push({name:'analysis_snapshot',description:'Fetch training, nutrition and weight in a single latest app-published seven-day snapshot. Use once for combined analyses and reuse returned data for follow-up; do not recompute missing values.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},_meta:{securitySchemes:[{type:'oauth2',scopes:['training.read','nutrition.read']}]}});
  }
  const headers=new Headers(response.headers);headers.delete('content-length');headers.delete('content-encoding');headers.set('Cache-Control','no-store');
  return Response.json(document,{status:response.status,headers});
 }};
}
