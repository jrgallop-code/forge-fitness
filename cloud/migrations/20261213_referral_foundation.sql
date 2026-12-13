-- Apply only after staging review. No automatic payouts or entitlements.
CREATE TABLE IF NOT EXISTS growth_settings (
 id INTEGER PRIMARY KEY CHECK(id=1), enabled INTEGER NOT NULL DEFAULT 0,
 commission_bps INTEGER NOT NULL DEFAULT 2500 CHECK(commission_bps BETWEEN 0 AND 10000),
 commission_months INTEGER NOT NULL DEFAULT 12, referral_days INTEGER NOT NULL DEFAULT 30,
 qualifying_workouts INTEGER NOT NULL DEFAULT 3, minimum_payout_cents INTEGER NOT NULL DEFAULT 2500
);
INSERT OR IGNORE INTO growth_settings(id) VALUES(1);
CREATE TABLE IF NOT EXISTS growth_partners (
 user_id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('affiliate','coach')),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','suspended')),
 display_name TEXT NOT NULL, website TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS growth_codes (
 code TEXT PRIMARY KEY COLLATE NOCASE, owner_id TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('affiliate','coach','referral')),
 active INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(owner_id,kind)
);
CREATE TABLE IF NOT EXISTS growth_attributions (
 referred_user_id TEXT PRIMARY KEY, code TEXT NOT NULL REFERENCES growth_codes(code),
 owner_id TEXT NOT NULL, kind TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK(referred_user_id <> owner_id)
);
CREATE INDEX IF NOT EXISTS growth_attributions_owner ON growth_attributions(owner_id);
CREATE TABLE IF NOT EXISTS growth_workout_events (
 user_id TEXT NOT NULL, workout_id TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,workout_id)
);
CREATE TABLE IF NOT EXISTS growth_rewards (
 id TEXT PRIMARY KEY, referred_user_id TEXT NOT NULL REFERENCES growth_attributions(referred_user_id),
 beneficiary_id TEXT NOT NULL, days INTEGER NOT NULL CHECK(days>0), status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','granted','void')),
 UNIQUE(referred_user_id,beneficiary_id)
);
CREATE TABLE IF NOT EXISTS growth_commissions (
 id TEXT PRIMARY KEY, transaction_id TEXT NOT NULL UNIQUE, partner_id TEXT NOT NULL,
 referred_user_id TEXT NOT NULL REFERENCES growth_attributions(referred_user_id),
 currency TEXT NOT NULL, net_cents INTEGER NOT NULL CHECK(net_cents>=0),
 commission_cents INTEGER NOT NULL CHECK(commission_cents>=0 AND commission_cents<=net_cents),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','paid','void')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS growth_qualifications (
 referred_user_id TEXT PRIMARY KEY REFERENCES growth_attributions(referred_user_id), owner_id TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS growth_qualifications_owner ON growth_qualifications(owner_id);
CREATE TABLE IF NOT EXISTS growth_milestone_rewards (
 owner_id TEXT NOT NULL, milestone INTEGER NOT NULL CHECK(milestone IN (3,10,25)), days INTEGER,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','granted','void')),
 PRIMARY KEY(owner_id,milestone), CHECK((milestone=25 AND days IS NULL) OR (milestone=3 AND days=90) OR (milestone=10 AND days=365))
);

UPDATE growth_settings SET enabled=1 WHERE id=1;
