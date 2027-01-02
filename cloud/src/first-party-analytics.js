// Account-linked first-party analytics. No cross-app identifiers, attributes,
// content, device fingerprint, or client-supplied user identity is trusted.
const CLIENT_EVENTS = new Set(['app_open','workout_started','workout_finished','meal_logged','paywall_viewed']);
const MAX_AGE = 30 * 86400000;
export const FIRST_PARTY_INSERT = `INSERT OR IGNORE INTO first_party_events(id,user_id,event,ts,app_version,platform)
 SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM engagement_preferences WHERE user_id=? AND allowed=1 AND action_flags=1 AND (events_v1=1 OR ?='app_open'))
 AND (? <> 'app_open' OR NOT EXISTS(SELECT 1 FROM first_party_events WHERE user_id=? AND event='app_open' AND ts>=? AND ts<?))`;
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
  // Count no more than one app-open event per Atlantic calendar day per account.
  // The atomic insert still handles retries, multiple devices and offline events.
  const statements=events.sort((a,b)=>a.time-b.time).map(e=>db.prepare(FIRST_PARTY_INSERT).bind(
    e.id,e.userId,e.event,e.ts,e.appVersion,e.platform,userId,e.event,e.event,userId,
    dateBounds(localKey(e.time)).start,dateBounds(localKey(e.time)).end));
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
// One canonical observed-account/day set for all owner usage reporting.
 // Date-only reports retain their original day and do not invent timestamps.
 // Existing sign-ins/account activity are evidence of usage, but aren't sessions
 // or a complete historical record. No auto backups or passive sync are counted.
const DATES_SQL = `dates AS (SELECT json_extract(value,'$.day') day,json_extract(value,'$.start') start,json_extract(value,'$.end') end FROM json_each(?))`;
// D1 restricts the number of terms in a compound SELECT. Keep each
// materialized union to at most three sources, including the final union.
const OBSERVED_SQL = `reported AS MATERIALIZED (
 SELECT d.day,e.user_id,e.event='app_open' AS opened,e.event IN ('workout_finished','meal_logged') AS logged FROM dates d JOIN first_party_events e ON e.ts>=d.start AND e.ts<d.end AND e.event IN ('app_open','workout_started','workout_finished','meal_logged','paywall_viewed')
 UNION SELECT d.day,g.user_id,g.kind='active',g.kind IN ('workout','food') FROM dates d JOIN daily_engagement g ON g.day=d.day
 UNION SELECT d.day,g.user_id,0,1 FROM dates d JOIN daily_weight_engagement g ON g.day=d.day
), detailed AS MATERIALIZED (
 SELECT d.day,e.user_id,e.event_name='app_active' AS opened,e.event_name='food_logged' AS logged FROM dates d JOIN usage_events e ON e.occurred_at>=d.start AND e.occurred_at<d.end AND e.event_name IN ('app_active','food_logged')
 UNION SELECT d.day,e.user_id,0,e.event_name='workout_completed' FROM dates d JOIN product_events e ON e.occurred_at>=d.start AND e.occurred_at<d.end AND e.event_name IN ('workout_completed','onboarding_paywall_viewed','onboarding_started','onboarding_completed','onboarding_membership_choice')
), account_activity AS MATERIALIZED (
 SELECT d.day,u.id AS user_id,0 AS opened,0 AS logged FROM dates d JOIN users u ON u.last_active_at>=d.start AND u.last_active_at<d.end JOIN engagement_preferences p ON p.user_id=u.id AND p.allowed=1 AND p.updated_at<d.end
 UNION SELECT d.day,s.user_id,0,0 FROM dates d JOIN sessions s ON s.created_at>=d.start AND s.created_at<d.end JOIN engagement_preferences p ON p.user_id=s.user_id AND p.allowed=1 AND p.updated_at<d.end
), signals AS MATERIALIZED (
 SELECT day,user_id,opened,logged FROM reported UNION ALL SELECT day,user_id,opened,logged FROM detailed UNION ALL SELECT day,user_id,opened,logged FROM account_activity
), observed AS MATERIALIZED (
 SELECT day,user_id,MAX(opened) opened,MAX(logged) logged FROM signals GROUP BY day,user_id
)`;
// Keep headline usage separate from optional event/conversion counters.
// Some D1 versions enforce compound SELECT limits over the entire statement.
export const DAILY_SQL = `WITH ${DATES_SQL}, ${OBSERVED_SQL}
 SELECT d.day,COUNT(o.user_id) dau,COALESCE(SUM(o.opened),0) opened_users,
 COALESCE(SUM(o.logged),0) logged_users,COALESCE(SUM(o.opened=1 AND o.logged=0),0) opened_without_reported_log FROM dates d LEFT JOIN observed o ON o.day=d.day GROUP BY d.day ORDER BY d.day`;
