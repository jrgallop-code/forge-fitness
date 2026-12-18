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
  title ||= focus ? focus + " Priority — " + days.length + "-Day Hypertrophy" : days.length + "-Day ChatGPT Routine";
  return {name:title, days, description:typeof draft.description === "string" ? draft.description.slice(0,1000) : "Created with Level Up in ChatGPT.", importedRoutine:{version:1,sourceUrl:null,originalText:draft.body,source:"chatgpt",importedAt:new Date().toISOString()}};
}
function identity(storage) {
  const account = read(storage,"level_up_cloud_account"), session = read(storage,"level_up_cloud_session");
  const uid = account?.id ? String(account.id) : "";
  const owner = storage.getItem("level_up_local_data_owner");
  if (!uid || !session?.token || !owner || (owner !== uid && (!owner.includes("@") || normal(owner) !== normal(account.email)))) return null;
  return {uid,token:session.token};
}
async function digest(body) {
  const bytes = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(body));
  return Array.from(new Uint8Array(bytes), x=>x.toString(16).padStart(2,"0")).join("");
}
let pending = null, lastAttempt = null;
export async function syncApprovedChatGPTDrafts({builtIns, storage=localStorage, fetcher=fetch, now=Date.now}={}) {
  const account = identity(storage);
  if (!account) return {added:0};
  if (pending) return {added:0};
  if (lastAttempt?.uid === account.uid && now()-lastAttempt.at < 5000) return {added:0};
  lastAttempt={uid:account.uid,at:now()};
  const controller = new AbortController(); pending = controller;
  const timeout = setTimeout(()=>controller.abort(),15000);
  const stillSame = () => {const current=identity(storage);return current?.uid===account.uid && current.token===account.token;};
  try {
    const response = await fetcher(URL,{method:"GET",headers:{Authorization:"Bearer "+account.token},cache:"no-store",credentials:"omit",redirect:"error",signal:controller.signal});
    if(!response.ok || !stillSame()) return {added:0};
    const result=await response.json();
    if(!Array.isArray(result.drafts)) return {added:0};
    const candidates=[];
    for(const draft of result.drafts.slice(0,10)){
      const plan=convertApprovedDraft(draft,builtIns);
      if(!plan) continue;
      const id="chatgpt-"+await digest(draft.body.trim().replace(/\r\n/g,"\n"));
      candidates.push({...plan,id,savedAt:new Date().toISOString()});
    }
    if(!stillSame() || controller.signal.aborted) return {added:0};
    const receiptKey="level_up_chatgpt_imports_v1_"+account.uid;
    const existingRaw=storage.getItem(PLAN_KEY);
    const existing=read(storage,PLAN_KEY);
    // If stored plans are malformed, never replace them.
    if(existingRaw!==null&&!Array.isArray(existing)) return {added:0};
    const plans=array(existing).slice(), receipts=new Set(array(read(storage,receiptKey)));
    const added=[];
    for(const plan of candidates){
      if(receipts.has(plan.id)) continue;
      const duplicate=plans.some(p=>p?.id===plan.id || p?.importedRoutine?.originalText===plan.importedRoutine.originalText);
      if(!duplicate){plans.push(plan);added.push(plan.id);}
      receipts.add(plan.id);
    }
    if(added.length) storage.setItem(PLAN_KEY,JSON.stringify(plans));
    if(candidates.length) storage.setItem(receiptKey,JSON.stringify([...receipts]));
    return {added:added.length,ids:added};
  } catch {return {added:0};}
  finally{clearTimeout(timeout); if(pending===controller)pending=null;}
}
