import { REACTIVATION_DESTINATIONS, reactivationEmailContent } from "./reactivation-email.js";

export const CAMPAIGN_KEY = "reactivation_2026_12_18";
export const LEGACY_SOURCE = "legacy-registered";
const LEGACY_CAMPAIGN = "ios_launch_2026_09";
const API = "https://api.resend.com";
const TRACK_ORIGIN = "https://api.leveluphypertrophy.com";
const SENDER = "Level Up <support@leveluphypertrophy.com>";
const PREFIX = "/v1/admin/email/reactivation";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_AUDIENCE = 1000;
const KEYS = Object.keys(REACTIVATION_DESTINATIONS);
const REPLY_HEADERS = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
const now = () => new Date().toISOString();
const fail = (message, status = 400) => Object.assign(new Error(message), { status });
export const normalizeRecipient = v => String(v || "").trim().toLowerCase();
const isEmail = v => v.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v);
export const acceptedRate = (n, d) => d > 0 ? Math.round(1000 * n / d) / 10 : null;
export const destinationFor = key => Object.hasOwn(REACTIVATION_DESTINATIONS, key) ? REACTIVATION_DESTINATIONS[key] : null;
async function digest(value) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))), n => n.toString(16).padStart(2,"0")).join("");
}
const recipientHash = email => digest("level-up-marketing-recipient-v1:" + normalizeRecipient(email));
const tokenHash = token => digest("level-up-reactivation-token-v1:" + token.toLowerCase());
const rows = r => r?.results || [];
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function requestProvider(env, path, options = {}) {
  if (!env.RESEND_API_KEY) throw fail("Resend is not configured.", 503);
  const response = await fetch(API + path, {
    ...options, signal: AbortSignal.timeout(12000), headers: {
      Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json", ...options.headers
    }
  });
  if (!response.ok) throw fail("Resend request rejected (" + response.status + "). Check API-key permissions and provider limits.", 502);
  return response.json();
}
async function listProvider(env, path, cap = 10000) {
  let after = "", result = [];
  for (let page = 0; page < 100; page++) {
    if (page) await wait(550);
    const response = await requestProvider(env, path + "?limit=100" + (after ? "&after=" + encodeURIComponent(after) : ""));
    if (!Array.isArray(response.data) || typeof response.has_more !== "boolean") throw fail("Provider returned an incomplete list; no campaign was sent.", 502);
    result.push(...response.data);
    if (result.length > cap) throw fail("Provider list exceeds the safe audience limit. Use a smaller dedicated segment.", 409);
    if (!response.has_more) return result;
    const next = response.data.at(-1)?.id;
    if (!next || next === after) throw fail("Provider pagination was incomplete; no campaign was sent.", 502);
    after = next;
  }
  throw fail("Provider pagination exceeded the safety limit.", 502);
}
export function eligibleContacts(contacts, blockedEmails = new Set()) {
  const seen = new Set();
  const eligible = [];
  let excluded = 0;
  // Any duplicate contact explicitly unsubscribed disqualifies that entire address.
  const optedOut = new Set(contacts.filter(c => c?.unsubscribed !== false).map(c => normalizeRecipient(c?.email)));
  for (const c of contacts) {
    const email = normalizeRecipient(c?.email);
    if (!isEmail(email) || !UUID.test(String(c?.id || "")) || c.unsubscribed !== false || optedOut.has(email)
        || blockedEmails.has(email) || seen.has(email)) { excluded++; continue; }
    seen.add(email);
    eligible.push({ email, contactId: c.id });
  }
  return {eligible, excluded};
}
// Original account announcement recipients only: the old token is a record of
// prior-list inclusion, not consent. The owner must attest lawful promotional
// permission explicitly when confirming the send, and we still suppress opt-outs.
export function eligibleLegacyContacts(contacts, blockedEmails = new Set()) {
  const seen = new Set(), eligible = [];
  const optedOut = new Set(contacts.filter(c => c?.unsubscribed_at != null).map(c => normalizeRecipient(c?.email)));
  for (const c of contacts) {
    const email = normalizeRecipient(c?.email);
    if (!isEmail(email) || !c?.user_id || c.beta_status !== "active"
        || c.unsubscribed_at != null || !c.created_at
        || normalizeRecipient(c.current_email) !== email || optedOut.has(email)
        || blockedEmails.has(email) || seen.has(email)) continue;
    seen.add(email);
    eligible.push({email,contactId:"legacy:"+c.user_id});
  }
  return {eligible,excluded:contacts.length-eligible.length};
}
async function getAudience(env, segmentId) {
  const legacySource = segmentId === LEGACY_SOURCE;
  if (!legacySource && !UUID.test(String(segmentId || ""))) throw fail("Select a valid, explicitly consented audience.");
  let contacts, historicalSentCount = null, providerContacts = [];
  if (legacySource) {
    const previous = await env.DB.prepare("SELECT status,recipient_count,sent_at FROM email_campaign_sends WHERE campaign_key=?").bind(LEGACY_CAMPAIGN).first();
    if (previous?.status !== "sent" || !previous.sent_at || !(Number(previous.recipient_count)>0))
      throw fail("The original campaign does not have a confirmed completed send record. Select a consented Resend segment instead.",409);
    historicalSentCount = Number(previous.recipient_count);
    // No account-wide fallback. Only recipients represented on the existing
    // announcement list before its successfully recorded send was completed.
    contacts = rows(await env.DB.prepare(`SELECT eut.user_id,eut.email,eut.created_at,eut.unsubscribed_at,
      u.email AS current_email,u.beta_status FROM email_unsubscribe_tokens eut
      JOIN users u ON u.id=eut.user_id WHERE eut.created_at<=?
      ORDER BY eut.user_id LIMIT ?`).bind(previous.sent_at,MAX_AUDIENCE+1).all());
    if (contacts.length>MAX_AUDIENCE) throw fail("Original audience exceeds the safe campaign limit.",409);
    // Legacy recipients need not exist as provider marketing contacts. If a
    // matching provider contact opted out, honor that independent suppression.
    providerContacts = await listProvider(env,"/contacts");
  } else {
    contacts = await listProvider(env,"/segments/"+segmentId+"/contacts",MAX_AUDIENCE);
  }
  await wait(550);
  const suppressed = await listProvider(env,"/suppressions");
  const legacy = rows(await env.DB.prepare("SELECT email FROM email_unsubscribe_tokens WHERE unsubscribed_at IS NOT NULL").all());
  const providerOptOuts = providerContacts.filter(c=>c.unsubscribed!==false);
  const blockedEmails = new Set([...suppressed,...legacy,...providerOptOuts].map(c=>normalizeRecipient(c.email)).filter(Boolean));
  const local = new Set(rows(await env.DB.prepare("SELECT recipient_hash FROM reactivation_marketing_suppressions").all()).map(r=>r.recipient_hash));
  const filtered = legacySource ? eligibleLegacyContacts(contacts,blockedEmails) : eligibleContacts(contacts,blockedEmails);
  const recipients = (await Promise.all(filtered.eligible.map(async c=>({...c,hash:await recipientHash(c.email)}))))
    .filter(c=>!local.has(c.hash)).sort((a,b)=>a.hash.localeCompare(b.hash));
  if (historicalSentCount!==null && recipients.length>historicalSentCount)
    throw fail("Original list cannot be reconciled to the recorded prior send count. No campaign was sent.",409);
  return { recipients, sourceType:legacySource?"legacy":"resend", historicalSentCount,
    contactCount:contacts.length, excludedCount:contacts.length-recipients.length,
    audienceFingerprint:await digest(segmentId+"\n"+recipients.map(c=>c.hash).join("\n")) };
}
async function metrics(env) {
  const run = await env.DB.prepare("SELECT segment_id,status,expected_count,created_at,updated_at,error_message FROM reactivation_campaign_runs WHERE campaign_key=?").bind(CAMPAIGN_KEY).first();
  const summary = await env.DB.prepare(`SELECT COUNT(*) AS accepted, COUNT(DISTINCT CASE WHEN l.token_hash IS NOT NULL THEN r.token_hash END) AS unique_clickers FROM reactivation_campaign_recipients r LEFT JOIN (SELECT DISTINCT token_hash FROM reactivation_campaign_links) l ON l.token_hash=r.token_hash WHERE r.campaign_key=? AND r.status='accepted'`).bind(CAMPAIGN_KEY).first();
  const detail = rows(await env.DB.prepare(`SELECT l.link_key, SUM(l.click_count) AS total, COUNT(*) AS unique_count FROM reactivation_campaign_links l JOIN reactivation_campaign_recipients r ON r.token_hash=l.token_hash WHERE r.campaign_key=? AND r.status='accepted' GROUP BY l.link_key`).bind(CAMPAIGN_KEY).all());
  const accepted = Number(summary?.accepted || 0), uniqueClickers = Number(summary?.unique_clickers || 0);
  const links = KEYS.map(key => {
    const d = detail.find(r=>r.link_key===key), unique = Number(d?.unique_count||0);
    return { key, uniqueClickers:unique, totalClicks:Number(d?.total||0), acceptedClickRate:acceptedRate(unique,accepted) };
  });
  return { campaignKey:CAMPAIGN_KEY, configured:Boolean(env.RESEND_API_KEY), status:run?.status||"not_sent",
    segmentId:run?.segment_id||null, expectedCount:Number(run?.expected_count||0), createdAt:run?.created_at||null, updatedAt:run?.updated_at||null,
    errorMessage:run?.error_message||null, accepted, delivered:null, uniqueClickers, totalClicks:links.reduce((n,l)=>n+l.totalClicks,0),
    acceptedClickRate:acceptedRate(uniqueClickers,accepted), deliveredClickRate:null, links };
}
function page(title, content, status=200) {
  return new Response(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="background:#f8f7f3;color:#202321;font:17px system-ui;padding:28px"><h1>${title}</h1>${content}</body></html>`, {status,headers:{...REPLY_HEADERS,"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'"}});
}
export async function publicReactivationRoute(request, env) {
  const url = new URL(request.url);
  const click = url.pathname.match(/^\/r\/reactivation\/([^/]+)\/([^/]+)$/);
  if (click && ["GET","HEAD"].includes(request.method)) {
    const [,token,key] = click;
    const destination = destinationFor(key);
    if (!destination || !UUID.test(token)) return page("Link not found","<p>This is not a valid Level Up campaign link.</p>",404);
    try {
      const hash = await tokenHash(token);
      const recipient = await env.DB.prepare("SELECT 1 FROM reactivation_campaign_recipients WHERE campaign_key=? AND token_hash=?").bind(CAMPAIGN_KEY,hash).first();
      if (!recipient) return page("Link not found","<p>This campaign link is not recognized.</p>",404);
      // HEAD and obvious prefetch requests are not counted. Security scanners may still inflate results.
      if (request.method === "GET" && !/prefetch|prerender/i.test((request.headers.get("purpose")||"")+" "+(request.headers.get("sec-purpose")||""))) {
        const time = now();
        await env.DB.prepare(`INSERT INTO reactivation_campaign_links (token_hash,link_key,click_count,first_clicked_at,last_clicked_at)
          VALUES (?,?,1,?,?) ON CONFLICT(token_hash,link_key) DO UPDATE SET click_count=click_count+1,last_clicked_at=excluded.last_clicked_at`).bind(hash,key,time,time).run();
      }
    } catch { /* Analytics outages should not prevent access to approved destinations. */ }
    return new Response(null,{status:302,headers:{...REPLY_HEADERS,Location:destination}});
  }
  const unsub = url.pathname.match(/^\/email\/reactivation-unsubscribe\/([^/]+)$/);
  if (unsub && ["GET","POST"].includes(request.method)) {
    if (!UUID.test(unsub[1])) return page("Invalid unsubscribe link","<p>Please contact Level Up support.</p>",404);
    const hash = await tokenHash(unsub[1]);
    const recipient = await env.DB.prepare("SELECT recipient_hash,contact_id FROM reactivation_campaign_recipients WHERE campaign_key=? AND token_hash=?").bind(CAMPAIGN_KEY,hash).first();
    if (!recipient) return page("Invalid unsubscribe link","<p>Please contact Level Up support.</p>",404);
    if (request.method === "GET") return page("Unsubscribe from Level Up","<p>Stop receiving promotional emails.</p><form method='post'><button type='submit'>Confirm unsubscribe</button></form>");
    await env.DB.prepare("INSERT OR IGNORE INTO reactivation_marketing_suppressions (recipient_hash,created_at) VALUES (?,?)").bind(recipient.recipient_hash,now()).run();
    // Local suppression is immediate; also sync previous-list tokens and
    // Resend when an identity can be matched to the original address hash.
    try {
      let email = "", providerContactId = null;
      if (recipient.contact_id.startsWith("legacy:")) {
        const original = await env.DB.prepare("SELECT email FROM email_unsubscribe_tokens WHERE user_id=?").bind(recipient.contact_id.slice(7)).first();
        email = normalizeRecipient(original?.email);
      } else if (UUID.test(recipient.contact_id)) {
        providerContactId = recipient.contact_id;
        const contact = await requestProvider(env,"/contacts/"+providerContactId);
        email = normalizeRecipient(contact?.email);
      }
      if (isEmail(email) && await recipientHash(email)===recipient.recipient_hash) {
        await env.DB.prepare("UPDATE email_unsubscribe_tokens SET unsubscribed_at=COALESCE(unsubscribed_at,?) WHERE lower(trim(email))=?").bind(now(),email).run();
        // Contact IDs are preferred. Legacy-only users may not have a provider
        // contact record; in that case a 404 does not undo the local opt-out.
        await requestProvider(env,"/contacts/"+encodeURIComponent(providerContactId||email),{method:"PATCH",body:JSON.stringify({unsubscribed:true})});
      } else if (providerContactId) {
        // The contact address could have changed after delivery; do not
        // suppress its unrelated new address by applying the old token.
      }
    } catch { /* The local suppression persists independently. */ }
    return page("You're unsubscribed","<p>Your promotional email opt-out has been recorded.</p>");
  }
  return null;
}
async function sendCampaign(env, audience, segmentId) {
  const start = now();
  const claim = await env.DB.prepare("INSERT OR IGNORE INTO reactivation_campaign_runs (campaign_key,segment_id,status,expected_count,created_at,updated_at) VALUES (?,?,'sending',?,?,?)")
    .bind(CAMPAIGN_KEY,segmentId,audience.recipients.length,start,start).run();
  if (Number(claim?.meta?.changes||0)!==1) throw fail("This campaign has already been launched. No automatic retries are permitted.",409);
  try {
    const recipients = audience.recipients.map(c=>({...c, token:crypto.randomUUID()}));
    for (let i=0;i<recipients.length;i+=50) {
      const group = recipients.slice(i,i+50);
      await env.DB.batch(await Promise.all(group.map(async c => env.DB.prepare("INSERT INTO reactivation_campaign_recipients (campaign_key,recipient_hash,token_hash,contact_id,status) VALUES (?,?,?,?,'pending')")
        .bind(CAMPAIGN_KEY,c.hash,await tokenHash(c.token),c.contactId))));
    }
    for (let i=0;i<recipients.length;i+=100) {
      await wait(550);
      const group=recipients.slice(i,i+100);
      // Recheck local suppression just before sending; if it changed, stop the entire run.
      const suppressed=new Set(rows(await env.DB.prepare("SELECT recipient_hash FROM reactivation_marketing_suppressions").all()).map(r=>r.recipient_hash));
      const legacyOptOuts=new Set(rows(await env.DB.prepare("SELECT email FROM email_unsubscribe_tokens WHERE unsubscribed_at IS NOT NULL").all()).map(r=>normalizeRecipient(r.email)));
      if(group.some(c=>suppressed.has(c.hash)||legacyOptOuts.has(c.email))) throw fail("Audience suppression changed; remaining campaign batches were blocked.",409);
      const batch=group.map(c=>{
        const unsubscribeUrl=TRACK_ORIGIN+"/email/reactivation-unsubscribe/"+c.token;
        return {from:SENDER,to:[c.email],...reactivationEmailContent({token:c.token,unsubscribeUrl,testMode:false}), headers:{
          "List-Unsubscribe":"<"+unsubscribeUrl+">","List-Unsubscribe-Post":"List-Unsubscribe=One-Click"
        }, tags:[{name:"campaign",value:CAMPAIGN_KEY}]};
      });
      // Mark this batch uncertain before the irreversible provider request. Never automatically retry.
      await env.DB.batch(group.map(c=>env.DB.prepare("UPDATE reactivation_campaign_recipients SET status='unknown' WHERE campaign_key=? AND recipient_hash=?").bind(CAMPAIGN_KEY,c.hash)));
      const result=await requestProvider(env,"/emails/batch",{method:"POST",headers:{"Idempotency-Key":CAMPAIGN_KEY+"/batch/"+(i/100)},body:JSON.stringify(batch)});
      if(!Array.isArray(result.data)||result.data.length!==group.length||result.data.some(x=>!UUID.test(String(x?.id||"")))||new Set(result.data.map(x=>x.id)).size!==group.length) throw fail("Provider response could not be fully reconciled. Do not retry this campaign.",502);
      const time=now();
      await env.DB.batch(group.map((c,j)=>env.DB.prepare("UPDATE reactivation_campaign_recipients SET status='accepted',provider_id=?,accepted_at=? WHERE campaign_key=? AND recipient_hash=?").bind(result.data[j].id,time,CAMPAIGN_KEY,c.hash)));
    }
    await env.DB.prepare("UPDATE reactivation_campaign_runs SET status='sent',updated_at=? WHERE campaign_key=?").bind(now(),CAMPAIGN_KEY).run();
  } catch (error) {
    // Do not store provider response bodies, emails or tokens in errors.
    await env.DB.prepare("UPDATE reactivation_campaign_runs SET status='blocked',updated_at=?,error_message=? WHERE campaign_key=?").bind(now(),"Send interrupted; some emails may have been accepted. Reconcile provider records manually. Do not retry.",CAMPAIGN_KEY).run();
    throw fail("Send interrupted. Some emails may already have been accepted. Check provider records manually; do not retry.",502);
  }
  return metrics(env);
}
export async function reactivationCampaignRoute({request,env,user,isAdmin,json,readJson}) {
  const path = new URL(request.url).pathname;
  if (!([PREFIX,PREFIX+"/preview",PREFIX+"/test",PREFIX+"/send",PREFIX+"/segments"].includes(path))) return null;
  if (!user || isAdmin !== true) return json({error:"Admin access required."},403,request,env);
  try {
    if (path===PREFIX && request.method==="GET") return json(await metrics(env),200,request,env);
    if (path===PREFIX+"/segments" && request.method==="GET") {
      const segments=[{id:LEGACY_SOURCE,name:"Original account mailing list (previous announcement recipients)"}];
      let providerError=null;
      try {
        segments.push(...(await listProvider(env,"/segments",1000)).filter(s=>UUID.test(String(s?.id||"")) && typeof s.name==="string").map(s=>({id:s.id,name:s.name.slice(0,160)})));
      } catch { providerError="Resend segment list unavailable; verify API permissions before previewing an audience."; }
      return json({segments,providerError},200,request,env);
    }
    if (request.method!=="POST") return json({error:"Method not allowed."},405,request,env);
    if(path===PREFIX+"/test") {
      const email=normalizeRecipient(user.email);
      if(!isEmail(email)) throw fail("No verified owner email is available.",409);
      await requestProvider(env,"/emails",{method:"POST",body:JSON.stringify({from:SENDER,to:[email],...reactivationEmailContent({testMode:true}),tags:[{name:"campaign",value:CAMPAIGN_KEY+"_test"}]})});
      return json({ok:true,test:true},200,request,env);
    }
    if(path===PREFIX || path===PREFIX+"/segments") return json({error:"Method not allowed."},405,request,env);
    const body=await readJson(request,4096);
    if(path===PREFIX+"/send" && (body?.confirmed!==true||!Number.isInteger(body.expectedCount)||body.expectedCount<1)) throw fail("Explicit consented audience and recipient-count confirmation are required.");
    const audience=await getAudience(env,body?.segmentId);
    if(path===PREFIX+"/preview") return json({segmentId:body.segmentId,sourceType:audience.sourceType,historicalSentCount:audience.historicalSentCount,contactCount:audience.contactCount,eligibleCount:audience.recipients.length,excludedCount:audience.excludedCount,audienceFingerprint:audience.audienceFingerprint},200,request,env);
    if(audience.recipients.length!==body.expectedCount||audience.audienceFingerprint!==body.audienceFingerprint) throw fail("Audience changed or preview confirmation is missing. Preview again before launching.",409);
    return json(await sendCampaign(env,audience,body.segmentId),200,request,env);
  } catch(e) {
    const status=Number(e?.status)||500;
    // Unexpected failures may contain PII in upstream / SQLite errors; do not expose them.
    return json({error:status===500?"Campaign request failed. No automatic retries will be made.":String(e.message||"Campaign request failed.")},status,request,env);
  }
}
