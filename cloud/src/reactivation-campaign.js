import { REACTIVATION_DESTINATIONS, REACTIVATION_SUBJECT, reactivationEmailContent } from "./reactivation-email.js";

export const CAMPAIGN_KEY = "reactivation_2026_12_18";
export const LEGACY_SOURCE = "legacy-registered";
const LEGACY_CAMPAIGN = "ios_launch_2026_09";
export const RECOVERY_LOG_ID = "78d4eb85-4abd-42f0-9496-bcee5c5dd46d";
const ORIGINAL_BLOCK = "Send interrupted; some emails may have been accepted. Reconcile provider records manually. Do not retry.";
const RECOVERY_BLOCK = "Recovery interrupted; reconcile manually. No further automated recovery.";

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
  if (!response.ok) throw Object.assign(fail("Resend request rejected (" + response.status + "). Check API-key permissions and provider limits.", 502),{providerStatus:response.status});
  return response.json();
}
async function listProvider(env, path, cap = 10000) {
  let after = "", result = [];
  for (let page = 0; page < 100; page++) {
    if (page) await wait(2000);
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
// Explicitly owner-confirmed original account mailing-list source. Membership
// is not independently proof of permission: the send requires owner attestation.
export function eligibleLegacyContacts(contacts, blockedEmails = new Set()) {
  const seen = new Set(), eligible = [];
  const optedOut = new Set(contacts.filter(c=>c?.unsubscribed_at!=null).map(c=>normalizeRecipient(c?.email)));
  for (const c of contacts) {
    const email=normalizeRecipient(c?.email);
    if (!isEmail(email)||!c?.user_id||c.beta_status!=="active"||c.unsubscribed_at!=null
        ||optedOut.has(email)||blockedEmails.has(email)||seen.has(email)) continue;
    seen.add(email);
    eligible.push({email,contactId:"legacy:"+c.user_id});
  }
  return {eligible,excluded:contacts.length-eligible.length};
}
async function getAudience(env,segmentId) {
  const legacySource=segmentId===LEGACY_SOURCE;
  if (!legacySource&&!UUID.test(String(segmentId||""))) throw fail("Select a valid, explicitly consented audience.");
  let contacts,historicalSentCount=null,historicalExpectedCount=null,historicalStatus=null,providerContacts=[];
  if (legacySource) {
    const previous=await env.DB.prepare("SELECT status,recipient_count,sent_at FROM email_campaign_sends WHERE campaign_key=?").bind(LEGACY_CAMPAIGN).first();
    historicalExpectedCount=previous ? Number(previous.recipient_count||0) : null;
    historicalStatus=previous?.status||null;
    historicalSentCount=historicalStatus==="sent" ? historicalExpectedCount : null;
    // The same current active/nonempty account-email source as the original
    // announcement. Prior campaign failure/partial acceptance does not narrow
    // the independently owner-confirmed current subscriber audience.
    contacts=rows(await env.DB.prepare(`SELECT u.id AS user_id,u.email,u.beta_status,eut.unsubscribed_at
      FROM users u LEFT JOIN email_unsubscribe_tokens eut ON eut.user_id=u.id
      WHERE u.beta_status='active' AND u.email IS NOT NULL AND trim(u.email)<>''
      ORDER BY u.id LIMIT ?`).bind(MAX_AUDIENCE+1).all());
    if(contacts.length>MAX_AUDIENCE) throw fail("Original audience exceeds the safe campaign limit.",409);
    providerContacts=await listProvider(env,"/contacts");
  } else {
    contacts=await listProvider(env,"/segments/"+segmentId+"/contacts",MAX_AUDIENCE);
  }
  await wait(3000);
  const suppressed=await listProvider(env,"/suppressions");
  const legacy=rows(await env.DB.prepare("SELECT email FROM email_unsubscribe_tokens WHERE unsubscribed_at IS NOT NULL").all());
  const providerOptOuts=providerContacts.filter(c=>c.unsubscribed!==false);
  const blockedEmails=new Set([...suppressed,...legacy,...providerOptOuts].map(c=>normalizeRecipient(c.email)).filter(Boolean));
  const local=new Set(rows(await env.DB.prepare("SELECT recipient_hash FROM reactivation_marketing_suppressions").all()).map(r=>r.recipient_hash));
  const filtered=legacySource?eligibleLegacyContacts(contacts,blockedEmails):eligibleContacts(contacts,blockedEmails);
  const recipients=(await Promise.all(filtered.eligible.map(async c=>({...c,hash:await recipientHash(c.email)}))))
    .filter(c=>!local.has(c.hash)).sort((a,b)=>a.hash.localeCompare(b.hash));
  return {recipients,sourceType:legacySource?"legacy":"resend",historicalSentCount,historicalExpectedCount,historicalStatus,
    contactCount:contacts.length,excludedCount:contacts.length-recipients.length,
    audienceFingerprint:await digest(segmentId+"\n"+recipients.map(c=>c.hash).join("\n"))};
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
      let legacyUserId=null;
      if(recipient.contact_id.startsWith("legacy:")) {
        legacyUserId=recipient.contact_id.slice(7);
        const account=await env.DB.prepare(`SELECT u.email AS current_email,eut.email AS previous_email
          FROM users u LEFT JOIN email_unsubscribe_tokens eut ON eut.user_id=u.id WHERE u.id=?`).bind(legacyUserId).first();
        for(const candidate of [account?.current_email,account?.previous_email]) {
          const normalized=normalizeRecipient(candidate);
          if(isEmail(normalized)&&await recipientHash(normalized)===recipient.recipient_hash){email=normalized;break;}
        }
      } else if(UUID.test(recipient.contact_id)) {
        providerContactId=recipient.contact_id;
        const contact=await requestProvider(env,"/contacts/"+providerContactId);
        email=normalizeRecipient(contact?.email);
      }
      if(isEmail(email)&&await recipientHash(email)===recipient.recipient_hash) {
        if(legacyUserId) {
          const time=now();
          // If a legacy token is missing, persist the opt-out only after
          // verifying this exact email still belongs to the selected user.
          await env.DB.prepare(`INSERT OR IGNORE INTO email_unsubscribe_tokens (token,user_id,email,created_at,unsubscribed_at)
            SELECT ?,id,lower(trim(email)),?,? FROM users WHERE id=? AND lower(trim(email))=?`).bind(crypto.randomUUID(),time,time,legacyUserId,email).run();
          await env.DB.prepare("UPDATE email_unsubscribe_tokens SET unsubscribed_at=COALESCE(unsubscribed_at,?) WHERE user_id=? OR lower(trim(email))=?").bind(time,legacyUserId,email).run();
        } else {
          await env.DB.prepare("UPDATE email_unsubscribe_tokens SET unsubscribed_at=COALESCE(unsubscribed_at,?) WHERE lower(trim(email))=?").bind(now(),email).run();
        }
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
      await wait(3000);
      const group=recipients.slice(i,i+100);
      if(segmentId===LEGACY_SOURCE) {
        const legacyNow=new Map(rows(await env.DB.prepare(`SELECT u.id AS user_id,u.email,u.beta_status,eut.unsubscribed_at
          FROM users u LEFT JOIN email_unsubscribe_tokens eut ON eut.user_id=u.id
          WHERE u.beta_status='active' AND u.email IS NOT NULL AND trim(u.email)<>''`).all()).map(c=>[c.user_id,c]));
        if(group.some(c=>{const r=legacyNow.get(c.contactId.slice(7));return !r||r.unsubscribed_at!=null||normalizeRecipient(r.email)!==c.email;}))
          throw fail("Original account audience changed; remaining batches were blocked.",409);
        // New registrants get separate durable legacy unsubscribe tokens before
        // the send, without adding raw emails to campaign tracking tables.
        const time=now();
        await env.DB.batch(group.map(c=>env.DB.prepare(`INSERT OR IGNORE INTO email_unsubscribe_tokens (token,user_id,email,created_at,unsubscribed_at)
          SELECT ?,id,lower(trim(email)),?,NULL FROM users WHERE id=? AND beta_status='active' AND lower(trim(email))=?`)
          .bind(crypto.randomUUID(),time,c.contactId.slice(7),c.email)));
      }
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
// One-time recovery restricted to the specific known blocked 422-recipient run.
export function recoveryLedgerIsExact(run,ledger) {
  const accepted=ledger.filter(r=>r.status==="accepted");
  const unknown=ledger.filter(r=>r.status==="unknown");
  const pending=ledger.filter(r=>r.status==="pending");
  return run?.status==="blocked" && run?.error_message===ORIGINAL_BLOCK &&
    run.segment_id===LEGACY_SOURCE && Number(run.expected_count)===422 &&
    ledger.length===422 && accepted.length===200 && unknown.length===100 && pending.length===122 &&
    accepted.every(r=>UUID.test(String(r.provider_id||""))) &&
    [...unknown,...pending].every(r=>!r.provider_id) &&
    new Set(accepted.map(r=>r.provider_id)).size===200 &&
    new Set(ledger.map(r=>r.recipient_hash)).size===422 && Number.isFinite(Date.parse(run.created_at||"")) &&
    Number.isFinite(Date.parse(run.updated_at||"")) && Date.parse(run.updated_at)>=Date.parse(run.created_at);
}
function parseBody(value) {
  if (typeof value==="string") { try {return JSON.parse(value);}catch{return null;} }
  return value;
}
export async function assertRejectedBatch(log,unknown) {
  const rawEndpoint=String(log?.endpoint||"");
  let endpoint=rawEndpoint;
  if(rawEndpoint.startsWith("https://")) {try{endpoint=new URL(rawEndpoint).pathname;}catch{endpoint="";}}
  const batch=parseBody(log?.request_body);
  if(log?.id!==RECOVERY_LOG_ID||String(log?.method).toUpperCase()!=="POST"||endpoint!=="/emails/batch"||Number(log?.response_status)!==429)
    throw fail("The specific rejected batch could not be verified. Recovery is blocked.",409);
  const expected=new Set(unknown.map(r=>r.recipient_hash));
  if(unknown.length!==100||expected.size!==100)throw fail("The rejected recipient ledger is inconsistent.",409);
  // This exact provider log records an empty object because its request was
  // rate-limited before the email body was logged. Accept ONLY an actual empty
  // JSON object with the known rate-limit response text, never a missing,
  // malformed, truncated or nonempty invalid request body. The caller still
  // independently reconciles ALL 200 acceptance IDs and email hashes and
  // verifies no remaining recipient appears in provider history.
  if(batch!==null&&typeof batch==="object"&&!Array.isArray(batch)&&Object.keys(batch).length===0) {
    const response=parseBody(log.response_body);
    const message=typeof response==="string"?response:typeof response?.message==="string"?response.message:
      typeof response?.error?.message==="string"?response.error.message:
      typeof response?.error==="string"?response.error:typeof log.response_body==="string"?log.response_body:"";
    const exact=new Set([
      "Too many requests: You have exceeded the rate limit, which is 10 requests per second.",
      "You have exceeded the rate limit, which is 10 requests per second."
    ]);
    if(!exact.has(message.trim())||(response?.statusCode!=null&&Number(response.statusCode)!==429)||(response?.status!=null&&Number(response.status)!==429))
      throw fail("The empty provider request body has no matching rate-limit response evidence. Recovery is blocked.",409);
    return "rejected-before-body-logging";
  }
  if(!Array.isArray(batch)||batch.length!==100)
    throw fail("The specific rejected batch could not be verified. Recovery is blocked.",409);
  const observed=new Set();
  for(const entry of batch) {
    if(entry?.subject!==REACTIVATION_SUBJECT || !Array.isArray(entry?.to)||entry.to.length!==1 ||
       !Array.isArray(entry?.tags)||!entry.tags.some(t=>t?.name==="campaign"&&t?.value===CAMPAIGN_KEY))
      throw fail("Rejected batch payload does not match this campaign. Recovery is blocked.",409);
    const email=normalizeRecipient(entry.to[0]);
    if(!isEmail(email))throw fail("Rejected batch recipient evidence is invalid.",409);
    const hash=await recipientHash(email);
    if(!expected.has(hash)||observed.has(hash))throw fail("Rejected batch recipients do not match exactly. Recovery is blocked.",409);
    observed.add(hash);
  }
  if(observed.size!==expected.size)throw fail("Rejected batch evidence is incomplete. Recovery is blocked.",409);
}
async function listRecentProviderEmails(env,start) {
  const threshold=Date.parse(start)-2000;
  let after="",result=[];
  for(let page=0;page<50;page++) {
    if(page)await wait(2000);
    const response=await requestProvider(env,"/emails?limit=100"+(after?"&after="+encodeURIComponent(after):""));
    if(!Array.isArray(response.data)||typeof response.has_more!=="boolean"||response.data.some(m=>!Number.isFinite(Date.parse(m?.created_at))))
      throw fail("Provider history is incomplete; recovery is blocked.",502);
    result.push(...response.data.filter(m=>Date.parse(m.created_at)>=threshold));
    if(!response.has_more||response.data.some(m=>Date.parse(m.created_at)<threshold))return result;
    const next=response.data.at(-1)?.id;
    if(!next||next===after)throw fail("Provider history pagination did not progress.",502);
    after=next;
  }
  throw fail("Recent provider history exceeded the reconciliation safety limit.",502);
}
export async function assertProviderHistory(history,ledger) {
  const acceptedById=new Map(ledger.filter(r=>r.status==="accepted").map(r=>[r.provider_id,r.recipient_hash]));
  const unsent=new Set(ledger.filter(r=>r.status!=="accepted").map(r=>r.recipient_hash));
  const found=new Set();
  for(const message of history) {
    if(message?.subject!==REACTIVATION_SUBJECT && !acceptedById.has(message?.id))continue;
    if(!Array.isArray(message?.to)||message.to.length!==1||!isEmail(normalizeRecipient(message.to[0])))
      throw fail("Provider history is incomplete or inconsistent. Recovery is blocked.",409);
    const hash=await recipientHash(message.to[0]);
    if(unsent.has(hash))throw fail("Provider history includes an intended recovery recipient. Recovery is blocked.",409);
    if(acceptedById.has(message.id)) {
      if(message.subject!==REACTIVATION_SUBJECT||acceptedById.get(message.id)!==hash)
        throw fail("Provider acceptance IDs do not match the recipient ledger.",409);
      if(found.has(message.id))throw fail("Provider history contains duplicate acceptance records.",409);
      found.add(message.id);
    } else {
      throw fail("Provider history contains an unrecognized campaign message. Recovery is blocked.",409);
    }
  }
  if(found.size!==acceptedById.size)throw fail("The 200 accepted provider messages could not be fully reconciled. Recovery is blocked.",409);
}
async function getRecoveryAudience(env) {
  const run=await env.DB.prepare("SELECT * FROM reactivation_campaign_runs WHERE campaign_key=?").bind(CAMPAIGN_KEY).first();
  const ledger=rows(await env.DB.prepare("SELECT recipient_hash,token_hash,contact_id,status,provider_id FROM reactivation_campaign_recipients WHERE campaign_key=? ORDER BY recipient_hash").bind(CAMPAIGN_KEY).all());
  if(!recoveryLedgerIsExact(run,ledger))throw fail("This exact blocked recovery is no longer available. Do not relaunch the campaign.",409);
  const uncertain=ledger.filter(r=>r.status==="unknown"), remainder=ledger.filter(r=>r.status!=="accepted");
  const unexpectedClicks=await env.DB.prepare(`SELECT COUNT(*) AS n FROM reactivation_campaign_links l
    JOIN reactivation_campaign_recipients r ON r.token_hash=l.token_hash WHERE r.campaign_key=? AND r.status<>'accepted'`).bind(CAMPAIGN_KEY).first();
  if(Number(unexpectedClicks?.n||0)!==0)throw fail("Unexpected clicks exist on unreconciled recipients. Recovery is blocked.",409);
  const log=await requestProvider(env,"/logs/"+RECOVERY_LOG_ID);
  if(!Number.isFinite(Date.parse(log?.created_at))||Date.parse(log.created_at)<Date.parse(run.created_at)-2000||Date.parse(log.created_at)>Date.parse(run.updated_at)+2000)
    throw fail("Rejected batch timestamp does not match the blocked run.",409);
  await assertRejectedBatch(log,uncertain);
  await wait(3000);
  const history=await listRecentProviderEmails(env,run.created_at);
  await assertProviderHistory(history,ledger);
  await wait(3000);
  const audience=await getAudience(env,run.segment_id);
  const current=new Map(audience.recipients.map(c=>[c.hash,c]));
  // Freeze the new send to the original non-accepted ledger, not new users.
  const recipients=remainder.map(r=>{const c=current.get(r.recipient_hash);return c&&c.contactId===r.contact_id?{...c,oldStatus:r.status,oldTokenHash:r.token_hash}:null;}).filter(Boolean);
  return {run,recipients,acceptedCount:200,unknownCount:100,pendingCount:122,evidenceLogId:RECOVERY_LOG_ID,
    eligibleCount:recipients.length,excludedCount:222-recipients.length,
    audienceFingerprint:await digest(RECOVERY_LOG_ID+"\n"+recipients.map(c=>c.hash+":"+c.oldStatus+":"+c.oldTokenHash).join("\n"))};
}
async function recoverCampaign(env,recovery) {
  // One conditional state transition is the lock. Recovery failure cannot be
  // retried from this route because ORIGINAL_BLOCK will no longer match.
  const claimed=await env.DB.prepare(`UPDATE reactivation_campaign_runs SET status='sending',updated_at=?,error_message=?
    WHERE campaign_key=? AND status='blocked' AND error_message=? AND expected_count=422
      AND (SELECT COUNT(*) FROM reactivation_campaign_recipients WHERE campaign_key=? AND status='accepted')=200
      AND (SELECT COUNT(*) FROM reactivation_campaign_recipients WHERE campaign_key=? AND status='unknown')=100
      AND (SELECT COUNT(*) FROM reactivation_campaign_recipients WHERE campaign_key=? AND status='pending')=122`)
    .bind(now(),"One-time recovery in progress",CAMPAIGN_KEY,ORIGINAL_BLOCK,CAMPAIGN_KEY,CAMPAIGN_KEY,CAMPAIGN_KEY).run();
  if(Number(claimed?.meta?.changes||0)!==1)throw fail("Recovery could not claim the original blocked run. Do not retry.",409);
  try {
    // Slow, smaller-sized chunks; accepted ledger records never change.
    for(let i=0;i<recovery.recipients.length;i+=100) {
      await wait(3000);
      const chunk=recovery.recipients.slice(i,i+100);
      const optouts=rows(await env.DB.prepare("SELECT email FROM email_unsubscribe_tokens WHERE unsubscribed_at IS NOT NULL").all());
      const providerContacts=await listProvider(env,"/contacts");
      await wait(3000);
      const providerSuppressed=await listProvider(env,"/suppressions");
      const blockedEmails=new Set([...optouts,...providerContacts.filter(c=>c.unsubscribed!==false),...providerSuppressed].map(r=>normalizeRecipient(r.email)));
      const local=new Set(rows(await env.DB.prepare("SELECT recipient_hash FROM reactivation_marketing_suppressions").all()).map(r=>r.recipient_hash));
      const current=new Map(rows(await env.DB.prepare(`SELECT u.id AS user_id,u.email,u.beta_status,eut.unsubscribed_at
          FROM users u LEFT JOIN email_unsubscribe_tokens eut ON eut.user_id=u.id WHERE u.beta_status='active'`).all()).map(c=>[c.user_id,c]));
      const group=chunk.filter(c=>{const r=current.get(c.contactId.slice(7));return r&&r.unsubscribed_at==null&&normalizeRecipient(r.email)===c.email&&!blockedEmails.has(c.email)&&!local.has(c.hash);})
        .map(c=>({...c,token:crypto.randomUUID()}));
      if(!group.length)continue;
      const time=now();
      await env.DB.batch(group.map(c=>env.DB.prepare(`INSERT OR IGNORE INTO email_unsubscribe_tokens(token,user_id,email,created_at,unsubscribed_at)
        SELECT ?,id,lower(trim(email)),?,NULL FROM users WHERE id=? AND beta_status='active' AND lower(trim(email))=?`)
        .bind(crypto.randomUUID(),time,c.contactId.slice(7),c.email)));
      const changes=await env.DB.batch(await Promise.all(group.map(async c=>env.DB.prepare(`UPDATE reactivation_campaign_recipients SET status='unknown',token_hash=?
        WHERE campaign_key=? AND recipient_hash=? AND token_hash=? AND status=? AND provider_id IS NULL`)
        .bind(await tokenHash(c.token),CAMPAIGN_KEY,c.hash,c.oldTokenHash,c.oldStatus))));
      if(changes.some(r=>Number(r?.meta?.changes||0)!==1))throw fail("Recovery ledger changed; remaining sends blocked.",409);
      const payload=JSON.stringify(group.map(c=>{
        const unsubscribeUrl=TRACK_ORIGIN+"/email/reactivation-unsubscribe/"+c.token;
        return {from:SENDER,to:[c.email],...reactivationEmailContent({token:c.token,unsubscribeUrl,testMode:false}),headers:{
          "List-Unsubscribe":"<"+unsubscribeUrl+">","List-Unsubscribe-Post":"List-Unsubscribe=One-Click"},tags:[{name:"campaign",value:CAMPAIGN_KEY}]};
      }));
      const options={method:"POST",headers:{"Idempotency-Key":CAMPAIGN_KEY+"/recovery-"+RECOVERY_LOG_ID+"/batch/"+(i/100)},body:payload};
      let result;
      await wait(3000);
      try{result=await requestProvider(env,"/emails/batch",options);}
      catch(e){
        // A definitive HTTP 429 rejection alone permits one delayed retry of
        // the identical body and key. Never retry timeout/connection/5xx errors.
        if(e?.providerStatus!==429)throw e;
        await wait(6000);
        result=await requestProvider(env,"/emails/batch",options);
      }
      if(!Array.isArray(result.data)||result.data.length!==group.length||result.data.some(x=>!UUID.test(String(x?.id||"")))||new Set(result.data.map(x=>x.id)).size!==group.length)throw fail("Recovery provider response could not be fully reconciled.",502);
      await env.DB.batch(group.map((c,j)=>env.DB.prepare(`UPDATE reactivation_campaign_recipients SET status='accepted',provider_id=?,accepted_at=?
        WHERE campaign_key=? AND recipient_hash=? AND provider_id IS NULL AND status='unknown'`)
        .bind(result.data[j].id,now(),CAMPAIGN_KEY,c.hash)));
    }
    const totals=await metrics(env);
    await env.DB.prepare("UPDATE reactivation_campaign_runs SET status='sent',updated_at=?,error_message=? WHERE campaign_key=?")
      .bind(now(),totals.accepted<422?"Recovery completed; remaining recipients excluded by updated eligibility.":null,CAMPAIGN_KEY).run();
    return metrics(env);
  } catch {
    await env.DB.prepare("UPDATE reactivation_campaign_runs SET status='blocked',updated_at=?,error_message=? WHERE campaign_key=?")
      .bind(now(),RECOVERY_BLOCK,CAMPAIGN_KEY).run();
    throw fail("Recovery interrupted; some messages may have been accepted. Reconcile manually; no further automated retry.",502);
  }
}
export async function reactivationCampaignRoute({request,env,user,isAdmin,json,readJson}) {
  const path = new URL(request.url).pathname;
  if (!([PREFIX,PREFIX+"/preview",PREFIX+"/test",PREFIX+"/send",PREFIX+"/segments",PREFIX+"/recover-preview",PREFIX+"/recover-send"].includes(path))) return null;
  if (!user || isAdmin !== true) return json({error:"Admin access required."},403,request,env);
  try {
    if (path===PREFIX && request.method==="GET") return json(await metrics(env),200,request,env);
    if (path===PREFIX+"/segments" && request.method==="GET") {
      const segments=[{id:LEGACY_SOURCE,name:"Original account mailing list (active registered accounts)"}];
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
    if(path===PREFIX+"/recover-preview"||path===PREFIX+"/recover-send") {
      if(path===PREFIX+"/recover-send" && (body?.confirmed!==true||body.evidenceLogId!==RECOVERY_LOG_ID||!Number.isInteger(body.expectedCount)||body.expectedCount<1))
        throw fail("Explicit recovery confirmation and the verified evidence log are required.");
      const recovery=await getRecoveryAudience(env);
      if(path===PREFIX+"/recover-preview") return json({eligibleCount:recovery.eligibleCount,excludedCount:recovery.excludedCount,acceptedCount:recovery.acceptedCount,
        unknownCount:recovery.unknownCount,pendingCount:recovery.pendingCount,evidenceLogId:RECOVERY_LOG_ID,audienceFingerprint:recovery.audienceFingerprint},200,request,env);
      if(recovery.eligibleCount!==body.expectedCount||recovery.audienceFingerprint!==body.audienceFingerprint)throw fail("Recovery audience changed. Preview again before confirming.",409);
      return json(await recoverCampaign(env,recovery),200,request,env);
    }
    if(path===PREFIX+"/send" && (body?.confirmed!==true||!Number.isInteger(body.expectedCount)||body.expectedCount<1)) throw fail("Explicit consented audience and recipient-count confirmation are required.");
    const audience=await getAudience(env,body?.segmentId);
    if(path===PREFIX+"/preview") return json({segmentId:body.segmentId,sourceType:audience.sourceType,historicalSentCount:audience.historicalSentCount,historicalExpectedCount:audience.historicalExpectedCount,historicalStatus:audience.historicalStatus,contactCount:audience.contactCount,eligibleCount:audience.recipients.length,excludedCount:audience.excludedCount,audienceFingerprint:audience.audienceFingerprint},200,request,env);
    if(audience.recipients.length!==body.expectedCount||audience.audienceFingerprint!==body.audienceFingerprint) throw fail("Audience changed or preview confirmation is missing. Preview again before launching.",409);
    return json(await sendCampaign(env,audience,body.segmentId),200,request,env);
  } catch(e) {
    const status=Number(e?.status)||500;
    // Unexpected failures may contain PII in upstream / SQLite errors; do not expose them.
    return json({error:status===500?"Campaign request failed. No automatic retries will be made.":String(e.message||"Campaign request failed.")},status,request,env);
  }
}
