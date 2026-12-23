-- Narrow indexed seeks for each of the three existing program participation match rules.
-- Partial indexes exclude invalid JSON, non-workout events and one-off/custom plans.
CREATE INDEX IF NOT EXISTS product_events_program_template_idx
 ON product_events(json_extract(metadata_json,'$.sourceTemplateId'),user_id)
 WHERE event_name='workout_completed' AND json_valid(metadata_json)
 AND coalesce(json_extract(metadata_json,'$.workoutSource'),'') NOT IN ('one_off','manual_builder','coach_builder','imported_routine');
CREATE INDEX IF NOT EXISTS product_events_program_plan_idx
 ON product_events(json_extract(metadata_json,'$.planId'),user_id)
 WHERE event_name='workout_completed' AND json_valid(metadata_json)
 AND coalesce(json_extract(metadata_json,'$.workoutSource'),'') NOT IN ('one_off','manual_builder','coach_builder','imported_routine')
 AND coalesce(json_extract(metadata_json,'$.sourceTemplateId'),'')='';
CREATE INDEX IF NOT EXISTS product_events_program_name_idx
 ON product_events(lower(trim(json_extract(metadata_json,'$.planName'))),user_id)
 WHERE event_name='workout_completed' AND json_valid(metadata_json)
 AND coalesce(json_extract(metadata_json,'$.sourceTemplateId'),'')=''
 AND coalesce(json_extract(metadata_json,'$.workoutSource'),'') IN ('','legacy_unknown','template_library');
-- Retrieve newest unexpired records in timestamp order without sorting all active cache rows.
CREATE INDEX IF NOT EXISTS external_food_cache_recent_idx ON external_food_barcode_cache(updated_at DESC,expires_at);
-- Match per-user event totals by user, event and time instead of scanning unrelated event types.
CREATE INDEX IF NOT EXISTS usage_events_user_name_time_idx ON usage_events(user_id,event_name,occurred_at);
CREATE INDEX IF NOT EXISTS product_events_user_name_time_idx ON product_events(user_id,event_name,occurred_at);
