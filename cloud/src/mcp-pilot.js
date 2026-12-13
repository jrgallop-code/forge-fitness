// Synthetic data only. No production database or account access.
const tools = [{name:"sample_training_summary",description:"Return fictional training data for testing Level Up integration. Never represents a real user.",inputSchema:{type:"object",properties:{},additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true}}];
export default {async fetch(request) {
 const url=new URL(request.url);
 if(url.pathname!=="/mcp") return new Response("Level Up synthetic MCP pilot",{status:200});
 if(request.method==="GET") return new Response(null,{status:405});
 if(request.method!=="POST") return new Response(null,{status:405});
 let body; try {body=await request.json();} catch {return Response.json({jsonrpc:"2.0",id:null,error:{code:-32700,message:"Parse error"}},{status:400});}
 if(!body || body.jsonrpc!=="2.0" || typeof body.method!=="string") return Response.json({jsonrpc:"2.0",id:null,error:{code:-32600,message:"Invalid request"}},{status:400});
 if(body.id===undefined) return new Response(null,{status:202});
 const reply=result=>Response.json({jsonrpc:"2.0",id:body.id,result});
 const fail=(code,message)=>Response.json({jsonrpc:"2.0",id:body.id,error:{code,message}});
 switch(body.method){
 case "initialize":return reply({protocolVersion:["2025-03-26","2025-06-18","2025-11-25"].includes(body.params?.protocolVersion)?body.params.protocolVersion:"2025-11-25",capabilities:{tools:{}},serverInfo:{name:"level-up-synthetic-pilot",version:"0.1.0"}});
 case "ping":return reply({});
 case "tools/list":return reply({tools});
 case "tools/call":if(body.params?.name!=="sample_training_summary")return fail(-32602,"Unknown tool");return reply({content:[{type:"text",text:JSON.stringify({synthetic:true,periodDays:28,workouts:12,weeklySets:{chest:10,back:12,quads:8},benchPressKg:[60,62.5,65,65]})}]});
 default:return fail(-32601,"Method not found");
 }
}};