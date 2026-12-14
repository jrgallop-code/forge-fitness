CREATE TABLE IF NOT EXISTS subscription_sales (
 environment TEXT NOT NULL CHECK(environment IN ('Sandbox','Production')),
 transaction_id TEXT NOT NULL,
 original_id TEXT NOT NULL,
 account_token TEXT NOT NULL,
 product_id TEXT NOT NULL,
 started_ms INTEGER NOT NULL,
 purchased_ms INTEGER NOT NULL,
 expires_ms INTEGER NOT NULL,
 signed_ms INTEGER NOT NULL,
 trial INTEGER NOT NULL,
 price_milli INTEGER,
 currency TEXT,
 revoked_ms INTEGER,
 refund_milli INTEGER,
 PRIMARY KEY(environment,transaction_id)
);
CREATE INDEX IF NOT EXISTS sales_by_account ON subscription_sales(environment,account_token,purchased_ms);
-- Snapshot data does not contain prices. Leave unknowns blank until Apple redelivers.
INSERT OR IGNORE INTO subscription_sales(environment,transaction_id,original_id,account_token,product_id,started_ms,purchased_ms,expires_ms,signed_ms,trial)
SELECT environment,transaction_id,original_id,account_token,product_id,purchased_ms,purchased_ms,expires_ms,signed_ms,0 FROM apple_memberships;
