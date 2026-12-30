-- Switch unsent Level Up Mail campaigns to the marketing transport.
-- Preserve all previous recipient and click records.
UPDATE mass_email_jobs
 SET state='paused',message='Daily batch transport retired. Prepare a marketing broadcast for remaining recipients.'
 WHERE state='queued';
CREATE TABLE IF NOT EXISTS marketing_broadcast_jobs (
 campaign_key TEXT PRIMARY KEY,
 state TEXT NOT NULL CHECK(state IN ('preparing','importing','ready','sending','submitted','blocked')),
 segment_id TEXT,
 import_id TEXT,
 broadcast_id TEXT,
 recipient_count INTEGER NOT NULL CHECK(recipient_count > 0),
 audience_fingerprint TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 message TEXT
);
CREATE TABLE IF NOT EXISTS marketing_broadcast_members (
 campaign_key TEXT NOT NULL REFERENCES marketing_broadcast_jobs(campaign_key) ON DELETE CASCADE,
 recipient_hash TEXT NOT NULL,
 contact_id TEXT NOT NULL,
 PRIMARY KEY(campaign_key,recipient_hash)
);