export const DETAIL_SQL = `WITH ${DATES_SQL},
 event_daily AS (
   SELECT d.day,COUNT(DISTINCT CASE WHEN e.event='app_open' THEN e.user_id END) direct_open_users,COUNT(*) event_reports,
   SUM(e.event='workout_started') workouts_started,SUM(e.event='workout_finished') workouts_finished,
   SUM(e.event='meal_logged') meals_logged,SUM(e.event='paywall_viewed') paywall_views
   FROM dates d JOIN first_party_events e ON e.ts>=d.start AND e.ts<d.end GROUP BY d.day),
 signup_daily AS (SELECT d.day,COUNT(*) signups,SUM(u.signup_platform='ios') ios_signups FROM dates d JOIN users u ON u.created_at>=d.start AND u.created_at<d.end GROUP BY d.day),
 trial_first AS (SELECT MIN(purchased_ms) AS t FROM subscription_sales WHERE environment='Production' AND trial=1 GROUP BY original_id),
 paid_first AS (SELECT MIN(purchased_ms) AS t FROM subscription_sales WHERE environment='Production' AND trial=0 AND price_milli>0 GROUP BY original_id)
 SELECT d.day,COALESCE(s.signups,0) signups,COALESCE(s.ios_signups,0) ios_signups,
 COALESCE(e.direct_open_users,0) direct_open_users,COALESCE(e.event_reports,0) event_reports,
 COALESCE(e.workouts_started,0) workouts_started,COALESCE(e.workouts_finished,0) workouts_finished,
 COALESCE(e.meals_logged,0) meals_logged,COALESCE(e.paywall_views,0) paywall_views,
 (SELECT COUNT(*) FROM trial_first WHERE t>=unixepoch(d.start)*1000 AND t<unixepoch(d.end)*1000) trial_starts,
 (SELECT COUNT(*) FROM paid_first WHERE t>=unixepoch(d.start)*1000 AND t<unixepoch(d.end)*1000) subscriptions_started
 FROM dates d LEFT JOIN event_daily e USING(day) LEFT JOIN signup_daily s USING(day) ORDER BY d.day`;
