// Only isolated staging resources; never copy or bind production data.
import {writeFileSync} from 'node:fs';
const {CLOUDFLARE_API_TOKEN:token,CLOUDFLARE_ACCOUNT_ID:account}=process.env;
if(!token||!account)throw Error('Cloudflare deployment credentials are unavailable');
async function cf(path,body){
 const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(account)+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 const j=await r.json();if(!r.ok||!j.success)throw Error('Cloudflare '+path+' failed: '+JSON.stringify(j.errors||[]));return j;
}
async function find(path,field,name){
 for(let page=1;page<=100;page++){
  const j=await cf(path+'?page='+page+'&per_page=100');
  const items=j.result||[];const match=items.find(x=>x[field]===name);if(match)return match;
  if(!items.length||page>=(j.result_info?.total_pages??1))return null;
 }throw Error('Could not safely enumerate staging resources');
}
const kvName='level-up-connect-staging-oauth',dbName='level-up-connect-staging-empty';
const kv=await find('/storage/kv/namespaces','title',kvName)||(await cf('/storage/kv/namespaces',{title:kvName})).result;
const db=await find('/d1/database','name',dbName)||(await cf('/d1/database',{name:dbName})).result;
if(!kv.id||!db.uuid||db.name!==dbName)throw Error('Unexpected staging bindings');
const config={name:'level-up-connect-staging',main:'worker.js',compatibility_date:'2026-08-01',workers_dev:false,preview_urls:false,vars:{ISSUER:'https://connect.leveluphypertrophy.com',APP:'https://app.leveluphypertrophy.com'},kv_namespaces:[{binding:'OAUTH_KV',id:kv.id}],d1_databases:[{binding:'DB',database_name:dbName,database_id:db.uuid}]};
// No routes, no pilot identity, no OAuth callback, no production database.
writeFileSync('wrangler.staging.json',JSON.stringify(config,null,2));
console.log('Isolated staging bindings ready; external access disabled.');
