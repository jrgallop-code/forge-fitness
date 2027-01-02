const API="https://api.leveluphypertrophy.com";
const KEY="level_up_cloud_session";
const INTERVAL=30*60*1000;
let token="",choice=null,actionFlags=false,eventsV1=false,detailedAllowed=false,loading=null,revision=0,pendingDisable=false;
const sent=new Map(),inflight=new Set();
let refreshing=null,preferenceLoaded=false;
const funnelNames=new Set(["onboarding_started","onboarding_completed","onboarding_paywall_viewed","onboarding_membership_choice"]);
const funnelChoices=new Set(["trial_selected","paid_selected","free","pro_confirmed"]);
function currentToken(){try{return JSON.parse(localStorage.getItem(KEY)||"null")?.token||""}catch{return ""}}
function syncToken(){const next=currentToken();if(next!==token){token=next;choice=null;actionFlags=false;eventsV1=false;detailedAllowed=false;loading=null;revision++;pendingDisable=false;preferenceLoaded=false;sent.clear();inflight.clear();}return token;}
async function request(path,method,body,t){const r=await fetch(API+path,{method,headers:{Authorization:"Bearer "+t,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});if(!r.ok)throw Error("Engagement settings unavailable");return r.json()}
function applyPreference(r){preferenceLoaded=true;choice=typeof r.allowed==="boolean"?r.allowed:null;actionFlags=choice===true&&r.actionFlags===true;eventsV1=actionFlags&&r.eventsV1===true;detailedAllowed=choice===true&&r.detailedAllowed===true;}
export async function loadBasicChoice(){
 const t=syncToken();if(!t)return null;if(choice!==null)return choice;if(loading)return loading;
 const v=revision;const p=request("/v1/engagement/consent","GET",null,t).then(r=>{if(currentToken()===t&&v===revision)applyPreference(r);return currentToken()===t?choice:null;}).catch(()=>null).finally(()=>{if(loading===p)loading=null;});loading=p;return p;
}
export function basicPreferenceKnown(){syncToken();return preferenceLoaded;}
export function detailedAnalyticsEnabled(){return Boolean(syncToken()&&choice===true&&detailedAllowed===true);}
export async function loadDetailedChoice(){await loadBasicChoice();return detailedAnalyticsEnabled();}
export async function setDetailedChoice(allowed){
 const t=syncToken();if(!t)throw Error("Sign in first");
 if(!allowed)detailedAllowed=false;
 const r=await request("/v1/engagement/detailed-consent","PUT",{allowed:Boolean(allowed)},t);
 if(currentToken()!==t)return false;
 detailedAllowed=choice===true&&r.detailedAllowed===true;return detailedAllowed;
}
export async function loadBasicActionChoice(){await loadBasicChoice();return syncToken()&&choice===true&&actionFlags===true;}
export async function loadBasicEventChoice(){await loadBasicChoice();return syncToken()&&choice===true&&eventsV1===true;}
export async function setBasicChoice(allowed){
 const t=syncToken();if(!t)throw Error("Sign in first");const v=++revision;
 if(!allowed){pendingDisable=true;choice=false;actionFlags=false;eventsV1=false;detailedAllowed=false;sent.clear();window.dispatchEvent(new CustomEvent("levelup:basic-engagement-changed",{detail:{allowed:false,actionFlags:false,eventsV1:false}}));}else pendingDisable=false;
 const result=await request("/v1/engagement/consent","PUT",{allowed:Boolean(allowed),actionFlags:Boolean(allowed),eventsV1:Boolean(allowed)},t);
 if(currentToken()!==t||v!==revision)return;
 choice=Boolean(allowed);preferenceLoaded=true;pendingDisable=false;actionFlags=choice&&result.actionFlags===true;eventsV1=actionFlags&&result.eventsV1===true;
 window.dispatchEvent(new CustomEvent("levelup:basic-engagement-changed",{detail:{allowed:choice,actionFlags,eventsV1}}));if(choice)void reportBasic("active");
}
function dayKey(){return new Intl.DateTimeFormat("en-CA",{timeZone:"America/Halifax",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}
async function ensurePreference(){const t=syncToken();if(!t)return "";if(choice===null)await loadBasicChoice();return currentToken()===t&&choice===true?t:"";}
export async function reportBasic(kind){
 if(!["active","workout","food","weight"].includes(kind)||!navigator.onLine||document.hidden)return;
 const t=await ensurePreference();if(!t||(kind==="food"||kind==="workout")&&!actionFlags)return;
 const key=dayKey()+":"+kind,now=Date.now();if(inflight.has(key)||sent.has(key))return;
 inflight.add(key);
 try{await request("/v1/engagement","POST",{kind},t);if(currentToken()===t&&choice===true)sent.set(key,now);}catch{}finally{inflight.delete(key);}
}
export async function reportBasicFunnel(kind,stage=""){
 if(!funnelNames.has(kind)||!navigator.onLine||document.hidden||kind==="onboarding_membership_choice"&&!funnelChoices.has(stage)||kind!=="onboarding_membership_choice"&&stage)return false;
 const t=await ensurePreference();if(!t||!actionFlags)return false;
 try{await request("/v1/engagement","POST",{kind,...(stage?{stage}:{})},t);return true;}catch{return false;}
}
async function refreshActivity(){
 const t=syncToken();if(!t||document.hidden)return;
 if(pendingDisable){try{await setBasicChoice(false);}catch{}return;}
 const v=revision;if(refreshing?.token===t&&refreshing.revision===v)return refreshing.promise;
 const promise=(async()=>{try{const r=await request("/v1/engagement/consent","GET",null,t);if(currentToken()!==t||v!==revision)return;applyPreference(r);if(choice===true)await reportBasic("active");}catch{}})();
 refreshing={token:t,revision:v,promise};try{await promise;}finally{if(refreshing?.promise===promise)refreshing=null;}
}
// Native storage may restore an existing sign-in after the web modules start.
// This checks local state only; there is no new network traffic unless the
// authenticated token changes. No report is sent without the existing grant.
function checkRestoredSession(){if(!document.hidden&&currentToken()!==token)void refreshActivity();}
window.addEventListener("levelup:cloud-session-started",()=>void refreshActivity());
window.addEventListener("online",()=>void refreshActivity());
document.addEventListener("visibilitychange",()=>{if(!document.hidden)void refreshActivity()});
window.addEventListener("levelup:workout-completed",e=>{if(e.detail?.sessionId)void reportBasic("workout");});
window.addEventListener("levelup:food-log-updated",e=>{if(e.detail?.action==="foods_added"&&e.detail?.entryIds?.length)void reportBasic("food");});
try{window.Capacitor?.Plugins?.App?.addListener?.("appStateChange",state=>{if(state.isActive)void refreshActivity();})?.catch?.(()=>{});}catch{}
setTimeout(refreshActivity,1800);
setInterval(checkRestoredSession,5000);
setInterval(()=>{if(!document.hidden&&currentToken()&&choice!==false)void refreshActivity();},INTERVAL);
