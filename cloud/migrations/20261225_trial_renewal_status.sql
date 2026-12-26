-- Renewal status is independent of entitlement expiry. Only verified Apple notifications populate these fields.
ALTER TABLE subscription_sales ADD COLUMN auto_renew_status INTEGER CHECK(auto_renew_status IN (0,1));
ALTER TABLE subscription_sales ADD COLUMN renewal_observed_ms INTEGER;
ALTER TABLE subscription_sales ADD COLUMN trial_first_disabled_ms INTEGER;
