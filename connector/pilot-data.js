import {publishedMetricResponse} from './published-metric-response.js';
import {history,nutritionHistory} from './core.js';
const origin='https://api.leveluphypertrophy.com';
// Preserve the existing authenticated production API service binding when configured.
export function apiFetch(env,path,options={}){const url=origin+path;return env.LEVEL_UP_API?.fetch?env.LEVEL_UP_API.fetch(new Request(url,options)):fetch(url,options);}
export async function verifiedUser(token,env){
 if(!token||(!env.PILOT_USER_ID&&!env.PILOT_EMAIL))return null;
 const r=await apiFetch(env,'/v1/me',{headers:{Authorization:'Bearer '+token,'X-Level-Up-Caller':'ai-coach'},redirect:'error'});
 if(!r.ok)return null;const u=(await r.json()).user;
 return u?.id&&u.betaStatus==='active'&&(env.PILOT_USER_ID?u.id===env.PILOT_USER_ID:String(u.email).toLowerCase()===env.PILOT_EMAIL.toLowerCase())?u:null;
}
export function isPublishedSummary(name,args={}){
 return name==='analysis_snapshot'||(name==='training_summary'||name==='nutrition_summary')&&(args.days===undefined||args.days===7);
}
export async function getSummary(token,env,uid,scope,args={},verified=null){
 if(isPublishedSummary(scope,args)&&env.PILOT_USER_ID){
  if(!token||uid!==env.PILOT_USER_ID)throw Error('Account unavailable');
  const view=scope==='analysis_snapshot'?'combined':scope==='training_summary'?'training':'nutrition';
  const r=await apiFetch(env,'/v1/ai-coach/snapshot?scope='+view,{headers:{Authorization:'Bearer '+token,'X-Level-Up-Caller':'ai-coach'},redirect:'error'});
  if(!r.ok)throw Error('Snapshot unavailable');
  const {userId,...result}=await r.json();
  if(userId!==uid||result.source!=='Level Up app'||!['app_published','not_published'].includes(result.status))throw Error('Account unavailable');
  return result;
 }
 const u=verified||await verifiedUser(token,env);if(!u||u.id!==uid)throw Error('Account unavailable');
 const r=await apiFetch(env,'/v1/backup',{headers:{Authorization:'Bearer '+token,'X-Level-Up-Caller':'ai-coach'},redirect:'error'});
 if(!r.ok)throw Error('Backup unavailable');const x=await r.json();
 const row={payload:JSON.stringify(x.backup),updated_at:x.updatedAt};
 if(isPublishedSummary(scope,args))return publishedMetricResponse(row,scope);
 return scope==='training_summary'?history(row,Date.now(),args.days):nutritionHistory(row,Date.now(),args.days);
}