const ACTIVITY_COUNTERS = [
 {key:'workout_users',sql:`WITH ${DATES_SQL}, counted AS (
   SELECT d.day,e.user_id FROM dates d JOIN product_events e ON e.event_name='workout_completed' AND e.occurred_at>=d.start AND e.occurred_at<d.end
   UNION SELECT d.day,g.user_id FROM dates d JOIN daily_engagement g ON g.day=d.day AND g.kind='workout'
   UNION SELECT d.day,e.user_id FROM dates d JOIN first_party_events e ON e.event='workout_finished' AND e.ts>=d.start AND e.ts<d.end
 ) SELECT d.day,COUNT(c.user_id) n FROM dates d LEFT JOIN counted c ON c.day=d.day GROUP BY d.day`},
 {key:'meal_users',sql:`WITH ${DATES_SQL}, counted AS (
   SELECT d.day,e.user_id FROM dates d JOIN usage_events e ON e.event_name='food_logged' AND e.occurred_at>=d.start AND e.occurred_at<d.end
   UNION SELECT d.day,g.user_id FROM dates d JOIN daily_engagement g ON g.day=d.day AND g.kind='food'
   UNION SELECT d.day,e.user_id FROM dates d JOIN first_party_events e ON e.event='meal_logged' AND e.ts>=d.start AND e.ts<d.end
 ) SELECT d.day,COUNT(c.user_id) n FROM dates d LEFT JOIN counted c ON c.day=d.day GROUP BY d.day`},
 {key:'paywall_users',sql:`WITH ${DATES_SQL}, counted AS (
   SELECT d.day,e.user_id FROM dates d JOIN product_events e ON e.event_name='onboarding_paywall_viewed' AND e.occurred_at>=d.start AND e.occurred_at<d.end
   UNION SELECT d.day,e.user_id FROM dates d JOIN first_party_events e ON e.event='paywall_viewed' AND e.ts>=d.start AND e.ts<d.end
 ) SELECT d.day,COUNT(c.user_id) n FROM dates d LEFT JOIN counted c ON c.day=d.day GROUP BY d.day`}
];
export const ACTIVE_SQL = `WITH ${DATES_SQL}, ${OBSERVED_SQL}
 SELECT COUNT(DISTINCT CASE WHEN day=? THEN user_id END) dau,
 COUNT(DISTINCT CASE WHEN day>=? THEN user_id END) wau,COUNT(DISTINCT user_id) mau FROM observed`;
export async function observedActive(db,end) {
  const dates=analyticsRange(30,end);
  return db.prepare(ACTIVE_SQL).bind(JSON.stringify(dates),end,shiftDay(end,-6)).first();
}
export async function observedSignalsOnDay(db,day) {
  const result=await db.prepare(`WITH ${DATES_SQL}, ${OBSERVED_SQL} SELECT user_id,opened,logged FROM observed`).bind(JSON.stringify([dateBounds(day)])).all();
  return new Map((result.results||[]).map(r=>[r.user_id,{opened:Number(r.opened),logged:Number(r.logged)}]));
}
export async function observedUsersOnDay(db,day) {
  return new Set((await observedSignalsOnDay(db,day)).keys());
}
// D1/D7/D30: same confirmed-account definition as the headline figures.
export const RETENTION_SQL = `WITH cohorts_dates AS (SELECT json_extract(value,'$.day') day,json_extract(value,'$.start') start,json_extract(value,'$.end') end FROM json_each(?)),
 ${DATES_SQL}, ${OBSERVED_SQL},
 cohorts AS (SELECT d.day,u.id FROM cohorts_dates d JOIN users u ON u.created_at>=d.start AND u.created_at<d.end),
 members AS (SELECT c.day,c.id,h1.day d1day,h1.end e1,h7.day d7day,h7.end e7,h30.day d30day,h30.end e30
 FROM cohorts c JOIN dates h1 ON h1.day=date(c.day,'+1 day') JOIN dates h7 ON h7.day=date(c.day,'+7 day') JOIN dates h30 ON h30.day=date(c.day,'+30 day'))
 SELECT day,COUNT(*) signups,
 CASE WHEN MAX(e1)<=? THEN SUM(EXISTS(SELECT 1 FROM observed a WHERE a.user_id=members.id AND a.day=d1day)) END d1,
 CASE WHEN MAX(e7)<=? THEN SUM(EXISTS(SELECT 1 FROM observed a WHERE a.user_id=members.id AND a.day=d7day)) END d7,
 CASE WHEN MAX(e30)<=? THEN SUM(EXISTS(SELECT 1 FROM observed a WHERE a.user_id=members.id AND a.day=d30day)) END d30
 FROM members GROUP BY day ORDER BY day DESC`;
