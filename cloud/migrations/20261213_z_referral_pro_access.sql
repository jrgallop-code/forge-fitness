CREATE TABLE IF NOT EXISTS growth_pro_grants (
 grant_key TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 days INTEGER CHECK(days IS NULL OR days>0), granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS growth_pro_access (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 expires_at TEXT, lifetime INTEGER NOT NULL DEFAULT 0
);
CREATE TRIGGER IF NOT EXISTS growth_pro_grant_apply AFTER INSERT ON growth_pro_grants
BEGIN
 INSERT INTO growth_pro_access(user_id,expires_at,lifetime)
 VALUES(NEW.user_id,CASE WHEN NEW.days IS NULL THEN NULL ELSE datetime('now','+'||NEW.days||' days') END,NEW.days IS NULL)
 ON CONFLICT(user_id) DO UPDATE SET
 lifetime=MAX(growth_pro_access.lifetime,excluded.lifetime),
 expires_at=CASE WHEN growth_pro_access.lifetime=1 OR excluded.lifetime=1 THEN NULL ELSE datetime(MAX(COALESCE(growth_pro_access.expires_at,datetime('now')),datetime('now')),'+'||NEW.days||' days') END;
END;
