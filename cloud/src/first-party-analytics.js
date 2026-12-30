// Account-linked first-party analytics. No cross-app identifiers, attributes,
// content, device fingerprint, or client-supplied user identity is trusted.
const CLIENT_EVENTS = new Set(['app_open','workout_started','workout_finished','meal_logged','paywall_viewed']);
const INTERVAL = 30 * 60 * 1000;
const MAX_AGE = 30 * 86400000;
export const FIRST_PARTY_INSERT = `INSERT OR IGNORE INTO first_party_events(id,user_id,event,ts,app_version,platform)
 SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM engagement_preferences WHERE user_id=? AND allowed=1 AND action_flags=1 AND (events_v1=1 OR ?='app_open'))
 AND (? <> 'app_open' OR NOT EXISTS(SELECT 1 FROM first_party_events WHERE user_id=? AND event='app_open' AND ts>? AND ts<?))`;
export function validateEvent(raw,userId,now=Date.now()) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).some(k=>!['id','event','user_id','ts','app_version','platform'].includes(k))) return null;
  if (!CLIENT_EVENTS.has(raw.event) || raw.user_id !== userId || raw.platform !== 'ios') return null;
  if (typeof raw.id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(raw.id)) return null;
  if (typeof raw.app_version !== 'string' || !/^[0-9][0-9A-Za-z.+-]{0,31}$/.test(raw.app_version)) return null;
  const time=typeof raw.ts==='string'?Date.parse(raw.ts):NaN;
  if (!Number.isFinite(time) || time < now-MAX_AGE || time>now+120000) return null;
  return {id:raw.id,userId,event:raw.event,ts:new Date(Math.min(time,now)).toISOString(),appVersion:raw.app_version,platform:'ios',time:Math.min(time,now)};
}
export async function ingestFirstPartyEvents(db,userId,body,now=Date.now()) {
  const input=Array.isArray(body?.events)?body.events:[body];
  if (!input.length || input.length>25) return {status:400,body:{error:'Expected 1–25 events.'}};
  const events=input.map(row=>validateEvent(row,userId,now));
  if(events.some(e=>!e)) return {status:400,body:{error:'Invalid event.'}};
  const permission=await db.prepare('SELECT allowed,action_flags,events_v1 FROM engagement_preferences WHERE user_id=?').bind(userId).first();
  if(Number(permission?.allowed)!==1 || Number(permission?.action_flags)!==1 || (Number(permission?.events_v1)!==1 && events.some(e=>e.event!=='app_open'))) return {status:403,body:{error:'Basic activity choice not enabled.'}};
  // A server-side time-window check inside the insert is atomic and works for
  // retries, concurrent devices and offline events arriving out of order.
  const statements=events.sort((a,b)=>a.time-b.time).map(e=>db.prepare(FIRST_PARTY_INSERT).bind(
    e.id,e.userId,e.event,e.ts,e.appVersion,e.platform,userId,e.event,e.event,userId,
    new Date(e.time-INTERVAL).toISOString(),new Date(e.time+INTERVAL).toISOString()));
  await db.batch(statements);
  return {status:200,body:{ok:true}};
}

