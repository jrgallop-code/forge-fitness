CREATE TABLE IF NOT EXISTS website_traffic (id TEXT PRIMARY KEY,session_id TEXT NOT NULL,event TEXT NOT NULL CHECK(event IN ('view','appstore')),path TEXT NOT NULL,source TEXT NOT NULL,occurred_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS website_traffic_time ON website_traffic(occurred_at);
