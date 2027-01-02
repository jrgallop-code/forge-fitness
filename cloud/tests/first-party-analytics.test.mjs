import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {ingestFirstPartyEvents, firstPartyReport, dateBounds, validateEvent, observedActive, observedUsersOnDay, observedSignalsOnDay} from '../src/first-party-analytics.js';
const NOW=Date.parse('2026-12-30T20:00:00Z');
const stamp=(day,h=14)=>day+'T'+String(h).padStart(2,'0')+':00:00.000Z';
let serial=0;
const id=()=> '00000000-0000-4000-8000-'+String(++serial).padStart(12,'0');
const event=(user,event,ts)=>({id:id(),user_id:user,event,ts,app_version:'1.0.13',platform:'ios'});
function setup(){
  const sql=new DatabaseSync(':memory:');
  sql.exec(`PRAGMA foreign_keys=ON;CREATE TABLE users(id TEXT PRIMARY KEY,created_at TEXT,signup_platform TEXT);
  CREATE TABLE engagement_preferences(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,allowed INTEGER,action_flags INTEGER,updated_at TEXT);
  CREATE TABLE daily_engagement(user_id TEXT,day TEXT,kind TEXT);
  CREATE TABLE daily_weight_engagement(user_id TEXT,day TEXT);
  CREATE TABLE usage_events(user_id TEXT,event_name TEXT,occurred_at TEXT);
  CREATE TABLE product_events(user_id TEXT,event_name TEXT,occurred_at TEXT);
  CREATE TABLE sessions(user_id TEXT,created_at TEXT);
  CREATE TABLE subscription_sales(environment TEXT,original_id TEXT,purchased_ms INTEGER,trial INTEGER,price_milli INTEGER);
  INSERT INTO users VALUES('a','2026-11-29T14:00:00.000Z','ios'),('b','2026-12-23T14:00:00.000Z','ios'),('c','2026-12-29T14:00:00.000Z','ios'),('no','2026-12-29T14:00:00.000Z','ios');
  INSERT INTO engagement_preferences VALUES('a',1,1,'old'),('b',1,1,'old'),('c',1,0,'old'),('no',0,0,'old');`);
  sql.exec('ALTER TABLE users ADD COLUMN last_active_at TEXT;');
  sql.exec(readFileSync(new URL('../migrations/20261230_first_party_events.sql',import.meta.url),'utf8'));
  sql.exec(readFileSync(new URL('../migrations/20261230_z_observed_activity_indexes.sql',import.meta.url),'utf8'));
  sql.exec("UPDATE engagement_preferences SET events_v1=1 WHERE user_id='a';");
  const db={prepare(statement){return {async first(){return sql.prepare(statement).get();},bind(...args){return {async first(){return sql.prepare(statement).get(...args);},async all(){return {results:sql.prepare(statement).all(...args)};},async run(){return sql.prepare(statement).run(...args);}};}};},async batch(statements){for(const s of statements)await s.run();}};
  return {db,sql};
}
test('authenticated account, exact allowlist, retry dedupe, once per Atlantic calendar day app-open window, legacy preference scope',async()=>{
  const {db,sql}=setup();
  const begin=event('a','app_open',stamp('2026-12-30'));
  assert.equal((await ingestFirstPartyEvents(db,'a',begin,NOW)).status,200);
  assert.equal((await ingestFirstPartyEvents(db,'a',begin,NOW)).status,200);
  await ingestFirstPartyEvents(db,'a',event('a','app_open','2026-12-30T14:15:00.000Z'),NOW);
  await ingestFirstPartyEvents(db,'a',event('a','app_open','2026-12-30T14:30:00.000Z'),NOW);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM first_party_events WHERE event='app_open'").get().n,1);
  assert.equal((await ingestFirstPartyEvents(db,'b',event('b','app_open',stamp('2026-12-30')),NOW)).status,200);
  assert.equal((await ingestFirstPartyEvents(db,'b',event('b','meal_logged',stamp('2026-12-30')),NOW)).status,403);
  assert.equal((await ingestFirstPartyEvents(db,'no',event('no','app_open',stamp('2026-12-30')),NOW)).status,403);
  assert.equal((await ingestFirstPartyEvents(db,'c',event('c','app_open',stamp('2026-12-30')),NOW)).status,403);
  assert.equal((await ingestFirstPartyEvents(db,'b',begin,NOW)).status,400);
  assert.equal(validateEvent({...event('a','meal_logged',stamp('2026-12-30')),food:'secret'},'a',NOW),null);
  assert.equal(validateEvent(event('a','trial_started',stamp('2026-12-30')),'a',NOW),null);
  sql.exec("DELETE FROM users WHERE id='a'");
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM first_party_events WHERE user_id='a'").get().n,0);
});
test('seeded report distinct DAU/WAU/MAU, action counts, verified trials/paid and exact cohorts',async()=>{
  const {db,sql}=setup();
  const data=[event('a','app_open',stamp('2026-12-06')),event('a','app_open',stamp('2026-12-29')),event('a','app_open',stamp('2026-12-30')),event('a','workout_started',stamp('2026-12-30')),event('a','workout_finished',stamp('2026-12-30')),event('a','meal_logged',stamp('2026-12-30')),event('a','paywall_viewed',stamp('2026-12-30'))];
  await ingestFirstPartyEvents(db,'a',{events:data},NOW);
  await ingestFirstPartyEvents(db,'b',event('b','app_open',stamp('2026-12-30')),NOW);
  sql.exec("INSERT INTO daily_engagement VALUES('a','2026-12-30','active'),('c','2026-12-30','active');");
  const txn=sql.prepare('INSERT INTO subscription_sales VALUES(?,?,?,?,?)');
  txn.run('Production','one',Date.parse(stamp('2026-12-29')),1,0);
  txn.run('Production','one',Date.parse(stamp('2026-12-30')),0,7990);
  txn.run('Sandbox','two',Date.parse(stamp('2026-12-30')),0,7990);
  txn.run('Production','promo',Date.parse(stamp('2026-12-30')),0,0);
  const r=await firstPartyReport(db,{days:30,now:NOW,end:'2026-12-30'});
  assert.deepEqual({...r.active},{dau:3,wau:3,mau:3});
  const last=r.daily.at(-1);assert.equal(r.daily.find(x=>x.day==='2026-11-29'),undefined);assert.equal(r.daily.find(x=>x.day==='2026-12-23').first_workout_signups,0);assert.equal(last.day,'2026-12-30');assert.equal(last.dau,3);assert.equal(last.observed_dau,3);assert.equal(last.direct_open_users,2);assert.equal(last.opened_users,3);assert.equal(last.logged_users,1);assert.equal(last.opened_without_reported_log,2);assert.equal(last.workouts_started,1);assert.equal(last.workouts_finished,1);assert.equal(last.meals_logged,1);assert.equal(last.paywall_views,1);assert.equal(last.subscriptions_started,1);
  assert.equal(r.daily.at(-2).trial_starts,1);
  const b=r.retention.find(x=>x.day==='2026-12-23');assert.equal(b.d1,0);assert.equal(b.d7,null);assert.equal(b.d30,null);
  const c=r.retention.find(x=>x.day==='2026-12-29');assert.equal(c.d1,null);
  const r2=await firstPartyReport(db,{days:60,now:NOW,end:'2026-12-30'});
  const a=r2.retention.find(x=>x.day==='2026-11-29');assert.equal(a.d7,1);assert.equal(a.d30,1);
});
test('Halifax local bounds use historical DST, including 23/25 hour days',()=>{
  const spring=dateBounds('2026-03-08'),fall=dateBounds('2026-11-01');
  assert.equal(Date.parse(spring.end)-Date.parse(spring.start),23*3600000);
  assert.equal(Date.parse(fall.end)-Date.parse(fall.start),25*3600000);
});

