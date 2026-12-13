const pendingKey="level_up_pending_referral";
const sessionToken=()=>{try{return JSON.parse(localStorage.getItem("level_up_cloud_session")||"null")?.token||null}catch{return null}};
let verified=null, inflight=null;
export function hasVerifiedPro(){const token=sessionToken();return !!(token&&verified?.token===token&&(verified.permanentPro||(verified.referralPro&&Date.parse(verified.referralExpiresAt)>Date.now())))}
async function request(path,body,token=sessionToken()){
 if(!token)throw Error("Sign in to redeem your referral.");
 const options={url:"https://api.leveluphypertrophy.com"+path,method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},...(body?{data:body}:{})};
 const native=globalThis.Capacitor?.Plugins?.CapacitorHttp;
 let status,data;if(native){const r=await native.request(options);status=r.status;data=typeof r.data==="string"?JSON.parse(r.data):r.data;}else{const r=await fetch(options.url,{method:options.method,headers:options.headers,...(body?{body:JSON.stringify(body)}:{})});status=r.status;data=await r.json();}
 if(status<200||status>=300)throw Object.assign(Error(data?.error||"Referral service unavailable"),{status});return data;
}
export async function refreshVerifiedMembership(){const token=sessionToken();if(!token){verified=null;return false;}try{const data=await request("/v1/membership",null,token);if(sessionToken()!==token)return false;verified={...data.membership,token};return hasVerifiedPro()}catch{return hasVerifiedPro()}}
export function pendingReferralCode(){return localStorage.getItem(pendingKey)||""}
export function savePendingReferral(code){if(code)localStorage.setItem(pendingKey,code);else localStorage.removeItem(pendingKey)}
export async function redeemPendingReferral(){const code=pendingReferralCode(),token=sessionToken();if(!code||!token)return false;if(inflight)return inflight;inflight=(async()=>{try{const result=await request("/v1/growth/referral/redeem",{code},token);if(sessionToken()!==token)return false;if(result.accepted){savePendingReferral("");await refreshVerifiedMembership();return true;}return false;}catch{return false;}finally{inflight=null;}})();return inflight}
if(typeof window!=="undefined" && typeof window.addEventListener==="function"){window.addEventListener("levelup:cloud-session-started",()=>{void redeemPendingReferral().then(()=>refreshVerifiedMembership())});window.addEventListener("focus",()=>{void refreshVerifiedMembership()});void refreshVerifiedMembership();}
