// Minimal first-party iOS analytics: no ATT, advertising ID, third-party SDK,
// or user-entered workout/nutrition data. The existing account choice is independent
// of optional detailed analytics. Local storage is bounded; old choices are respected.
const API='https://api.leveluphypertrophy.com';
const STORE='level_up_first_party_events_v1';
const SESSION='level_up_cloud_session', ACCOUNT='level_up_cloud_account';
const INTERVAL=30*60*1000, DAY=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Halifax',year:'numeric',month:'2-digit',day:'2-digit'}), MAX_AGE=30*86400000, MAX_QUEUE=400;
const EVENT_NAMES=new Set(['app_open','workout_started','workout_finished','meal_logged','paywall_viewed']);
export function createFirstPartyQueue({storage,identity,now=Date.now,uuid,version,send,online=()=>true}) {
  let running=null;
  function read() {try{return JSON.parse(storage.getItem(STORE)||'null')||{};}catch{return {};}}
  function write(state){try{storage.setItem(STORE,JSON.stringify(state));}catch{}}
  function stateFor(id) {
    const state=read();
    if(state.userId!==id)return {userId:id,openAllowed:false,actionsAllowed:false,events:[],lastOpen:null};
    state.events=Array.isArray(state.events)?state.events.filter(e=>Date.parse(e.ts)>=now()-MAX_AGE):[];
    return state;
  }
  function setPreference({allowed,actionFlags,eventsV1},id) {
    if(!id||identity()?.id!==id)return;
    const state=stateFor(id);
    state.openAllowed=allowed===true&&actionFlags===true;
    state.actionsAllowed=state.openAllowed&&eventsV1===true;
    state.events=state.events.filter(e=>state.openAllowed&&(e.event==='app_open'||state.actionsAllowed));
    if(!state.openAllowed)state.lastOpen=null;
    write(state);
  }
  function clear(){try{storage.removeItem(STORE);}catch{}}
  async function record(event) {
    const owner=identity();
    if(!owner?.id||!owner?.token||!EVENT_NAMES.has(event))return false;
    const start=now();
    const state=stateFor(owner.id);
    if(!state.openAllowed||(event!=='app_open'&&!state.actionsAllowed))return false;
    if(event==='app_open'&&state.lastOpen!==null&&Number.isFinite(state.lastOpen)&&DAY.format(new Date(start))===DAY.format(new Date(state.lastOpen)))return false;
    const appVersion=await version();
    if(identity()?.id!==owner.id||identity()?.token!==owner.token)return false;
    // Re-read after the asynchronous native version lookup, guarding both the
    // user choice and simultaneous app-state/visibility events.
    const updated=stateFor(owner.id);
    if(!updated.openAllowed||(event!=='app_open'&&!updated.actionsAllowed))return false;
    if(event==='app_open'&&updated.lastOpen!==null&&Number.isFinite(updated.lastOpen)&&DAY.format(new Date(start))===DAY.format(new Date(updated.lastOpen)))return false;
    updated.events.push({id:uuid(),event,user_id:owner.id,ts:new Date(start).toISOString(),app_version:String(appVersion||'0').slice(0,32),platform:'ios'});
    // Preserve opens when trimming a very long offline queue, and prevent an
    // unbounded storage write from competing with workout logging.
    if(updated.events.length>MAX_QUEUE){const i=updated.events.findIndex(e=>e.event!=='app_open');updated.events.splice(Math.max(0,i),1);}
    if(event==='app_open')updated.lastOpen=start;
    write(updated);
    void flush();
    return true;
  }
  async function flush() {
    if(running)return running;
    const owner=identity();
    if(!owner?.id||!owner?.token||!online())return;
    const task=(async()=>{
      for(let i=0;i<16&&online();i++){
        if(identity()?.token!==owner.token||identity()?.id!==owner.id)return;
        const state=stateFor(owner.id),batch=state.events.slice(0,25);
        if(!batch.length||!state.openAllowed)return;
        let response;
        try{response=await send(batch,owner.token);}catch{return;}
        if(identity()?.token!==owner.token||identity()?.id!==owner.id)return;
        if(response===403){setPreference({allowed:false},owner.id);return;}
        if(response!==200)return; // transient failure leaves events queued
        const done=new Set(batch.map(e=>e.id)),latest=stateFor(owner.id);
        latest.events=latest.events.filter(e=>!done.has(e.id));write(latest);
      }
    })();
    running=task;
    try{await task;}finally{if(running===task)running=null;}
  }
  return {record,flush,setPreference,clear};
}
function install() {
  const native=()=>window.Capacitor?.getPlatform?.()==='ios';
  if(!native())return;
  function identity(){try{const token=JSON.parse(localStorage.getItem(SESSION)||'null')?.token;const id=JSON.parse(localStorage.getItem(ACCOUNT)||'null')?.id;return token&&id?{token,id:String(id)}:null;}catch{return null;}}
  let appVersion;
  async function version(){if(appVersion)return appVersion;try{const info=await window.Capacitor?.Plugins?.App?.getInfo?.();appVersion=info?.version||'0';}catch{appVersion='0';}return appVersion;}
  const queue=createFirstPartyQueue({storage:localStorage,identity,uuid:()=>crypto.randomUUID(),version,online:()=>navigator.onLine!==false,
    send:async(events,token)=>(await fetch(API+'/v1/first-party/events',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({events})})).status});
  let preferenceRequest=null, lastPreferenceAt=0, lastPreferenceToken="";
  async function refreshPreference(){
    const owner=identity();if(!owner){return;} // native storage may still be hydrating; explicit sign-out clears the queue
    if(navigator.onLine===false){await queue.record('app_open');return;}
    if(preferenceRequest)return preferenceRequest;
    if(lastPreferenceToken===owner.token&&Date.now()-lastPreferenceAt<INTERVAL){if(!document.hidden)await queue.record("app_open");void queue.flush();return;}
    const task=(async()=>{try{
      const response=await fetch(API+'/v1/engagement/consent',{headers:{Authorization:'Bearer '+owner.token}});
      if(identity()?.token!==owner.token)return;
      if(!response.ok){if(response.status!==401&&response.status!==403)await queue.record("app_open");return;}
      queue.setPreference(await response.json(),owner.id);lastPreferenceToken=owner.token;lastPreferenceAt=Date.now();
      if(!document.hidden)await queue.record('app_open');
      void queue.flush();
    }catch{if(identity()?.token===owner.token&&!document.hidden)await queue.record("app_open");}})();preferenceRequest=task;
    try{await task;}finally{if(preferenceRequest===task)preferenceRequest=null;}
  }
  function foreground(){if(!document.hidden)void refreshPreference();}
  function action(event){if(!document.hidden)void queue.record(event).catch(()=>{});}
  window.addEventListener('levelup:cloud-session-started',foreground);
  window.addEventListener('levelup:basic-engagement-changed',e=>{
    const owner=identity();if(!owner){queue.clear();return;}
    queue.setPreference(e.detail||{},owner.id);lastPreferenceToken=owner.token;lastPreferenceAt=Date.now();
    if(e.detail?.allowed)foreground();
  });
  window.addEventListener('levelup:workout-started',e=>{if(e.detail?.sessionId)action('workout_started');});
  window.addEventListener('levelup:workout-completed',e=>{if(e.detail?.sessionId&&!e.detail?.editing)action('workout_finished');});
  window.addEventListener('levelup:food-log-updated',e=>{if(e.detail?.action==='foods_added'&&e.detail?.entryIds?.length)action('meal_logged');});
  window.addEventListener('levelup:paywall-viewed',()=>action('paywall_viewed'));
  window.addEventListener('online',foreground);
  // Capacitor app state also handles native foreground transitions that do not
  // dispatch visibilitychange in WKWebView. Queue dedupe handles both signals.
  document.addEventListener('visibilitychange',foreground);
  try{window.Capacitor?.Plugins?.App?.addListener?.('appStateChange',state=>{if(state.isActive)foreground();})?.catch?.(()=>{});}catch{}
  window.addEventListener('levelup:cloud-session-ended',()=>{lastPreferenceAt=0;lastPreferenceToken='';queue.clear();});
  setTimeout(foreground,300);
  // A restored account can become available after the initial 300 ms startup tick.
  // Only inspect local storage on the short interval; network traffic is limited
  // to a new authenticated token. Existing permission checks remain authoritative.
  let checkedToken="";
  setInterval(()=>{if(document.hidden)return;const current=identity()?.token||"";if(current!==checkedToken){checkedToken=current;if(current&&current!==lastPreferenceToken)foreground();}},5000);
  setInterval(()=>{if(!document.hidden&&navigator.onLine!==false)void queue.flush();},120000);
}
if(typeof window!=='undefined'&&typeof document!=='undefined')install();
