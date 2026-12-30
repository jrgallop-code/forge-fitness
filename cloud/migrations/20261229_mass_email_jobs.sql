-- Durable send state, separate from the historical December campaign.
CREATE TABLE IF NOT EXISTS mass_email_jobs (
  campaign_key TEXT PRIMARY KEY REFERENCES reactivation_campaign_runs(campaign_key),
  state TEXT NOT NULL CHECK (state IN ('preparing','queued','working','complete','blocked','paused')),
  last_attempt_day TEXT,
  updated_at TEXT NOT NULL,
  message TEXT
);
