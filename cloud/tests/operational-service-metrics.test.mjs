import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
const worker=readFileSync(new URL("../src/index.js",import.meta.url),"utf8");
const helper=worker.slice(worker.indexOf("async function getOperationalServiceSummary"),worker.indexOf("async function getAdminAnalytics"));
const sql=helper.match(/db\.prepare\(\x60([\s\S]*?)\x60\)/)[1];
test("service metrics count unique recorded sign-ins and latest backups without reading fitness content",()=>{
 const db=new DatabaseSync(":memory:");
 db.exec(`CREATE TABLE sessions(user_id TEXT,created_at TEXT);CREATE TABLE backups(user_id TEXT PRIMARY KEY,updated_at TEXT);
 INSERT INTO sessions VALUES('a','2026-12-28T13:00:00Z'),('a','2026-12-28T14:00:00Z'),('b','2026-12-25T12:00:00Z'),('c','2026-12-01T12:00:00Z'),('future','2026-12-29T15:00:00Z');
 INSERT INTO backups VALUES('a','2026-12-28T13:00:00Z'),('d','2026-12-28T14:00:00Z'),('b','2026-12-25T12:00:00Z'),('c','2026-12-01T12:00:00Z'),('future','2026-12-29T15:00:00Z');`);
 db.exec(readFileSync(new URL("../migrations/20261228_zz_operational_service_metrics.sql",import.meta.url),"utf8"));
 const start="2026-12-28T04:00:00Z",end="2026-12-29T04:00:00Z",since="2026-12-21T13:00:00Z";
 assert.deepEqual({...db.prepare(sql).get(since,end,since,end,start,start,start)},{accounts_signed_in_today:1,accounts_signed_in_7d:2,accounts_backed_up_today:2,accounts_backed_up_7d:3,accounts_service_today:2,accounts_service_7d:3});
 const plan=db.prepare("EXPLAIN QUERY PLAN "+sql).all(since,end,since,end,start,start,start).map(r=>r.detail).join("\n");
 assert.match(plan,/sessions_created_account_idx/);assert.match(plan,/backups_updated_idx/);
 assert.doesNotMatch(sql,/payload|usage_events|product_events|engagement|\bINSERT\b|\bUPDATE\b/i);
 // The backup count and sign-in count overlap for account a. Do not add totals.
 assert.equal(db.prepare(sql).get(since,end,since,end,start,start,start).accounts_service_today,2);
});
test("operational counts are independent, not merged into the active-user analytics totals",()=>{
 assert.match(worker,/getOperationalServiceSummary\(env\.DB, today, activeSince\)/);
 assert.match(worker,/operationalService,\s*businessMetrics,\s*daily:/);
 const totals=worker.match(/const localTotals = \{[^\n]+/)[0];
 assert.doesNotMatch(totals,/operationalService/);
});
