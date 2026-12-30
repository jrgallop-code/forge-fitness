import {verifier} from "./apple-memberships.js";
import {recordTrialRenewal,recordTrialRenewalSnapshot} from "./subscription-report.js";
import {Buffer} from "node:buffer";
import {CAMPAIGN_START,recordCampaignNotification} from "./apple-offer-campaign.js";

const day=86400000;
const BUNDLE="com.leveluphypertrophy.app";
const products=new Set(["levelup.pro.monthly","levelup.pro.annual"]);
const maxCurrent=10;
const clean=v=>typeof v==="string"?v.trim():"";
export function appleSyncConfigured(env){
 return !!(clean(env.APP_STORE_SERVER_ISSUER_ID)&&clean(env.APP_STORE_SERVER_KEY_ID)&&clean(env.APP_STORE_SERVER_PRIVATE_KEY));
}
async function makeTokenFactory(env){
 const issuer=clean(env.APP_STORE_SERVER_ISSUER_ID),kid=clean(env.APP_STORE_SERVER_KEY_ID);
 const pem=clean(env.APP_STORE_SERVER_PRIVATE_KEY).replace(/\\n/g,"\n");
 const key=await crypto.subtle.importKey("pkcs8",Buffer.from(pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,""),"base64"),{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
 return async()=>{
  const iat=Math.floor(Date.now()/1000);
  const encode=obj=>Buffer.from(JSON.stringify(obj)).toString("base64url");
  const data=encode({alg:"ES256",kid,typ:"JWT"})+"."+encode({iss:issuer,iat,exp:iat+300,aud:"appstoreconnect-v1",bid:BUNDLE});
  const sig=await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,new TextEncoder().encode(data));
  return data+"."+Buffer.from(sig).toString("base64url");
 };
}
function safeRequestError(status){
 if(status===401||status===403)return "Apple rejected the App Store Server API credentials. Check the issuer, key ID and In-App Purchase private key.";
 if(status===429)return "Apple rate-limited the sync. Please try again later.";
 return "Apple subscription sync could not complete. Please try again later.";
}
async function appleRequest(makeToken,sandbox,path,data){
 const base=sandbox?"https://api.storekit-sandbox.apple.com":"https://api.storekit.apple.com";
 const response=await fetch(base+path,{method:data?"POST":"GET",headers:{Authorization:"Bearer "+await makeToken(),"Content-Type":"application/json"},body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Object.assign(new Error(safeRequestError(response.status)),{appleStatus:response.status});
 return response.json();
}
function relevant(t,env){
 return t?.bundleId===BUNDLE&&t.environment===env&&products.has(t.productId)&&t.offerDiscountType==="FREE_TRIAL";
}
export async function syncTrialCurrent(db,request,verify,environment,after="",now=Date.now()){
 // Keyset pagination on existing membership primary key; no background polling.
 const {results:rows}=await db.prepare(`SELECT m.original_id,m.transaction_id,m.account_token
 FROM apple_memberships m JOIN subscription_sales s ON s.environment=m.environment AND s.transaction_id=m.transaction_id
 WHERE m.environment=? AND m.original_id>? AND m.revoked=0 AND m.expires_ms>? AND s.trial=1
 ORDER BY m.original_id LIMIT ?`).bind(environment,after,now,maxCurrent+1).all();
 const batch=rows.slice(0,maxCurrent);
 let checked=0,updated=0,unavailable=0;
 const errors=[];
 for(let i=0;i<batch.length;i+=3)await Promise.all(batch.slice(i,i+3).map(async row=>{
  try{
   const result=await request("/inApps/v1/subscriptions/"+encodeURIComponent(row.transaction_id));
   let matched=false;
   for(const group of result.data??[])for(const tx of group.lastTransactions??[]){
    if(tx.originalTransactionId!==row.original_id||!tx.signedTransactionInfo||!tx.signedRenewalInfo)continue;
    const t=await verify.verifyAndDecodeTransaction(tx.signedTransactionInfo);
    const renewal=await verify.verifyAndDecodeRenewalInfo(tx.signedRenewalInfo);
    if(!relevant(t,environment)||t.originalTransactionId!==row.original_id||t.transactionId!==row.transaction_id||t.appAccountToken?.toLowerCase()!==row.account_token)continue;
    if(await recordTrialRenewalSnapshot(db,t,renewal,now)){matched=true;updated++;}
   }
   checked++;
   if(!matched)unavailable++;
  }catch(error){unavailable++;if(error.appleStatus)errors.push(error.appleStatus);}
 }));
 return {checked,updated,unavailable,errors:[...new Set(errors)],nextAfter:rows.length>maxCurrent?batch.at(-1).original_id:null};
}
export async function syncTrialHistory(db,request,verify,environment,{startDate,endDate,paginationToken},now=Date.now()){
 const query={startDate,endDate,notificationType:"DID_CHANGE_RENEWAL_STATUS"};
 const result=await request("/inApps/v1/notifications/history"+(paginationToken?"?paginationToken="+encodeURIComponent(paginationToken):""),query);
 let checked=0,updated=0,unavailable=0;
 for(const item of result.notificationHistory??[]){
  try{
   const n=await verify.verifyAndDecodeNotification(item.signedPayload);
   if(n.notificationType!=="DID_CHANGE_RENEWAL_STATUS"||n.data?.environment!==environment)continue;
   const t=await verify.verifyAndDecodeTransaction(n.data.signedTransactionInfo);
   if(!relevant(t,environment))continue;
   const renewal=await verify.verifyAndDecodeRenewalInfo(n.data.signedRenewalInfo);
   checked++;
   if(await recordTrialRenewal(db,t,renewal,n,now))updated++;
   else unavailable++;
  }catch{unavailable++;}
 }
 return {checked,updated,unavailable,nextToken:result.hasMore&&typeof result.paginationToken==="string"?result.paginationToken:null,startDate,endDate};
}
// One bounded page per owner request; verified SUBSCRIBED events include first-time offer-code purchases.
export async function syncCampaignHistory(db,request,verify,environment,{startDate,endDate,paginationToken,campaignPhase="SUBSCRIBED"},now=Date.now()){
 const query={startDate,endDate,notificationType:campaignPhase};
 const result=await request("/inApps/v1/notifications/history"+(paginationToken?"?paginationToken="+encodeURIComponent(paginationToken):""),query);
 let checked=0,updated=0,unavailable=0;
 for(const item of result.notificationHistory??[]){
  try{
   const n=await verify.verifyAndDecodeNotification(item.signedPayload);
   if(n.notificationType!==campaignPhase||n.data?.environment!==environment||!n.data?.signedTransactionInfo)continue;
   const t=await verify.verifyAndDecodeTransaction(n.data.signedTransactionInfo);
   if(t.environment!==environment)continue;
   const renewal=campaignPhase==="OFFER_REDEEMED"&&n.data.signedRenewalInfo?await verify.verifyAndDecodeRenewalInfo(n.data.signedRenewalInfo):null;
   const match=await recordCampaignNotification(db,t,renewal,n,now);
   if(match.matched)checked++;
   if(match.added)updated++;
  }catch{unavailable++;}
 }
 const nextToken=result.hasMore&&typeof result.paginationToken==="string"?result.paginationToken:null;
 return {checked,updated,unavailable,nextToken,nextPhase:nextToken?campaignPhase:campaignPhase==="SUBSCRIBED"?"OFFER_REDEEMED":null,startDate,endDate};
}
export async function appleSubscriptionSync(env,body,now=Date.now()){
 if(!appleSyncConfigured(env))return {status:503,error:"App Store Server API credentials are not configured. Add APP_STORE_SERVER_ISSUER_ID, APP_STORE_SERVER_KEY_ID and APP_STORE_SERVER_PRIVATE_KEY as Cloudflare Worker secrets."};
 const sandbox=body?.sandbox===true,environment=sandbox?"Sandbox":"Production";
 const kind=body?.kind;
 if(!["current","history","campaign"].includes(kind))return {status:400,error:"Select current, history or campaign sync."};
 const after=body?.after??"";
 if(typeof after!=="string"||after.length>128||(/[^0-9]/.test(after)))return {status:400,error:"Invalid sync cursor."};
 const token=body?.paginationToken??"";
 if(typeof token!=="string"||token.length>2048)return {status:400,error:"Invalid history cursor."};
 const horizon=(sandbox?30:180)*day;
 // A fixed date range across pages; allow a one-hour pagination margin for clock differences.
 const startDate=body?.startDate??(kind==="campaign"?Math.max(CAMPAIGN_START,now-horizon+3600000):now-horizon+3600000);
 const endDate=body?.endDate??now;
 if(kind!=="current"&&(!Number.isSafeInteger(startDate)||!Number.isSafeInteger(endDate)||startDate<now-horizon||endDate>now+60000||startDate>=endDate))return {status:400,error:"History cursor expired. Start a fresh history sync."};
 let makeToken;
 try{makeToken=await makeTokenFactory(env);}catch{return {status:503,error:"App Store Server API private key is invalid. Check the Worker secret."};}
 try{
  const verify=await verifier(environment);
  const request=(path,data)=>appleRequest(makeToken,sandbox,path,data);
  const campaignPhase=body?.campaignPhase??"SUBSCRIBED";
  if(kind==="campaign"&&!["SUBSCRIBED","OFFER_REDEEMED"].includes(campaignPhase))return {status:400,error:"Invalid campaign phase."};
  const range={startDate,endDate,paginationToken:token,campaignPhase};
  const result=kind==="current"?await syncTrialCurrent(env.DB,request,verify,environment,after,now):kind==="campaign"?await syncCampaignHistory(env.DB,request,verify,environment,range,now):await syncTrialHistory(env.DB,request,verify,environment,range,now);
  if(result.errors?.some(status=>status===401||status===403))return {status:502,error:safeRequestError(401)};
  return {status:200,...result};
 }catch(error){return {status:502,error:safeRequestError(error.appleStatus)};}
}