const DATE = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Halifax',year:'numeric',month:'2-digit',day:'2-digit'});
export function localKey(value) {
  const p=DATE.formatToParts(new Date(value));
  return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-');
}
export function shiftDay(day,amount) {const date=new Date(day+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+amount);return date.toISOString().slice(0,10);}
const CLOCK = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Halifax',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
// Halifax midnight is never skipped or repeated by the DST transition. Start
// with 04:00 UTC (standard time), then correct by the actual local clock.
// This replaces a per-day 27-step binary search with at most two format calls.
function start(day) {
  const target=Date.parse(day+'T00:00:00Z');
  let instant=target+4*3600000;
  for(let i=0;i<3;i++){
    const p=Object.fromEntries(CLOCK.formatToParts(new Date(instant)).map(v=>[v.type,v.value]));
    const local=Date.UTC(Number(p.year),Number(p.month)-1,Number(p.day),Number(p.hour),Number(p.minute),Number(p.second));
    const delta=target-local;if(!delta)break;instant+=delta;
  }
  return new Date(instant).toISOString();
}
export function dateBounds(day){return {day,start:start(day),end:start(shiftDay(day,1))};}
export function analyticsRange(days=30,end=localKey(Date.now())) {
  const n=Math.max(7,Math.min(90,Number.isFinite(Number(days))?Math.round(Number(days)):30));
  if(!/^\d{4}-\d{2}-\d{2}$/.test(end)||!Number.isFinite(Date.parse(end+'T12:00Z'))||new Date(end+'T12:00Z').toISOString().slice(0,10)!==end) throw Error('Invalid analytics date');
  return Array.from({length:n},(_,i)=>dateBounds(shiftDay(end,i-n+1)));
}
// Use actual daily foreground events. Legacy daily engagement is reported
// separately, never fabricated as app_open. Include distinct legacy iOS signups
// only in observed coverage; strict DAU below is solely app_open.
export const DAILY_SQL = `WITH dates AS (SELECT json_extract(value,'$.day') day,json_extract(value,'$.start') start,json_extract(value,'$.end') end FROM json_each(?)),
 event_daily AS (
   SELECT d.day, COUNT(DISTINCT CASE WHEN e.event='app_open' THEN e.user_id END) dau,
   SUM(e.event='workout_started') workouts_started,SUM(e.event='workout_finished') workouts_finished,
   SUM(e.event='meal_logged') meals_logged,SUM(e.event='paywall_viewed') paywall_views
   FROM dates d JOIN first_party_events e ON e.ts>=d.start AND e.ts<d.end GROUP BY d.day),
 signup_daily AS (SELECT d.day,COUNT(*) signups FROM dates d JOIN users u ON u.created_at>=d.start AND u.created_at<d.end AND u.signup_platform='ios' GROUP BY d.day),
 legacy AS (SELECT d.day, COUNT(DISTINCT g.user_id) legacy_active FROM dates d JOIN daily_engagement g ON g.day=d.day AND g.kind='active' JOIN users u ON u.id=g.user_id AND u.signup_platform='ios' GROUP BY d.day),
 observed AS (SELECT day,COUNT(*) observed_dau FROM (
   SELECT d.day,e.user_id FROM dates d JOIN first_party_events e ON e.event='app_open' AND e.ts>=d.start AND e.ts<d.end
   UNION SELECT d.day,g.user_id FROM dates d JOIN daily_engagement g ON g.day=d.day AND g.kind='active' JOIN users u ON u.id=g.user_id AND u.signup_platform='ios'
 ) GROUP BY day),
 -- Apple-verified transactions only. One first trial and first paid purchase per subscription;
 -- sandbox, renewals and free promotional redemptions are not counted as paid starts.
 trial_first AS (SELECT MIN(purchased_ms) AS t FROM subscription_sales WHERE environment='Production' AND trial=1 GROUP BY original_id),
 paid_first AS (SELECT MIN(purchased_ms) AS t FROM subscription_sales WHERE environment='Production' AND trial=0 AND price_milli>0 GROUP BY original_id),
 conversions AS (SELECT d.day,
 (SELECT COUNT(*) FROM trial_first WHERE t>=unixepoch(d.start)*1000 AND t<unixepoch(d.end)*1000) trial_starts,
 (SELECT COUNT(*) FROM paid_first WHERE t>=unixepoch(d.start)*1000 AND t<unixepoch(d.end)*1000) subscriptions_started FROM dates d)
 SELECT d.day, COALESCE(e.dau,0) dau,COALESCE(s.signups,0) signups,COALESCE(e.workouts_started,0) workouts_started,
 COALESCE(e.workouts_finished,0) workouts_finished,COALESCE(e.meals_logged,0) meals_logged,COALESCE(e.paywall_views,0) paywall_views,
 COALESCE(c.trial_starts,0) trial_starts, COALESCE(c.subscriptions_started,0) subscriptions_started,COALESCE(l.legacy_active,0) legacy_active, COALESCE(o.observed_dau,0) observed_dau
 FROM dates d LEFT JOIN event_daily e USING(day) LEFT JOIN signup_daily s USING(day) LEFT JOIN conversions c USING(day) LEFT JOIN legacy l USING(day) LEFT JOIN observed o USING(day) ORDER BY d.day`;
