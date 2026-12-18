const summaryNames=new Set(['training_summary','nutrition_summary']);
export function makePublishedMetricWorker(active) {
 return {...active,async fetch(req,env,ctx){
  if(req.method!=='POST'||new URL(req.url).pathname!=='/mcp')return active.fetch(req,env,ctx);
  let m;try{m=await req.clone().json()}catch{return active.fetch(req,env,ctx)}
  const list=m?.method==='tools/list',summary=m?.method==='tools/call'&&summaryNames.has(m?.params?.name);
  if(!list&&!summary)return active.fetch(req,env,ctx);
  const r=await active.fetch(req,env,ctx);if(!r.ok)return r;
  try{
   const x=await r.clone().json();if(!x?.result||x.result.isError)return r;
   if(list&&Array.isArray(x.result.tools)){
    for(const t of x.result.tools)if(summaryNames.has(t.name))t.description=(t.name==='training_summary'?'Retrieve the exact app-published Sets by Muscle metrics.':'Retrieve exact app-published weight and nutrition metrics.')+' Display the returned values verbatim in order, including range, dates and units; never recalculate from raw data. If no snapshot or field is available, report it as unavailable. Do not substitute estimates.';
   }else if(summary){
    // Fail closed even if a future legacy response accidentally returns a derived result.
    const entry=x.result.content?.find(c=>c.type==='text');
    const data=entry&&JSON.parse(entry.text);
    if(!data||data.source!=='Level Up app'||!['not_published','app_published'].includes(data.status)){
      x.result={content:[{type:'text',text:JSON.stringify({source:'Level Up app',status:'not_published',message:'No verified app-published metrics available. Do not use reconstructed results.'})}]};
    }
   }else return r;
   const headers=new Headers(r.headers);headers.delete('content-length');headers.delete('content-encoding');headers.set('Cache-Control','no-store');
   return Response.json(x,{status:r.status,headers});
  }catch{
   if(summary)return Response.json({jsonrpc:'2.0',id:m.id,result:{content:[{type:'text',text:JSON.stringify({source:'Level Up app',status:'not_published',message:'No verified app-published metrics available.'})}]}},{headers:{'Cache-Control':'no-store'}});
   return r;
  }
 }};
}
