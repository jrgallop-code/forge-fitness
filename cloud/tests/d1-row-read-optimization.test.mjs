import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
const src=readFileSync(new URL('../src/program-reviews.js',import.meta.url),'utf8');
const sql=src.match(/db\.prepare\(`(WITH requested[\s\S]*?GROUP BY program_id)`\)/)[1];
const migration=readFileSync(new URL('../migrations/20261222_d1_row_read_optimization.sql',import.meta.url),'utf8');
const old=`WITH requested AS (
     SELECT json_extract(value,'$.id') AS id,json_extract(value,'$.name') AS name FROM json_each(?)
   ), events AS (
     SELECT user_id,json_extract(metadata_json,'$.sourceTemplateId') AS template_id,
       json_extract(metadata_json,'$.planId') AS plan_id,
       lower(trim(json_extract(metadata_json,'$.planName'))) AS plan_name,
       json_extract(metadata_json,'$.workoutSource') AS source
     FROM product_events WHERE event_name='workout_completed' AND json_valid(metadata_json)
   )
   SELECT r.id AS program_id,COUNT(DISTINCT e.user_id) AS users
   FROM requested r JOIN events e ON
     (e.template_id=r.id OR (coalesce(e.template_id,'')='' AND (e.plan_id=r.id OR (coalesce(e.source,'') IN ('','legacy_unknown','template_library') AND r.name<>'' AND e.plan_name=r.name))))
   WHERE coalesce(e.source,'') NOT IN ('one_off','manual_builder','coach_builder','imported_routine')
   GROUP BY r.id`;
