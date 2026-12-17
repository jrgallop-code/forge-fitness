CREATE TABLE IF NOT EXISTS daily_weight_engagement (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, day TEXT NOT NULL, PRIMARY KEY(user_id,day));
CREATE INDEX IF NOT EXISTS daily_weight_engagement_day_idx ON daily_weight_engagement(day,user_id);
