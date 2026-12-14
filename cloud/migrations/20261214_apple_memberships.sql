-- Store only verified subscription state, never receipts or session tokens.
CREATE TABLE IF NOT EXISTS apple_memberships (
 environment TEXT NOT NULL CHECK (environment IN ('Production','Sandbox')),
 original_id TEXT NOT NULL,
 account_token TEXT NOT NULL,
 transaction_id TEXT NOT NULL,
 product_id TEXT NOT NULL,
 purchased_ms INTEGER NOT NULL,
 signed_ms INTEGER NOT NULL,
 expires_ms INTEGER NOT NULL,
 revoked INTEGER NOT NULL,
 PRIMARY KEY(environment,original_id)
);
CREATE INDEX IF NOT EXISTS apple_owner ON apple_memberships(account_token,environment,expires_ms);
