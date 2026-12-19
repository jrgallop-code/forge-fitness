// Restore exact bindings from the active private connector, not the last upload.
// Never print values, credentials, or raw Cloudflare API responses.
import fs from 'node:fs';
const account=process.env.CLOUDFLARE_ACCOUNT_ID,token=process.env.CLOUDFLARE_API_TOKEN;
const worker='level-up-connect-staging';
const root='https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(account)+'/workers/scripts/'+worker;
if(!account||!token)throw Error('Deployment credentials missing');
const request=async path=>{const r=await fetch(root+path,{headers:{Authorization:'Bearer '+token}});if(!r.ok)throw Error('Cloudflare metadata lookup failed: '+r.status);const x=await r.json();if(!x.success)throw Error('Cloudflare metadata lookup unsuccessful');return x.result};
const validId=x=>typeof x==='string'&&/^[0-9a-f-]{36}$/.test(x);
const sorted=bindings=>bindings.map(b=>{
 if(b.type==='plain_text')return {name:b.name,type:b.type,text:b.text};
 if(b.type==='d1')return {name:b.name,type:b.type,id:b.database_id||b.id};
 if(b.type==='service')return {name:b.name,type:b.type,service:b.service,environment:b.environment||'production',entrypoint:b.entrypoint||null};
 throw Error('Unrecognized binding type; refusing to deploy');
}).sort((a,b)=>a.name.localeCompare(b.name));
const state='/tmp/level-up-active-version.json';
const mode=process.argv[2];
if(mode==='prepare'){
 const curr=(await request('/deployments')).deployments[0].versions;
 if(curr.length!==1||curr[0].percentage!==100||!validId(curr[0].version_id))throw Error('Expected one active connector version');
 const previous=curr[0].version_id;
 const active=await request('/versions/'+previous);
 const bindings=sorted(active.resources.bindings);
 const config={name:worker,main:'worker.js',compatibility_date:active.resources.script_runtime.compatibility_date||'2026-08-01',workers_dev:true,preview_urls:false,vars:{},d1_databases:[],services:[]};
 const flags=active.resources.script_runtime.compatibility_flags;if(Array.isArray(flags)&&flags.length)config.compatibility_flags=flags;
 for(const b of bindings){
  if(b.type==='plain_text'){if(typeof b.text!=='string')throw Error('A plain-text binding could not be preserved');config.vars[b.name]=b.text}
  else if(b.type==='d1'){if(b.name!=='DB'||b.id!=='6ac9a65f-7178-45a0-986f-cb9e6bc5f6ea')throw Error('Unexpected D1 database; no deployment');config.d1_databases.push({binding:b.name,database_id:b.id,database_name:'level-up-connect-staging-empty'})}
  else if(b.type==='service'){if(b.name!=='LEVEL_UP_API'||!b.service)throw Error('Unexpected service binding');config.services.push({binding:b.name,service:b.service,...(b.environment?{environment:b.environment}:{}),...(b.entrypoint?{entrypoint:b.entrypoint}:{})})}
 }
 for(const n of ['APP','CALLBACK','ISSUER','LIVE_ACCOUNT','PILOT_USER_ID'])if(!config.vars[n])throw Error('Required private connector setting missing: '+n);
 if(config.vars.ISSUER!=='https://level-up-connect-staging.jrgallop.workers.dev'||config.d1_databases.length!==1||config.services.length!==1)throw Error('Unexpected active configuration');
 fs.writeFileSync('wrangler.staging.json',JSON.stringify(config),{mode:0o600});
 fs.writeFileSync(state,JSON.stringify({previous,bindings}),{mode:0o600});
 fs.appendFileSync(process.env.GITHUB_OUTPUT,'version='+previous+'\n');
 console.log('Previous active version: '+previous+'; preserved '+bindings.length+' binding names and types.');
}else if(mode==='verify'){
 const {previous,bindings}=JSON.parse(fs.readFileSync(state,'utf8'));const next=process.env.NEXT_VERSION;
 if(!validId(next)||next===previous)throw Error('Invalid new version');
 const candidate=sorted((await request('/versions/'+next)).resources.bindings);
 if(JSON.stringify(candidate)!==JSON.stringify(bindings))throw Error('Uploaded binding values or names differ; refusing activation.');
 const current=(await request('/deployments')).deployments[0].versions;
 if(current.length!==1||current[0].version_id!==previous||current[0].percentage!==100)throw Error('Active version changed during upload');
 console.log('Candidate has exactly the same bindings as the active version; ready for activation.');
}else throw Error('Expected prepare or verify');
