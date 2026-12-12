const API="https://api.leveluphypertrophy.com";
const KEY="level_up_cloud_session";
let token="",choice=null,loading=null;
function currentToken(){try{return JSON.parse(localStorage.getItem(KEY)||"null")?.token||""}catch{return ""}}
function syncToken(){const next=currentToken();if(next!==token){token=next;choice=null;loading=null;}return token;}
async function request(path,method,body,t){const r=await fetch(API+path,{method,headers:{Authorization:"Bearer "+t,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});if(!r.ok)throw Error("Engagement settings unavailable");return r.json()}
export async function loadBasicChoice(){const t=syncToken();if(!t)return null;if(choice!==null)return choice;if(loading)return loading;loading=request("/v1/engagement/consent","GET",null,t).then(r=>{if(currentToken()===t)choice=typeof r.allowed==="boolean"?r.allowed:null;return choice;}).catch(()=>null).finally(()=>{if(currentToken()===t)loading=null});return loading;}
export async function setBasicChoice(allowed){const t=syncToken();if(!t)throw Error("Sign in first");if(!allowed)choice=false;await request("/v1/engagement/consent","PUT",{allowed:Boolean(allowed)},t);if(currentToken()!==t)return;choice=Boolean(allowed);window.dispatchEvent(new CustomEvent("levelup:basic-engagement-changed",{detail:{allowed:choice}}));if(choice)void reportBasic("active");}
export async function reportBasic(kind){const t=syncToken();if(kind!=="active"||!t||choice!==true||!navigator.onLine||document.hidden)return;try{await request("/v1/engagement","POST",{kind},t)}catch{}}
async function refreshActivity(){
 const t=syncToken();if(!t||document.hidden)return;
 try{const r=await request("/v1/engagement/consent","GET",null,t);if(currentToken()!==t)return;choice=typeof r.allowed==="boolean"?r.allowed:null;if(choice===true)await reportBasic("active");}catch{}
}
window.addEventListener("levelup:cloud-session-started",()=>void refreshActivity());
window.addEventListener("online",()=>void refreshActivity());
document.addEventListener("visibilitychange",()=>{if(!document.hidden)void refreshActivity()});
setTimeout(refreshActivity,1800);
