CREATE TABLE IF NOT EXISTS pending_lifetime_pro (
 email TEXT PRIMARY KEY COLLATE NOCASE,
 reserved_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 claimed_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 claimed_at TEXT,
 revoked_at TEXT
);
