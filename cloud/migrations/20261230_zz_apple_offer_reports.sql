-- Aggregate Sales and Trends reports, separated from verified transaction identities.
CREATE TABLE IF NOT EXISTS apple_offer_report_config (
 id INTEGER PRIMARY KEY CHECK(id=1),
 vendor_number TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS apple_offer_report_days (
 day TEXT PRIMARY KEY,
 imported_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS apple_offer_report_totals (
 day TEXT NOT NULL REFERENCES apple_offer_report_days(day) ON DELETE CASCADE,
 offer_reference TEXT NOT NULL,
 code TEXT NOT NULL,
 redemptions INTEGER NOT NULL CHECK(redemptions>=0),
 PRIMARY KEY(day,offer_reference,code)
);
CREATE TABLE IF NOT EXISTS apple_offer_report_sync (
 id INTEGER PRIMARY KEY CHECK(id=1),
 checked_at TEXT NOT NULL,
 state TEXT NOT NULL,
 imported_days INTEGER NOT NULL DEFAULT 0,
 unavailable_days INTEGER NOT NULL DEFAULT 0,
 latest_report_day TEXT
);
