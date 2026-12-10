CREATE TABLE IF NOT EXISTS community_programs (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 creator_name TEXT NOT NULL, payload_json TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('pending','public','hidden','withdrawn')),
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS community_programs_public ON community_programs(status,created_at DESC);
CREATE INDEX IF NOT EXISTS community_programs_owner ON community_programs(owner_id,updated_at DESC);
CREATE TABLE IF NOT EXISTS community_program_reports (
 program_id TEXT NOT NULL REFERENCES community_programs(id) ON DELETE CASCADE,
 reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at TEXT NOT NULL, PRIMARY KEY(program_id,reporter_id)
);
