// Sync only user-approved, account-verified ChatGPT drafts. Never activate or schedule a plan.
const PLAN_KEY = "forge_workout_plans";
const URL = "https://level-up-connect-staging.jrgallop.workers.dev/ios-drafts";
const read = (storage, key) => { try { return JSON.parse(storage.getItem(key) || "null"); } catch { return null; } };
const array = (value) => Array.isArray(value) ? value : [];
const normal = (value) => String(value || "").trim().toLowerCase();
export function convertApprovedDraft(draft, builtIns) {
  if (typeof draft?.body !== "string" || draft.body.length > 32000 || !draft.body.trim()) return null;
  const byName = new Map();
  for (const exercise of builtIns) {
    if (!exercise?.id || !exercise.name || exercise.trackingType && exercise.trackingType !== "reps") continue;
    const key = normal(exercise.name);
    let matches = byName.get(key);
    if (!matches) byName.set(key, matches = new Map());
    matches.set(exercise.id, exercise);
  }
  const days = [], volume = new Map();
  let current, title = typeof draft.title === "string" ? draft.title.trim().slice(0,80) : "";
  for (const raw of draft.body.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const heading = /^Day (\d+)$/.exec(line);
    if (heading) {
      if (Number(heading[1]) !== days.length + 1 || days.length >= 7 || current && !current.exercises.length) return null;
      current = {name: line, exercises: []}; days.push(current); continue;
    }
    const match = /^(.+?) - (\d+)x(\d+)-(\d+)$/.exec(line);
    if (!current || !match || current.exercises.length >= 12) return null;
    const candidates = byName.get(normal(match[1]));
    if (!candidates || candidates.size !== 1) return null; // No guessed IDs or fuzzy matches.
    const exercise = candidates.values().next().value;
    const sets = Number(match[2]), low = Number(match[3]), high = Number(match[4]);
    if (sets < 1 || sets > 10 || low < 1 || high > 50 || low > high) return null;
    current.exercises.push({id: exercise.id, sets, reps: low + "-" + high});
    if(exercise.muscleGroup) volume.set(exercise.muscleGroup,(volume.get(exercise.muscleGroup)||0)+sets);
  }
  if (!days.length || !current.exercises.length) return null;
  const groups = [...volume].sort((a,b)=>b[1]-a[1]);
  const focus = groups[0] && groups[0][1] > (groups[1]?.[1] || 0) ? groups[0][0] : "";
  // Older approved drafts did not carry a title; derive one rather than guessing a user-provided name.
  title ||= focus ? (days.length === 1 ? focus + " Day — Hypertrophy" : focus + " Priority — " + days.length + "-Day Hypertrophy") : days.length + "-Day ChatGPT Routine";
  return {name:title, days, description:typeof draft.description === "string" ? draft.description.slice(0,1000) : "Created with Level Up in ChatGPT.", importedRoutine:{version:1,sourceUrl:null,originalText:draft.body,source:"chatgpt",importedAt:new Date().toISOString()}};
}
function identity(storage) {
  const account = read(storage,"level_up_cloud_account"), session = read(storage,"level_up_cloud_session");
  const uid = account?.id ? String(account.id) : "";
  const owner = storage.getItem("level_up_local_data_owner");
  if (!uid || !session?.token) return {error:"sign-in-required"};
  if (!owner) return {error:"device-owner-missing"};
  if (owner !== uid && (!owner.includes("@") || normal(owner) !== normal(account.email))) return {error:"account-mismatch"};
  return {uid, token:session.token};
}
// This is an idempotency key, not an authentication hash. Older WebKit versions do not
// expose SubtleCrypto on custom schemes, so use a deterministic fallback when unavailable.
async function digest(body) {
  try {
    if (globalThis.crypto?.subtle) {
      const bytes = await globalThis.crypto.subtle.digest("SHA-256",new TextEncoder().encode(body));
      return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,"0")).join("");
    }
  } catch {}
  let a=2166136261,b=0x9e3779b9,c=0x811c9dc5,d=0x12345678;
  for(let i=0;i<body.length;i++){const n=body.charCodeAt(i);a=Math.imul(a^n,16777619);b=Math.imul(b^n,2246822519);c=Math.imul(c^(n+i),3266489917);d=Math.imul(d^(n+31*i),668265263);}
  return "local-"+[a,b,c,d].map(n=>(n>>>0).toString(16).padStart(8,"0")).join("")+"-"+body.length;
}
const output=(status,fields={})=>({status,added:0,received:0,invalid:0,duplicates:0,...fields});
let pending = null, lastAttempt = null;
async function requestDrafts(token,signal,fetcher,nativeHttp){
  // Same authenticated HTTPS endpoint; never forward credentials through redirects.
  if(nativeHttp?.get){
    try {
      const r=await nativeHttp.get({url:URL,headers:{Authorization:"Bearer "+token,Origin:"capacitor://localhost",Accept:"application/json"},disableRedirects:true,connectTimeout:8000,readTimeout:8000});
      if(r.url&&r.url!==URL)throw Error("Unexpected draft response URL");
      if(!Number.isInteger(r.status)||r.status<100||r.status>599)throw Error("Invalid native response");
      return {ok:r.status>=200&&r.status<300,status:r.status,json:async()=>typeof r.data==="string"?JSON.parse(r.data):r.data};
    } catch {if(signal.aborted)throw Error("Request aborted");}
  }
  return fetcher(URL,{method:"GET",headers:{Authorization:"Bearer "+token},cache:"no-store",credentials:"omit",redirect:"error",signal});
}
export async function syncApprovedChatGPTDrafts({builtIns, storage=localStorage, fetcher=fetch, nativeHttp=globalThis.Capacitor?.getPlatform?.()==="ios"?globalThis.Capacitor?.Plugins?.CapacitorHttp:null, now=Date.now, force=false}={}) {
  const account = identity(storage);
  if(account.error) return output(account.error);
  if(pending) return output("busy");
  if(!force && lastAttempt?.uid===account.uid && now()-lastAttempt.at<5000) return output("recently-checked");
  lastAttempt={uid:account.uid,at:now()};
  const controller=new AbortController(); pending=controller;
  const timeout=setTimeout(()=>controller.abort(),15000);
  const stillSame=()=>{const current=identity(storage);return current.uid===account.uid&&current.token===account.token;};
  try{
    let response;
    try {response=await requestDrafts(account.token,controller.signal,fetcher,nativeHttp);}
    catch {return output(controller.signal.aborted?"timeout":"network");}
    if(!stillSame()) return output("account-changed");
    if(!response.ok) return output("http-error",{httpStatus:response.status});
    let result;
    try{result=await response.json();}catch{return output("invalid-response");}
    if(!Array.isArray(result.drafts))return output("invalid-response");
    const candidates=[],received=result.drafts.slice(0,10).length;
    let invalid=0;
    for(const draft of result.drafts.slice(0,10)){
      const plan=convertApprovedDraft(draft,builtIns);
      if(!plan){invalid++;continue;}
      const id="chatgpt-"+await digest(draft.body.trim().replace(/\r\n/g,"\n"));
      candidates.push({...plan,id,savedAt:new Date().toISOString()});
    }
    if(!stillSame())return output("account-changed");
    if(controller.signal.aborted)return output("timeout");
    const receiptKey="level_up_chatgpt_imports_v1_"+account.uid;
    const existingRaw=storage.getItem(PLAN_KEY),existing=read(storage,PLAN_KEY);
    if(existingRaw!==null&&!Array.isArray(existing))return output("invalid-local-library",{received,invalid});
    const plans=array(existing).slice(),receipts=new Set(array(read(storage,receiptKey)));
    const added=[],names=[];let duplicates=0;
    for(const plan of candidates){
      if(receipts.has(plan.id)){duplicates++;continue;}
      const duplicate=plans.some(p=>p?.id===plan.id||p?.importedRoutine?.originalText===plan.importedRoutine.originalText);
      if(!duplicate){plans.push(plan);added.push(plan.id);names.push(plan.name);}else duplicates++;
      receipts.add(plan.id);
    }
    if(added.length)storage.setItem(PLAN_KEY,JSON.stringify(plans));
    // Verify that the exact IDs can be read before recording a receipt or reporting success.
    if(added.length&&!added.every(id=>array(read(storage,PLAN_KEY)).some(p=>p?.id===id)))return output("local-write-failed",{received,invalid});
    if(candidates.length)storage.setItem(receiptKey,JSON.stringify([...receipts]));
    return output("ok",{added:added.length,received,invalid,duplicates,ids:added,names});
  }catch{return output("local-write-failed");}
  finally{clearTimeout(timeout);if(pending===controller)pending=null;}
}
export function approvedDraftStatusText(result){
  switch(result?.status){
    case "ok": return result.added?("Saved "+result.added+" to My Routines"+(result.invalid?" ("+result.invalid+" incompatible)":"")+"."): result.invalid?result.invalid+" draft(s) could not match the exercise library.":result.received?"Approved drafts already synchronized.":"No recent approved ChatGPT drafts.";
    case "sign-in-required":return "Sign into Account & Cloud first.";
    case "device-owner-missing":return "Device ownership is not initialized. Open Account & Cloud to verify your account.";
    case "account-mismatch":case "account-changed":return "Device account does not match. No routines were changed.";
    case "http-error":return "Sync error HTTP "+result.httpStatus+(result.httpStatus===401||result.httpStatus===403?" — check Account & Cloud sign-in.":".");
    case "network":return "Could not connect to the draft service. Check your connection and retry.";
    case "timeout":return "Draft request timed out. Try again.";
    case "invalid-response":return "The draft service returned an invalid response.";
    case "invalid-local-library":case "local-write-failed":return "Unable to save to the local routine library; existing routines were not replaced.";
    case "busy":return "Checking for approved drafts…";
    default:return "";
  }
}
