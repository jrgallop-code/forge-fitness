import active from './active-connector.js';
import until from './pause-until.js';
// Preserve the deployed connector and credentials. No production reads during the pause.
export default {
  ...active,
  async fetch(request, env, ctx) {
    const remaining = Math.ceil((until-Date.now())/1000);
    if (remaining > 0) return new Response(JSON.stringify({error:"Level Up AI Coach is temporarily paused for maintenance."}),{status:503,headers:{"Content-Type":"application/json","Retry-After":String(remaining),"Cache-Control":"no-store"}});
    return active.fetch(request,env,ctx);
  },
  async scheduled(event,env,ctx) {
    if (Date.now() >= until && typeof active.scheduled === "function") return active.scheduled(event,env,ctx);
  }
};
