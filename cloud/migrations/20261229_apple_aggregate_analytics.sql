-- Apple reports contain aggregate counts only; never retain report dimensions or raw files.
CREATE TABLE IF NOT EXISTS apple_aggregate_analytics (
 report TEXT NOT NULL CHECK(report IN ('sessions','installs','optin')),
 granularity TEXT NOT NULL CHECK(granularity IN ('DAILY','WEEKLY','MONTHLY')),
 day TEXT NOT NULL,
 processing_day TEXT NOT NULL,
 metrics_json TEXT NOT NULL,
 PRIMARY KEY(report,granularity,day)
);
CREATE INDEX IF NOT EXISTS apple_aggregate_day_idx ON apple_aggregate_analytics(day);
CREATE TABLE IF NOT EXISTS apple_analytics_sync_status (
 id INTEGER PRIMARY KEY CHECK(id=1), checked_at TEXT NOT NULL, state TEXT NOT NULL, report_count INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS backup_service_daily (
 day TEXT PRIMARY KEY, successful INTEGER NOT NULL DEFAULT 0,
 conflicts INTEGER NOT NULL DEFAULT 0, rejected INTEGER NOT NULL DEFAULT 0, failed INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS subscription_sales_purchased_idx ON subscription_sales(environment,purchased_ms);