test('historical users on every platform count before the new build, without duplicate days or periods',async()=>{
 const {db,sql}=setup();
 const user=sql.prepare('INSERT INTO users(id,created_at,signup_platform,last_active_at) VALUES(?,?,?,?)');
 for (let i=1;i<=10;i++)user.run('legacy'+i,stamp('2026-11-29'),i%2?'pwa':'ios',i===1?stamp('2026-12-30'):null);
 user.run('month-only',stamp('2026-11-29'),'pwa',null);
 user.run('week-only',stamp('2026-11-29'),'ios',null);
 user.run('no-observation',stamp('2026-12-30'),'ios',null);
 user.run('declined-signin',stamp('2026-12-29'),'ios',stamp('2026-12-30'));
 const pref=sql.prepare('INSERT INTO engagement_preferences(user_id,allowed,action_flags,updated_at) VALUES(?,?,?,?)');
 for(let i=1;i<=10;i++)pref.run('legacy'+i,1,1,stamp('2026-11-29'));
 pref.run('declined-signin',0,0,stamp('2026-12-29'));
 const daily=sql.prepare('INSERT INTO daily_engagement VALUES(?,?,?)');
 daily.run('legacy1','2026-12-30','active');daily.run('legacy2','2026-12-30','active');daily.run('legacy3','2026-12-30','food');
 daily.run('legacy2','2026-12-29','active');daily.run('week-only','2026-12-25','active');daily.run('month-only','2026-12-02','active');
 sql.exec("INSERT INTO daily_weight_engagement VALUES('legacy4','2026-12-30')");
 const use=sql.prepare('INSERT INTO usage_events VALUES(?,?,?)');
 use.run('legacy5','app_active',stamp('2026-12-30'));use.run('legacy6','food_logged',stamp('2026-12-30'));use.run('legacy1','food_logged',stamp('2026-12-30'));
 const product=sql.prepare('INSERT INTO product_events VALUES(?,?,?)');
 product.run('legacy7','workout_completed',stamp('2026-12-30'));product.run('legacy8','onboarding_paywall_viewed',stamp('2026-12-30'));product.run('legacy3','workout_completed',stamp('2026-12-30'));
 const session=sql.prepare('INSERT INTO sessions VALUES(?,?)');
 session.run('declined-signin',stamp('2026-12-30'));session.run('legacy9',stamp('2026-12-30'));session.run('legacy10',stamp('2026-12-30'));session.run('legacy1',stamp('2026-12-30'));
 const r=await firstPartyReport(db,{days:7,now:NOW,end:'2026-12-30'});
 assert.equal(r.definition,'confirmed_account_activity_v2');
 assert.deepEqual({...r.active},{dau:10,wau:11,mau:12});
 assert.equal(r.daily.at(-1).dau,10);
 assert.equal(r.daily.at(-1).direct_open_users,0);
 assert.equal(r.daily.at(-1).opened_users,3);
 assert.equal(r.daily.at(-1).logged_users,5);
 assert.equal(r.daily.at(-1).opened_without_reported_log,2);
 const signals=await observedSignalsOnDay(db,'2026-12-30');
 assert.deepEqual(signals.get('legacy1'),{opened:1,logged:1});
 assert.deepEqual(signals.get('legacy2'),{opened:1,logged:0});
 assert.deepEqual(signals.get('legacy9'),{opened:0,logged:0});
 assert.equal(signals.has('no-observation'),false);assert.equal(signals.has('declined-signin'),false);
 assert.equal(r.daily.at(-1).event_reports,0);
 assert.equal(r.daily.at(-1).workout_users,2);
 assert.equal(r.daily.at(-1).meal_users,3);
 assert.equal(r.daily.at(-1).paywall_users,1);
 assert.deepEqual({...await observedActive(db,'2026-12-30')},{dau:10,wau:11,mau:12});
 assert.equal((await observedUsersOnDay(db,'2026-12-30')).size,10);
 const historical=await firstPartyReport(db,{days:30,now:NOW,end:'2026-12-29'});
 assert.equal(historical.daily.at(-1).dau,1);
 assert.equal(historical.active.dau,1);
 assert.equal(historical.active.mau,3);
 assert.ok(![...await observedUsersOnDay(db,'2026-12-30')].includes('no-observation'));
});

