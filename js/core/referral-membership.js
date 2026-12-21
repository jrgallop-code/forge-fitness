const pendingKey="level_up_pending_referral";
const sessionToken=()=>{try{return JSON.parse(localStorage.getItem("level_up_cloud_session")||"null")?.token||null}catch{return null}};
let verified=null, inflight=null;
export const store=()=>globalThis.Capacitor?.Plugins?.LevelUpStoreKit;
export const productIds=["levelup.pro.annual","levelup.pro.monthly"];
let paid, refreshId=0, expiryTimer, lastMode="free", pendingAck=new Set();
const accountId=()=>{try{return JSON.parse(localStorage.getItem("level_up_cloud_account"))?.id}catch{return null}};
const cacheKey="level_up_verified_membership_v1";
function cachedMembership(token,owner){
 if(!token||!owner)return null;
 try{const row=JSON.parse(localStorage.getItem(cacheKey)||"null");return row?.token===token&&row?.owner===owner?row:null;}catch{return null;}
}
function rememberMembership(membership,token,owner){
 if(!token||!owner||token!==sessionToken()||owner!==accountId()||!membership||typeof membership!=="object")return;
 verified={...membership,token,owner};
 try{localStorage.setItem(cacheKey,JSON.stringify(verified));}catch{}
}
function currentVerified(){const token=sessionToken(),owner=accountId();return verified?.token===token&&verified?.owner===owner?verified:cachedMembership(token,owner);}
// Ignore grants only in this signed-in test session. No persisted flags or account edits.
let testingToken=null;
export function testingPurchases(){
 if(testingToken!==sessionToken())testingToken=null;
 return !!testingToken;
}
// Internal TestFlight builds can exercise the purchase flow without assigning
// owner privileges. This check never authorizes server or console actions.
const internalFounderTests = false;
function allowedTester(user,membership){
 return user?.isAdmin===true || (internalFounderTests && membership?.tier==="founder" && membership.permanentPro===true);
}
async function checkTestAccess(){
 const token=sessionToken(),owner=accountId();
 if(!token||!owner)throw Error("Sign in with your original Level Up account under Account & Cloud.");
 if(!store()?.testEnvironment)throw Error("Apple purchase tools are unavailable. Update Level Up through TestFlight and reopen it.");
 const environment=await store().testEnvironment();
 if(!environment?.sandbox)throw Error("Apple could not confirm the sandbox. Open this build from TestFlight and retry.");
 const [{user},{membership}]=await Promise.all([request("/v1/me"),request("/v1/membership")]);
 if(token!==sessionToken()||user?.id!==owner)throw Error("Account verification failed. Check Account & Cloud.");
 if(!allowedTester(user,membership))throw Error("This build requires an eligible test account. Check your membership and TestFlight version.");
}
export async function canTestPurchases(){
 try{await checkTestAccess();return true}catch{return false}
}
export async function setPurchaseTest(enabled){
 if(!enabled){testingToken=null;publish();return}
 const token=sessionToken();
 await checkTestAccess();
 await refreshVerifiedMembership({strict:true});
 if(!token||token!==sessionToken())throw Error("Sign in again before testing.");
 testingToken=token;
 publish();
}
export function membershipMode(){
 const token=sessionToken(), verified=currentVerified();
 if(!token)return "free";
 if(!testingPurchases()&&verified?.token===token){
  if(verified.permanentPro)return verified.tier==="founder"?"founder":"lifetime";
  if(verified.referralPro&&Date.parse(verified.referralExpiresAt)>Date.now())return "referral";
  if(verified.appleExpiresAt>Date.now())return "pro";
 }
 return paid?.token===token&&paid.expires>Date.now()?"pro":"free";
}
export const hasVerifiedPro=()=>membershipMode()!=="free";
function publish(){
 if(typeof document!=="undefined")document.dispatchEvent(new CustomEvent("levelup:membership-details"));
 const mode=membershipMode();
 if(mode!==lastMode){
  lastMode=mode;
  if(typeof document!=="undefined")document.dispatchEvent(new CustomEvent("levelup:membership-changed"));
 }
 clearTimeout(expiryTimer);
 if(typeof window==="undefined")return;
 const dates=[paid?.expires,verified?.appleExpiresAt,Date.parse(verified?.referralExpiresAt)].filter(x=>x>Date.now());
 if(dates.length)expiryTimer=setTimeout(()=>{publish();void refreshVerifiedMembership()},Math.min(2147483000,Math.min(...dates)-Date.now()+250));
}
async function request(path,body,token=sessionToken()){
 if(!token)throw Error("Sign in to redeem your referral.");
 const options={url:"https://api.leveluphypertrophy.com"+path,method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},...(body?{data:body}:{})};
 const native=globalThis.Capacitor?.Plugins?.CapacitorHttp;
 let status,data;if(native){const r=await native.request(options);status=r.status;data=typeof r.data==="string"?JSON.parse(r.data):r.data;}else{const r=await fetch(options.url,{method:options.method,headers:options.headers,...(body?{body:JSON.stringify(body)}:{})});status=r.status;data=await r.json();}
 if(status<200||status>=300)throw Object.assign(Error(data?.error||"Referral service unavailable"),{status});return data;
}
export async function accountUUID(id){
 const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("levelup:storekit:v1:"+id)));
 bytes[6]=(bytes[6]&15)|80;
 bytes[8]=(bytes[8]&63)|128;
 return Array.from(bytes.slice(0,16),(x,i)=>([4,6,8,10].includes(i)?"-":"")+x.toString(16).padStart(2,"0")).join("");
}
export const activeRow=(x,account)=>x.account===account&&productIds.includes(x.productId)&&!x.revoked&&Number.isFinite(x.expires)&&x.expires>Date.now();
async function applyRows(rows,token,owner){
 const account=await accountUUID(owner);
 if(token!==sessionToken()||owner!==accountId())return;
 const best=rows.filter(x=>(!x.unfinished||x.justPurchased)&&activeRow(x,account)).sort((a,b)=>b.expires-a.expires)[0];
 paid=best?{token,expires:best.expires,productId:best.productId,trial:freeTrial(best)}:null;
 publish();
 for(const row of rows){
  if(row.account!==account||!row.signedTransaction||pendingAck.has(row.transactionId))continue;
  if(!row.unfinished&&rows.some(other=>other.unfinished&&other.transactionId===row.transactionId))continue;
  if(!row.unfinished&&row.transactionId===verified?.appleTransactionId&&verified?.token===token)continue;
  pendingAck.add(row.transactionId);
  void request("/v1/membership/apple",{signedTransaction:row.signedTransaction},token)
   .then(async data=>{
    if(data.accepted&&row.unfinished)await store().complete({account,transactionId:row.transactionId});
   }).catch(()=>{}).finally(()=>pendingAck.delete(row.transactionId));
 }
}
export async function refreshVerifiedMembership({strict=false}={}){
 const token=sessionToken(),owner=accountId(),version=++refreshId;
 if(!token){testingToken=null;verified=paid=null;try{localStorage.removeItem(cacheKey)}catch{}publish();return false;}
 verified=currentVerified();publish();
 const native=store();
 const local=native&&owner?native.entitlements().then(r=>{
  if(version===refreshId)return applyRows(r.transactions,token,owner);
 }).catch(()=>{}):Promise.resolve();
 try{
  const data=await request("/v1/membership",null,token);
  if(version===refreshId&&sessionToken()===token&&accountId()===owner&&data.membership&&typeof data.membership==="object"){
   rememberMembership(data.membership,token,owner);
   publish();
  }
 }catch(e){if(strict)throw Error("Connect to the internet to check your membership.");}
 await local;
 return hasVerifiedPro();
}
export async function startSubscription(product){
 const token=sessionToken(),owner=accountId();
 if(!token||!owner)throw Error("Sign in under More → Account before subscribing.");
 if(!productIds.includes(product.id))throw Error("Select a Level Up plan.");
 const sandboxOnly=testingPurchases();
 const [profile,member,current]=await Promise.all([request("/v1/me"),request("/v1/membership"),store().entitlements()]);
 if(profile.user?.id!==owner||sessionToken()!==token)throw Error("Please sign in again.");
 if(sandboxOnly&&(!allowedTester(profile.user,member.membership)||!testingPurchases()))throw Error("Test session ended.");
 rememberMembership(member.membership,token,owner);
 await applyRows(current.transactions,token,owner);
 if(hasVerifiedPro())return "active";
 if(current.transactions.some(x=>activeRow(x,x.account)))throw Error("This subscription belongs to another Level Up account. Sign in to that account.");
 const account=await accountUUID(owner);
 if(sessionToken()!==token)throw Error("Account changed. Please reopen Level Up Pro.");
 const r=await store().purchase({sandboxOnly,id:product.id,account,trial:product.introTrialEligible===true,displayPrice:product.displayPrice});
 if(r.state!=="verified")return r.state;
 if(sessionToken()!==token||!activeRow(r.transaction,account))throw Error("Check the Level Up account used to subscribe, then restore purchases.");
 ++refreshId;
 await applyRows([{...r.transaction,unfinished:true,justPurchased:true}],token,owner);
 return "active";
}
export async function restoreSubscription(){
 const token=sessionToken(),owner=accountId();
 if(!token||!owner)throw Error("Sign in to the Level Up account used to subscribe.");
 const awaitedOwner=await accountUUID(owner);
 const result=await store().restore();
 ++refreshId;
 await applyRows(result.transactions,token,owner);
 if(token!==sessionToken()||!result.transactions.some(x=>!x.unfinished&&activeRow(x,awaitedOwner)))throw Error("No active subscription found for this Level Up account.");
}
export function pendingReferralCode(){return localStorage.getItem(pendingKey)||""}
export function savePendingReferral(code){if(code)localStorage.setItem(pendingKey,code);else localStorage.removeItem(pendingKey)}
export async function redeemPendingReferral(){const code=pendingReferralCode(),token=sessionToken();if(!code||!token)return false;if(inflight)return inflight;inflight=(async()=>{try{const result=await request("/v1/growth/referral/redeem",{code},token);if(sessionToken()!==token)return false;if(result.accepted){savePendingReferral("");await refreshVerifiedMembership();return true;}return false;}catch{return false;}finally{inflight=null;}})();return inflight}
if(typeof window!=="undefined" && typeof window.addEventListener==="function"){window.addEventListener("levelup:cloud-session-started",()=>{void redeemPendingReferral().then(()=>refreshVerifiedMembership())});
 const sync=()=>{void refreshVerifiedMembership()};
 window.addEventListener("focus",sync);
 window.addEventListener("online",sync);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)sync()});
 store()?.addListener?.("membershipChanged",sync);
 void refreshVerifiedMembership();}

// Display metadata only. Entitlements always come from membershipMode().
export function membershipDetails(){
 const token=sessionToken(), mode=membershipMode();
 const server=currentVerified();
 const local=token&&paid?.token===token&&paid.expires>Date.now()?paid:null;
 return {mode,testing:testingPurchases(),since:server?.accountCreatedAt,
  expires:mode==="referral"?Date.parse(server.referralExpiresAt):mode==="pro"?local?.expires??server?.appleExpiresAt:null,
  product:mode==="pro"?local?.productId:null,trial:mode==="pro"&&!!local?.trial};
}
function freeTrial(row){
 // StoreKit only passes verified transactions. Older receipts can omit the discount type.
 try{
  const payload=row.signedTransaction.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");
  return JSON.parse(atob(payload)).offerDiscountType==="FREE_TRIAL";
 }catch{return false}
}
