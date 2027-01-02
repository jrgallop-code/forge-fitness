import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const worker=read("src/index.js"),migration=read("migrations/20261228_z_basic_activity_scope.sql");
test("migration retains prior opt-outs and does not expand prior grants",()=>{
 const db=new DatabaseSync(":memory:");
 db.exec("CREATE TABLE engagement_preferences(user_id TEXT PRIMARY KEY,allowed INTEGER,updated_at TEXT);CREATE TABLE daily_engagement(user_id TEXT,day TEXT,kind TEXT,PRIMARY KEY(user_id,day,kind));INSERT INTO engagement_preferences VALUES('yes',1,'old'),('no',0,'old');INSERT INTO daily_engagement VALUES('yes','2026-12-27','active');");
 db.exec(migration);assert.deepEqual(db.prepare("SELECT allowed,action_flags FROM engagement_preferences ORDER BY allowed").all().map(r=>[r.allowed,r.action_flags]),[[0,0],[1,0]]);
 assert.equal(db.prepare("SELECT first_seen_at FROM daily_engagement").get().first_seen_at,null);
 const upsert=worker.match(/INSERT INTO daily_engagement\(user_id,day,kind,first_seen_at,last_seen_at\)[\s\S]*?daily_engagement\.last_seen_at IS NULL/)[0];
 const put=db.prepare(upsert);put.run("yes","2026-12-28","active","2026-12-28T12:00:00Z","2026-12-28T12:00:00Z");put.run("yes","2026-12-28","active","2026-12-28T12:15:00Z");put.run("yes","2026-12-28","active","2026-12-28T12:45:00Z","2026-12-28T12:45:00Z");
 const row=db.prepare("SELECT first_seen_at,last_seen_at FROM daily_engagement WHERE day='2026-12-28'").get();assert.equal(row.first_seen_at,"2026-12-28T12:00:00Z");assert.equal(row.last_seen_at,"2026-12-28T12:00:00Z");
});
test("basic endpoint enforces separate action scope and uses allowlisted funnel labels",()=>{
 const v=worker.slice(worker.indexOf('if (url.pathname === "/v1/engagement"'),worker.indexOf('if (url.pathname === "/v1/admin/daily-activity"'));
 assert.match(v,/Number\(preference\?\.allowed\)!==1/);
 assert.match(v,/Number\(preference\?\.action_flags\)!==1/);
 assert.match(v,/kind==="onboarding_membership_choice"/);
 assert.match(v,/stage\?\{stage\}:\{\}/);
 assert.doesNotMatch(v,/body\.metadata/);
});

test("legacy analytics routes check account choices and detailed grant",()=>{
 for(const route of ["/v1/activity","/v1/acquisition","/v1/events"]){
  const a=worker.indexOf('if (url.pathname === "'+route+'"'),b=worker.indexOf('\n    }',a);const block=worker.slice(a,b);
  assert.match(block,/analyticsPreference/);assert.match(block,/allowed\)\!==1|allowed\)!==1/);if(route!="/v1/activity")assert.match(block,/detailed_allowed/);
 }
});
