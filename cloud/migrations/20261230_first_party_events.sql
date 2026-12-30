-- Minimal first-party usage. The account FK ensures deletion removes linked activity.
ALTER TABLE engagement_preferences ADD COLUMN events_v1 INTEGER NOT NULL DEFAULT 0 CHECK(events_v1 IN (0,1));
CREATE TABLE IF NOT EXISTS first_party_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event TEXT NOT NULL CHECK(event IN ('app_open','workout_started','workout_finished','meal_logged','paywall_viewed','trial_started','subscription_started')),
  ts TEXT NOT NULL,
  app_version TEXT NOT NULL,
  platform TEXT NOT NULL CHECK(platform='ios')
);
CREATE INDEX IF NOT EXISTS first_party_events_event_ts ON first_party_events(event,ts);
CREATE INDEX IF NOT EXISTS first_party_events_user_ts ON first_party_events(user_id,ts);
CREATE INDEX IF NOT EXISTS first_party_events_user_event_ts ON first_party_events(user_id,event,ts);
CREATE INDEX IF NOT EXISTS first_party_events_ts ON first_party_events(ts,event,user_id);