// Signup cohort conversion uses only recorded workout completions, not
// backup contents or an inferred first workout. The denominator is the
// actual account-creation cohort; missing permission/history is unknown.
export const SIGNUP_WORKOUT_SQL = `WITH ${DATES_SQL}
 SELECT d.day,COUNT(u.id) cohort_signups,
 COALESCE(SUM(CASE WHEN u.id IS NOT NULL AND (
 EXISTS(SELECT 1 FROM first_party_events e WHERE e.user_id=u.id AND e.event='workout_finished' AND e.ts>=u.created_at AND e.ts<?)
 OR EXISTS(SELECT 1 FROM product_events e WHERE e.user_id=u.id AND e.event_name='workout_completed' AND e.occurred_at>=u.created_at AND e.occurred_at<?)
 OR EXISTS(SELECT 1 FROM daily_engagement g WHERE g.user_id=u.id AND g.kind='workout' AND g.day>=d.day AND g.day<=?)
 ) THEN 1 ELSE 0 END),0) first_workout_signups
 FROM dates d LEFT JOIN users u ON u.created_at>=d.start AND u.created_at<d.end
 GROUP BY d.day ORDER BY d.day`;
export async function firstPartyReport(db,{days=30,end=localKey(Date.now()),now=Date.now()}={}) {
  const today=localKey(now);
  if(end>today)end=today;
  const dates=analyticsRange(days,end), last=dates.at(-1), first=dates[0];
  const rangeJson=JSON.stringify(dates);
  // Include a full 30-day horizon even for a 90-day selected range.
  const horizons=JSON.stringify(Array.from({length:dates.length+30},(_,i)=>dateBounds(shiftDay(first.day,i+1))));
  const complete=now===undefined?new Date().toISOString():new Date(now).toISOString();
  // Core report must succeed; optional counters may independently report
  // unavailable instead of suppressing active-user metrics.
  const [daily,active]=await Promise.all([db.prepare(DAILY_SQL).bind(rangeJson).all(),observedActive(db,last.day)]);
  const [details,retention,coverage,conversion,...counters]=await Promise.allSettled([
    db.prepare(DETAIL_SQL).bind(rangeJson).all(),
    db.prepare(RETENTION_SQL).bind(rangeJson,horizons,complete,complete,complete).all(),
    db.prepare(`SELECT COUNT(*) AS ios_accounts,SUM(CASE WHEN p.allowed=1 AND p.action_flags=1 THEN 1 ELSE 0 END) AS open_enabled,
      SUM(CASE WHEN p.allowed=1 AND p.action_flags=1 AND p.events_v1=1 THEN 1 ELSE 0 END) AS event_enabled,
      SUM(CASE WHEN p.allowed=0 THEN 1 ELSE 0 END) AS declined FROM users u LEFT JOIN engagement_preferences p ON p.user_id=u.id WHERE u.signup_platform='ios'`).first(),
    db.prepare(SIGNUP_WORKOUT_SQL).bind(rangeJson,last.end,last.end,last.day).all(),
    ...ACTIVITY_COUNTERS.map(({sql})=>db.prepare(sql).bind(rangeJson).all())
  ]);
  const dayRows=new Map((daily.results||[]).map(r=>[r.day,{...r,observed_dau:r.dau}]));
  const warnings=[];
  const merge=(result,key)=>{
    if(result.status==='rejected'){warnings.push(key||'event counts');return;}
    for(const row of result.value?.results||[]){
      const target=dayRows.get(row.day);if(!target)continue;
      if(key)target[key]=row.n;else Object.assign(target,row);
    }
  };
  merge(details,null);merge(conversion,null);counters.forEach((result,i)=>merge(result,ACTIVITY_COUNTERS[i].key));
  if(retention.status==='rejected')warnings.push('retention');
  if(coverage.status==='rejected')warnings.push('coverage');
  if(warnings.length)console.warn('First-party optional reports unavailable: '+warnings.join(', '));
  return {definition:'confirmed_account_activity_v2',timeZone:'America/Halifax',start:first.day,end:last.day,days:dates.length,daily:[...dayRows.values()],active:active||{},retention:retention.status==='fulfilled'?retention.value.results||[]:[],coverage:coverage.status==='fulfilled'?coverage.value||{}:{},warnings};
}