test('signup cohort counts each first observed workout once, across sources and signup dates',async()=>{
 const {db,sql}=setup();
 sql.exec("INSERT INTO product_events VALUES('b','workout_completed','2026-12-26T14:00:00.000Z'),('b','workout_completed','2026-12-27T14:00:00.000Z'); INSERT INTO daily_engagement VALUES('b','2026-12-26','workout'),('c','2026-12-30','workout');");
 const r=await firstPartyReport(db,{days:30,now:NOW,end:'2026-12-30'});
 assert.equal(r.daily.find(x=>x.day==='2026-12-23').cohort_signups,1);
 assert.equal(r.daily.find(x=>x.day==='2026-12-23').first_workout_signups,1);
 assert.equal(r.daily.find(x=>x.day==='2026-12-29').cohort_signups,2);
 assert.equal(r.daily.find(x=>x.day==='2026-12-29').first_workout_signups,1);
});



test("additional owner analytics uses the imported daily activity helper",()=>{
 const worker=readFileSync(new URL("../src/index.js",import.meta.url),"utf8");
 assert.match(worker,/import\s*\{[^}]*observedSignalsOnDay[^}]*\}\s*from\s*["\']\.\/first-party-analytics\.js["\']/);
 assert.match(worker,/const selectedConfirmed=await observedSignalsOnDay\(env\.DB,selectedDay\.date\)/);
 assert.match(worker,/activeUsers: selectedConfirmed\.size/);
});