export const ACTIVE_SQL = `SELECT COUNT(DISTINCT CASE WHEN ts>=? THEN user_id END) AS dau,
 COUNT(DISTINCT CASE WHEN ts>=? THEN user_id END) AS wau, COUNT(DISTINCT user_id) AS mau
 FROM first_party_events WHERE event='app_open' AND ts>=? AND ts<?`;
// D1/D7/D30 means activity on the exact local calendar day after signup.
// Immature cohort horizons remain null, not zero. Correlated lookups use the
// (user_id,event,ts) covering index rather than downloading raw records.
export const RETENTION_SQL = `WITH dates AS (SELECT json_extract(value,'$.day') day,json_extract(value,'$.start') start,json_extract(value,'$.end') end FROM json_each(?)),
 cohorts AS (SELECT d.day, u.id FROM dates d JOIN users u ON u.created_at>=d.start AND u.created_at<d.end AND u.signup_platform='ios'),
 horizons AS (SELECT json_extract(value,'$.day') day,json_extract(value,'$.start') start,json_extract(value,'$.end') end FROM json_each(?)),
 members AS (SELECT c.day,c.id,h1.start s1,h1.end e1,h7.start s7,h7.end e7,h30.start s30,h30.end e30
 FROM cohorts c JOIN horizons h1 ON h1.day=date(c.day,'+1 day') JOIN horizons h7 ON h7.day=date(c.day,'+7 day') JOIN horizons h30 ON h30.day=date(c.day,'+30 day'))
 SELECT day,COUNT(*) signups,
 CASE WHEN MAX(e1)<=? THEN SUM(EXISTS(SELECT 1 FROM first_party_events e WHERE e.user_id=members.id AND e.event='app_open' AND e.ts>=s1 AND e.ts<e1)) END d1,
 CASE WHEN MAX(e7)<=? THEN SUM(EXISTS(SELECT 1 FROM first_party_events e WHERE e.user_id=members.id AND e.event='app_open' AND e.ts>=s7 AND e.ts<e7)) END d7,
 CASE WHEN MAX(e30)<=? THEN SUM(EXISTS(SELECT 1 FROM first_party_events e WHERE e.user_id=members.id AND e.event='app_open' AND e.ts>=s30 AND e.ts<e30)) END d30
 FROM members GROUP BY day ORDER BY day DESC`;
export async function firstPartyReport(db,{days=30,end=localKey(Date.now()),now=Date.now()}={}) {
  const today=localKey(now);
  if(end>today)end=today;
  const dates=analyticsRange(days,end), last=dates.at(-1), first=dates[0];
  const rangeJson=JSON.stringify(dates);
  // Include a full 30-day horizon even for a 90-day selected range.
  const horizons=JSON.stringify(Array.from({length:dates.length+30},(_,i)=>dateBounds(shiftDay(first.day,i+1))));
  const complete=now===undefined?new Date().toISOString():new Date(now).toISOString();
  const [daily,active,retention,coverage]=await Promise.all([
    db.prepare(DAILY_SQL).bind(rangeJson).all(),
    db.prepare(ACTIVE_SQL).bind(last.start,dateBounds(shiftDay(last.day,-6)).start,dateBounds(shiftDay(last.day,-29)).start,last.end).first(),
    db.prepare(RETENTION_SQL).bind(rangeJson,horizons,complete,complete,complete).all(),
    db.prepare(`SELECT COUNT(*) AS ios_accounts,SUM(CASE WHEN p.allowed=1 AND p.action_flags=1 THEN 1 ELSE 0 END) AS open_enabled,
      SUM(CASE WHEN p.allowed=1 AND p.action_flags=1 AND p.events_v1=1 THEN 1 ELSE 0 END) AS event_enabled,
      SUM(CASE WHEN p.allowed=0 THEN 1 ELSE 0 END) AS declined FROM users u LEFT JOIN engagement_preferences p ON p.user_id=u.id WHERE u.signup_platform='ios'`).first()
  ]);
  return {timeZone:'America/Halifax',start:first.day,end:last.day,days:dates.length,daily:daily.results||[],active:active||{},retention:retention.results||[],coverage:coverage||{}};
}
