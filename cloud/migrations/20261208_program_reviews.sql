CREATE TABLE IF NOT EXISTS program_reviews (
 id TEXT NOT NULL UNIQUE, program_id TEXT NOT NULL, user_id TEXT NOT NULL,
 stars INTEGER NOT NULL CHECK(stars BETWEEN 1 AND 5),
 strength TEXT NOT NULL DEFAULT '', muscle TEXT NOT NULL DEFAULT '', modifications TEXT NOT NULL DEFAULT '',
 comment TEXT NOT NULL DEFAULT '', public_name TEXT NOT NULL DEFAULT 'Anonymous athlete',
 status TEXT NOT NULL DEFAULT 'visible' CHECK(status IN ('visible','hidden')),
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
 PRIMARY KEY(program_id,user_id), FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS program_reviews_public ON program_reviews(program_id,status,updated_at DESC);
CREATE TABLE IF NOT EXISTS program_review_reports (
 review_id TEXT NOT NULL, reporter_id TEXT NOT NULL, created_at TEXT NOT NULL,
 PRIMARY KEY(review_id,reporter_id),
 FOREIGN KEY(review_id) REFERENCES program_reviews(id) ON DELETE CASCADE,
 FOREIGN KEY(reporter_id) REFERENCES users(id) ON DELETE CASCADE
);