function setup(){
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE product_events(user_id TEXT,event_name TEXT,metadata_json TEXT,occurred_at TEXT);
 CREATE TABLE usage_events(user_id TEXT,event_name TEXT,occurred_at TEXT);
 CREATE TABLE external_food_barcode_cache(updated_at TEXT,expires_at TEXT,food_json TEXT);
 CREATE INDEX product_events_name_time_idx ON product_events(event_name,occurred_at);
 CREATE INDEX external_food_expiry ON external_food_barcode_cache(expires_at);`);
 const insert=db.prepare('INSERT INTO product_events VALUES(?,?,?,?)');
 const add=(u,m,event='workout_completed')=>insert.run(u,event,typeof m==='string'?m:JSON.stringify(m),'2026-12-20');
 for(let i=0;i<5000;i++) add('unrelated'+i,{sourceTemplateId:'other-'+i,planName:'Other',workoutSource:'template_library'});
 add('a',{sourceTemplateId:'chest',planId:'back',planName:'Back',workoutSource:'template_library'});
 add('a',{planId:'chest',planName:' Chest ',workoutSource:'legacy_unknown'});
 add('b',{planId:'chest',planName:'Back',workoutSource:'custom'});
 add('c',{planName:' Chest '}); add('c',{planId:'chest',planName:'Chest'});
 add('d',{sourceTemplateId:'chest',workoutSource:'one_off'});
 add('e',{planId:'chest',workoutSource:'manual_builder'});
 add('f',{planName:'Chest',workoutSource:'imported_routine'});
 add('g',{sourceTemplateId:'other',planId:'chest',planName:'Chest'});
 add('h',{planName:'Chest'},'onboarding_completed');
 add('i','invalid json'); add('j',{sourceTemplateId:'',planName:'Shared',workoutSource:'template_library'});
 db.exec(migration);
 return db;
}
const requested=JSON.stringify([{id:'chest',name:'chest'},{id:'back',name:'back'},{id:'one',name:'shared'},{id:'two',name:'shared'},{id:'missing',name:''}]);
test('participation preserves unique counts, legacy matching and exclusions',()=>{
 const db=setup();
 assert.deepEqual(db.prepare(sql).all(requested),db.prepare(old).all(requested));
 assert.deepEqual(db.prepare(sql).all(requested).map(x=>[x.program_id,x.users]),[['chest',3],['one',1],['two',1]]);
});
test('program matching seeks each partial index and never scans product_events',()=>{
 const db=setup(), plan=db.prepare('EXPLAIN QUERY PLAN '+sql).all(requested).map(x=>x.detail).join('\n');
 for(const index of ['product_events_program_template_idx','product_events_program_plan_idx','product_events_program_name_idx']) assert.match(plan,new RegExp('SEARCH.*'+index));
 assert.doesNotMatch(plan,/SCAN e(?:\s|$)/);
});
test('food cache keeps newest unexpired 200 records without temp sort',()=>{
 const db=setup(),insert=db.prepare('INSERT INTO external_food_barcode_cache VALUES(?,?,?)');
 for(let i=0;i<1000;i++)insert.run(String(i).padStart(4,'0'),i%4?'9999':'0000',String(i));
 const old='SELECT food_json FROM external_food_barcode_cache WHERE expires_at > ? ORDER BY updated_at DESC LIMIT 200';
 const current='SELECT food_json FROM external_food_barcode_cache INDEXED BY external_food_cache_recent_idx WHERE expires_at > ? ORDER BY updated_at DESC LIMIT 200';
 assert.deepEqual(db.prepare(current).all('2026'),db.prepare(old).all('2026'));
 assert.doesNotMatch(db.prepare('EXPLAIN QUERY PLAN '+current).all('2026').map(x=>x.detail).join('\n'),/TEMP B-TREE/);
});

test('admin overview user totals retain exact values (including empty account table)',()=>{
 const db=setup();
 db.exec(`CREATE TABLE users(email TEXT,created_at TEXT,signup_platform TEXT,last_active_at TEXT);
 CREATE TABLE email_campaign_clicks(campaign_key TEXT);
 INSERT INTO users VALUES ('a@privaterelay.appleid.com','2026-12-22','ios','2026-12-22'),('','2026-12-21','pwa',NULL),(NULL,'2026-12-22',NULL,'2026-12-22'),('b@example.com','2026-12-22','pwa','2026-12-22');`);
 const prior=`SELECT (SELECT COUNT(*) FROM users) AS total_users,
            (SELECT COUNT(*) FROM users WHERE email IS NOT NULL AND trim(email) <> '') AS registered_email_users,
            (SELECT COUNT(*) FROM users WHERE lower(email) LIKE '%@privaterelay.appleid.com') AS apple_private_relay_users,
            (SELECT COUNT(*) FROM email_campaign_clicks WHERE campaign_key = 'ios_launch_2026_09') AS ios_launch_app_store_clicks,
            (SELECT COUNT(*) FROM users WHERE created_at >= ?) AS new_users,
            (SELECT COUNT(*) FROM users WHERE created_at >= ? AND created_at < ?) AS new_users_today,
            (SELECT COUNT(*) FROM users WHERE created_at >= ? AND created_at < ? AND signup_platform = 'ios') AS new_users_ios_today,
            (SELECT COUNT(*) FROM users WHERE created_at >= ? AND created_at < ? AND signup_platform = 'pwa') AS new_users_pwa_today,
            (SELECT COUNT(*) FROM users WHERE created_at >= ? AND created_at < ? AND (signup_platform IS NULL OR signup_platform NOT IN ('ios', 'pwa'))) AS new_users_unknown_today,
            (SELECT COUNT(*) FROM users WHERE last_active_at >= ?) AS active_users,
            (SELECT COUNT(*) FROM users WHERE last_active_at >= ? AND last_active_at < ?) AS users_today,
            (SELECT COUNT(*) FROM (
                SELECT user_id FROM usage_events
                WHERE event_name = 'food_logged' AND occurred_at >= ? AND occurred_at < ?
                UNION
                SELECT user_id FROM product_events
                WHERE event_name = 'workout_completed' AND occurred_at >= ? AND occurred_at < ?
            )) AS engaged_users_today,
            (SELECT COUNT(*) FROM usage_events WHERE event_name = 'food_logged' AND occurred_at >= ?) AS foods_logged,
            (SELECT COUNT(DISTINCT user_id) FROM usage_events WHERE event_name = 'food_logged' AND occurred_at >= ?) AS food_log_users,
            (SELECT COUNT(*) FROM product_events WHERE event_name = 'workout_completed' AND occurred_at >= ?) AS workouts,
            (SELECT COUNT(DISTINCT user_id) FROM product_events WHERE event_name = 'workout_completed' AND occurred_at >= ?) AS workout_users,
            (SELECT COUNT(*) FROM product_events WHERE event_name = 'onboarding_completed' AND occurred_at >= ?) AS onboarding_completions`,current=`SELECT COUNT(*) AS total_users,
            COUNT(CASE WHEN email IS NOT NULL AND trim(email) <> '' THEN 1 END) AS registered_email_users,
            COUNT(CASE WHEN lower(email) LIKE '%@privaterelay.appleid.com' THEN 1 END) AS apple_private_relay_users,
            (SELECT COUNT(*) FROM email_campaign_clicks WHERE campaign_key = 'ios_launch_2026_09') AS ios_launch_app_store_clicks,
            COUNT(CASE WHEN created_at >= ? THEN 1 END) AS new_users,
            COUNT(CASE WHEN created_at >= ? AND created_at < ? THEN 1 END) AS new_users_today,
            COUNT(CASE WHEN created_at >= ? AND created_at < ? AND signup_platform = 'ios' THEN 1 END) AS new_users_ios_today,
            COUNT(CASE WHEN created_at >= ? AND created_at < ? AND signup_platform = 'pwa' THEN 1 END) AS new_users_pwa_today,
            COUNT(CASE WHEN created_at >= ? AND created_at < ? AND (signup_platform IS NULL OR signup_platform NOT IN ('ios', 'pwa')) THEN 1 END) AS new_users_unknown_today,
            COUNT(CASE WHEN last_active_at >= ? THEN 1 END) AS active_users,
            COUNT(CASE WHEN last_active_at >= ? AND last_active_at < ? THEN 1 END) AS users_today,
            (SELECT COUNT(*) FROM (
                SELECT user_id FROM usage_events
                WHERE event_name = 'food_logged' AND occurred_at >= ? AND occurred_at < ?
                UNION
                SELECT user_id FROM product_events
                WHERE event_name = 'workout_completed' AND occurred_at >= ? AND occurred_at < ?
            )) AS engaged_users_today,
            (SELECT COUNT(*) FROM usage_events WHERE event_name = 'food_logged' AND occurred_at >= ?) AS foods_logged,
            (SELECT COUNT(DISTINCT user_id) FROM usage_events WHERE event_name = 'food_logged' AND occurred_at >= ?) AS food_log_users,
            (SELECT COUNT(*) FROM product_events WHERE event_name = 'workout_completed' AND occurred_at >= ?) AS workouts,
            (SELECT COUNT(DISTINCT user_id) FROM product_events WHERE event_name = 'workout_completed' AND occurred_at >= ?) AS workout_users,
            (SELECT COUNT(*) FROM product_events WHERE event_name = 'onboarding_completed' AND occurred_at >= ?) AS onboarding_completions
            FROM users`;
 const count=(prior.match(/\?/g)||[]).length;
 const args=Array.from({length:count},(_,i)=>i%3===0?'2026-12-21':'2026-12-23');
 assert.deepEqual(db.prepare(current).get(...args),db.prepare(prior).get(...args));
 db.exec('DELETE FROM users');
 assert.deepEqual(db.prepare(current).get(...args),db.prepare(prior).get(...args));
});
