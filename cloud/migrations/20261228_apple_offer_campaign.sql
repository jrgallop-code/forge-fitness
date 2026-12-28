-- Aggregate-only campaign attribution; independent of user membership and billing.
CREATE TABLE IF NOT EXISTS apple_offer_redemptions (
 environment TEXT NOT NULL CHECK(environment IN ('Production','Sandbox')),
 original_id TEXT NOT NULL,
 transaction_id TEXT NOT NULL,
 offer_reference TEXT NOT NULL,
 redeemed_ms INTEGER NOT NULL,
 PRIMARY KEY(environment, original_id, offer_reference)
);
