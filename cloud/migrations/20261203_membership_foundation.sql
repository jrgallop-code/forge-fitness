-- Founding membership foundation. No cutoff or entitlement grants are activated by this migration.
CREATE TABLE IF NOT EXISTS membership_policy (
 id INTEGER PRIMARY KEY CHECK (id = 1),
 founding_cutoff_utc TEXT,
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
INSERT OR IGNORE INTO membership_policy (id, founding_cutoff_utc) VALUES (1, NULL);
CREATE TABLE IF NOT EXISTS membership_entitlements (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 tier TEXT NOT NULL CHECK (tier IN ('founder','complimentary')),
 granted_at TEXT NOT NULL,
 source TEXT NOT NULL CHECK (source IN ('founding_cutoff','admin')),
 cutoff_utc TEXT,
 CHECK (tier <> 'founder' OR cutoff_utc IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS membership_entitlements_tier_idx ON membership_entitlements(tier);
