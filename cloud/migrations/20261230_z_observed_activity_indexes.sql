-- Bound historical account-activity lookups by date without scanning all sessions
-- for each calendar-day bucket. Indexes contain existing timestamps/IDs only.
CREATE INDEX IF NOT EXISTS sessions_created_activity_idx ON sessions(created_at,user_id);
CREATE INDEX IF NOT EXISTS users_last_active_activity_idx ON users(last_active_at,id);
CREATE INDEX IF NOT EXISTS daily_weight_engagement_activity_day_idx ON daily_weight_engagement(day,user_id);
