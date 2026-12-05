-- Run once with: npx wrangler d1 execute nate-release-studio --remote --file=schema.sql
-- Existing tables are preserved; this adds the durable render queue and OAuth state.
CREATE TABLE IF NOT EXISTS studio_visuals (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  source_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ready' CHECK(status IN ('uploading','ready','failed')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS studio_releases (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  artist TEXT NOT NULL DEFAULT 'Nate Savard',
  description TEXT NOT NULL DEFAULT '',
  source_key TEXT NOT NULL,
  visual_id TEXT NOT NULL REFERENCES studio_visuals(id),
  visibility TEXT NOT NULL DEFAULT 'private' CHECK(visibility IN ('private','unlisted','public')),
  destinations TEXT NOT NULL DEFAULT '["render"]',
  state TEXT NOT NULL DEFAULT 'queued' CHECK(state IN ('uploading','queued','rendering','rendered','publishing','published','failed')),
  progress INTEGER NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),
  message TEXT NOT NULL DEFAULT '',
  landscape_key TEXT,
  portrait_key TEXT,
  renderer_claimed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS studio_releases_state_created ON studio_releases(state, created_at);

CREATE TABLE IF NOT EXISTS studio_oauth_states (
  state TEXT PRIMARY KEY,
  verifier TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS studio_connections (
  provider TEXT PRIMARY KEY,
  encrypted_refresh_token TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
