-- Additive only: supports per-signup cohort existence checks without scanning all product events.
CREATE INDEX IF NOT EXISTS product_events_user_name_time_idx ON product_events(user_id,event_name,occurred_at);
-- Separate detailed analytics from basic reporting on the server. Existing choices are not expanded.
ALTER TABLE engagement_preferences ADD COLUMN detailed_allowed INTEGER NOT NULL DEFAULT 0 CHECK(detailed_allowed IN (0,1));
