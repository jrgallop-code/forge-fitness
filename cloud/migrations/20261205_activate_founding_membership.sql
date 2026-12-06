-- Immutable, account-based grandfathering cutoff approved 2026-12-05 Atlantic time.
UPDATE membership_policy SET founding_cutoff_utc='2026-12-06T01:33:02.000Z', updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=1 AND founding_cutoff_utc IS NULL;
INSERT OR IGNORE INTO membership_entitlements (user_id,tier,granted_at,source,cutoff_utc)
SELECT u.id,'founder',strftime('%Y-%m-%dT%H:%M:%fZ','now'),'founding_cutoff',p.founding_cutoff_utc
FROM users u CROSS JOIN membership_policy p WHERE p.id=1 AND p.founding_cutoff_utc IS NOT NULL AND julianday(u.created_at)<=julianday(p.founding_cutoff_utc);
