-- Capture the tracking configuration at the point of broadcast submission.
-- Enabling tracking later does not create historical open/click events.
ALTER TABLE marketing_broadcast_jobs ADD COLUMN open_tracking_at_send INTEGER CHECK(open_tracking_at_send IN (0,1));
ALTER TABLE marketing_broadcast_jobs ADD COLUMN click_tracking_at_send INTEGER CHECK(click_tracking_at_send IN (0,1));
-- This exact production broadcast was verified in the provider dashboard before tracking was enabled.
UPDATE marketing_broadcast_jobs SET open_tracking_at_send=0,click_tracking_at_send=0
 WHERE campaign_key='new_year_2027' AND broadcast_id='3cff67b0-908a-476c-bb05-5cf8acdf4657';
