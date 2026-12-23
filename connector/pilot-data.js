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
export async function getSummary(token,env,uid,scope,args={},verified=null){
 const u=verified||await verifiedUser(token,env);if(!u||u.id!==uid)throw Error('Account unavailable');
 const r=await apiFetch(env,'/v1/backup',{headers:{Authorization:'Bearer '+token,'X-Level-Up-Caller':'ai-coach'},redirect:'error'});
 if(!r.ok)throw Error('Backup unavailable');const x=await r.json();
 const row={payload:JSON.stringify(x.backup),updated_at:x.updatedAt};
 if(scope==='analysis_snapshot')return publishedMetricResponse(row,scope);
 return scope==='training_summary'?history(row,Date.now(),args.days):nutritionHistory(row,Date.now(),args.days);
}

