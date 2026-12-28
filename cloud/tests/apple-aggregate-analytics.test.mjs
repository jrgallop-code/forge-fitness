import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {aggregateSegments,reportKind,upsert,parseTSV} from "../../scripts/import-apple-analytics.mjs";
import {summarizeOnboarding} from "../src/onboarding-metrics.js";
const migration=readFileSync(new URL("../migrations/20261229_apple_aggregate_analytics.sql",import.meta.url),"utf8");
const worker=readFileSync(new URL("../src/index.js",import.meta.url),"utf8");
function db(){const d=new DatabaseSync(":memory:");d.exec("CREATE TABLE subscription_sales(environment TEXT,purchased_ms INTEGER);");d.exec(migration);return d;}
const sessionHeader="Date\tApp Apple Identifier\tSessions\tTotal Session Duration\tUnique Devices\n";
test("Apple partitions aggregate only standard count fields, without retaining download dimensions",()=>{
 const rows=aggregateSegments("sessions",[sessionHeader+"2026-12-25\t6810024008\t5\t200\t3\n",sessionHeader+"2026-12-25\t6810024008\t2\t90\t2\n"]);
 assert.deepEqual(rows.get("2026-12-25"),{sessions:7,durationSeconds:290,deviceRowSum:5,rows:2});
 assert.equal(reportKind("App Sessions Standard"),"sessions");
 assert.equal(reportKind("App Sessions Detailed"),null);assert.equal(reportKind("App Sessions Context"),null);
 assert.throws(()=>aggregateSegments("sessions",[sessionHeader+"2026-12-25\t9876\t5\t200\t3\n"]),/mismatch/);
 assert.deepEqual(parseTSV('x\ty\n"a\tb"\t"c""d"\r\n'),[["x","y"],["a\tb",'c"d']]);
});
test("newer processing dates replace entire date partitions; duplicate runs do not inflate metrics",()=>{
 const d=db(),date="2026-12-25";
 d.exec(upsert("sessions","DAILY",date,"2026-12-26",{sessions:10}));
 d.exec(upsert("sessions","DAILY",date,"2026-12-27",{sessions:12}));
 d.exec(upsert("sessions","DAILY",date,"2026-12-26",{sessions:10}));
 d.exec(upsert("sessions","DAILY",date,"2026-12-27",{sessions:12}));
 assert.equal(JSON.parse(d.prepare("SELECT metrics_json FROM apple_aggregate_analytics").get().metrics_json).sessions,12);
 assert.equal(d.prepare("SELECT COUNT(*) AS n FROM apple_aggregate_analytics").get().n,1);
});
test("install or delete suppression remains unknown rather than zero",()=>{
 const rows=aggregateSegments("installs",["Date\tApp Apple Identifier\tEvent\tCounts\n2026-12-25\t6810024008\tInstall\t10\n"]);
 assert.deepEqual(rows.get("2026-12-25"),{installs:10,deletions:null});
});
test("backup reliability stores only day and aggregate outcomes, with no identity",()=>{
 const d=db();const src=worker.slice(worker.indexOf("async function recordBackupOutcome"),worker.indexOf("async function getAggregateBusinessMetrics"));
 assert.doesNotMatch(src,/userId|payload|token/);
 const fn=new Function(src+"\nreturn recordBackupOutcome")();const adapter={prepare:sql=>({bind:(...args)=>({run:async()=>d.prepare(sql).run(...args)})})};
 return Promise.all([200,201,409,413,500].map(s=>fn(adapter,"2026-12-28",s))).then(()=>assert.deepEqual({...d.prepare("SELECT * FROM backup_service_daily").get()},{day:"2026-12-28",successful:2,conflicts:1,rejected:1,failed:1}));
});
test("consented basic days contribute to day-30 retention and first workout, without detailed metrics",()=>{
 const metrics=summarizeOnboarding({events:[{user_id:"x",event_name:"onboarding_completed",event_key:"onboarding-v3",occurred_at:"2026-11-01T10:00:00Z"}],reportedDays:[{user_id:"x",day:"2026-11-01",workout_at:"2026-11-01T12:00:00Z"},{user_id:"x",day:"2026-12-01"}],dateKey:x=>x.slice(0,10),today:"2026-12-02"}).metrics;
 assert.equal(metrics.day30Eligible,1);assert.equal(metrics.day30Returned,1);assert.equal(metrics.firstWorkout,1);
});
