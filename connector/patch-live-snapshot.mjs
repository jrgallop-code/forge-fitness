import fs from 'node:fs';import assert from 'node:assert/strict';
export function patchActive(src){
 // Fail closed if active code differs from the audited structure.
 const signatures=[...src.matchAll(/async function getSummary\(([^)]*)\)\s*\{/g)];
 assert.equal(signatures.length,1,'Expected exactly one getSummary function');
 const sig=signatures[0];const params=sig[1].split(',').map(p=>p.trim().split('=')[0].trim());
 assert(['token,env,uid,scope','token,env,uid,scope,args,verified'].includes(params.join(',')),'Unexpected summary signature');
 const withArgs=params.length===6;
 const section=src.slice(sig.index,sig.index+1900);
 assert(section.includes('verifiedUser')&&section.includes('/v1/backup')&&section.includes('publishedMetricResponse'),'Unexpected summary flow');
 assert(!src.includes('/v1/ai-coach/snapshot'),'Already patched');
 const insert=`
 if ((scope === "analysis_snapshot" || (["training_summary","nutrition_summary"].includes(scope) && (${withArgs?'(args?.days === undefined || args.days === 7)':'true'}))) && env.PILOT_USER_ID) {
   // The snapshot API checks the existing session and active beta status in one indexed query; match the exact pilot identity before returning anything.
   if (!token || uid !== env.PILOT_USER_ID) throw Error("Account unavailable");
   const view = scope === "analysis_snapshot" ? "combined" : scope === "training_summary" ? "training" : "nutrition";
   const response = await apiFetch(env, "/v1/ai-coach/snapshot?scope=" + view, {headers:{Authorization:"Bearer "+token,"X-Level-Up-Caller":"ai-coach"},redirect:"error"});
   if (!response.ok) throw Error("Snapshot unavailable");
   const {userId,...snapshot} = await response.json();
   if (userId !== uid || snapshot.source !== "Level Up app" || !["app_published","not_published"].includes(snapshot.status)) throw Error("Account unavailable");
   return snapshot;
 }
 `;
 src=src.slice(0,sig.index+sig[0].length)+insert+src.slice(sig.index+sig[0].length);
 const dispatch=[...src.matchAll(/if\s*\(method\s*===\s*["']tools\/call["']\)\s*\{/g)].filter(m=>{
  const prior=src.slice(Math.max(0,m.index-6000),m.index),after=src.slice(m.index,m.index+4500);
  return prior.includes('props.uid')&&prior.includes('reply')&&after.includes('props.scopes')&&after.includes('getSummary(props.levelUpToken');
 });
 assert.equal(dispatch.length,1,'Expected one verified MCP dispatch branch');
 const point=dispatch[0].index;
 // Keep live OAuth and per-request verified account checks. Both scopes are mandatory.
 const combined=`
 if (method === "tools/call" && params?.name === "analysis_snapshot") {
   try {
     if (!env.PILOT_USER_ID || !props?.uid || props.uid !== env.PILOT_USER_ID || !props.scopes.includes("training.read") || !props.scopes.includes("nutrition.read") || Object.keys(params.arguments ?? {}).length) throw Error("Both read permissions required");
     const snapshot = await getSummary(props.levelUpToken, env, props.uid, "analysis_snapshot", {});
     return reply({content:[{type:"text",text:JSON.stringify(snapshot)}]});
   } catch {return reply({isError:true,content:[{type:"text",text:"Check permissions or refresh your Level Up connection."}]});}
 }
 `;
 src=src.slice(0,point)+combined+src.slice(point);
 return src;
}
if(process.argv[2]){
 const file=process.argv[2];let src=fs.readFileSync(file,'utf8');src=patchActive(src);
 fs.writeFileSync(file,src,{mode:0o600});console.log('Patched exact live verified summary and scoped dispatch; all original auth remains.');
}
