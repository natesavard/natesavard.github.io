CREATE TABLE IF NOT EXISTS studio_posts (
 release_id TEXT NOT NULL REFERENCES studio_releases(id),
 platform TEXT NOT NULL CHECK(platform IN ('youtube','instagram')),
 status TEXT NOT NULL DEFAULT 'waiting',
 account TEXT,
 caption TEXT NOT NULL DEFAULT '',
 feed INTEGER DEFAULT 0,
 remote_id TEXT,
 session TEXT,
 ticket TEXT,
 expiry INTEGER,
 attempts INTEGER DEFAULT 0,
 due INTEGER DEFAULT 0,
 message TEXT DEFAULT '',
 lease TEXT,
 PRIMARY KEY(release_id,platform)
);
CREATE INDEX IF NOT EXISTS posts_ready ON studio_posts(platform,status,due);
