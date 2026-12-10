CREATE TABLE IF NOT EXISTS releases (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  source_key TEXT NOT NULL,
  visual_key TEXT,
  status TEXT NOT NULL DEFAULT 'uploaded',
  destinations TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS releases_created_at ON releases(created_at DESC);
CREATE TABLE IF NOT EXISTS content_items (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK(kind IN ('journal','news','merch')),
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  media_key TEXT,
  published INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS content_items_kind_updated_at ON content_items(kind, updated_at DESC);
