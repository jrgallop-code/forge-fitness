CREATE TABLE engagement_preferences (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, allowed INTEGER NOT NULL CHECK(allowed IN(0,1)), updated_at TEXT NOT NULL);
CREATE TABLE daily_engagement (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, day TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN('active','workout','food')), PRIMARY KEY(user_id,day,kind));
CREATE INDEX daily_engagement_day_idx ON daily_engagement(day,user_id);
