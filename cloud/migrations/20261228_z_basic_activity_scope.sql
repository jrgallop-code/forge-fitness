-- Do not expand earlier permissions. New action scope must be explicitly granted.
ALTER TABLE engagement_preferences ADD COLUMN action_flags INTEGER NOT NULL DEFAULT 0 CHECK(action_flags IN(0,1));
ALTER TABLE daily_engagement ADD COLUMN first_seen_at TEXT;
ALTER TABLE daily_engagement ADD COLUMN last_seen_at TEXT;
-- Existing day-only rows keep NULL timestamps until a real observation arrives.
