-- Cover recent service counters without accessing stored backup payloads.
CREATE INDEX IF NOT EXISTS sessions_created_account_idx ON sessions(created_at, user_id);
CREATE INDEX IF NOT EXISTS backups_updated_idx ON backups(updated_at);
