CREATE TABLE IF NOT EXISTS platform_credentials (
  id TEXT PRIMARY KEY,
  platform TEXT UNIQUE NOT NULL,
  client_id_encrypted TEXT,
  client_secret_encrypted TEXT,
  access_token_encrypted TEXT,
  refresh_token_encrypted TEXT,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS scheduled_posts (
  id TEXT PRIMARY KEY,
  media_url TEXT NOT NULL,
  cover_image_url TEXT,
  scheduled_at TEXT NOT NULL,
  status TEXT DEFAULT 'scheduled',
  platforms TEXT NOT NULL,
  captions TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
