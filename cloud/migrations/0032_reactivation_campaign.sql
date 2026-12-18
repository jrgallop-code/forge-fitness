-- Additive to the legacy iOS launch campaign.
CREATE TABLE IF NOT EXISTS reactivation_campaign_runs (
  campaign_key TEXT PRIMARY KEY,
  segment_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sending','sent','blocked')),
  expected_count INTEGER NOT NULL CHECK (expected_count > 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  error_message TEXT
);
CREATE TABLE IF NOT EXISTS reactivation_campaign_recipients (
  campaign_key TEXT NOT NULL REFERENCES reactivation_campaign_runs(campaign_key),
  recipient_hash TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  contact_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','accepted','unknown')),
  provider_id TEXT UNIQUE,
  accepted_at TEXT,
  PRIMARY KEY (campaign_key, recipient_hash)
);
CREATE TABLE IF NOT EXISTS reactivation_campaign_links (
  token_hash TEXT NOT NULL REFERENCES reactivation_campaign_recipients(token_hash),
  link_key TEXT NOT NULL,
  click_count INTEGER NOT NULL DEFAULT 1 CHECK (click_count > 0),
  first_clicked_at TEXT NOT NULL,
  last_clicked_at TEXT NOT NULL,
  PRIMARY KEY (token_hash, link_key)
);
CREATE TABLE IF NOT EXISTS reactivation_marketing_suppressions (
  recipient_hash TEXT PRIMARY KEY,
  created_at TEXT NOT NULL
);
