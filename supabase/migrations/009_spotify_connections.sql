-- Spotify OAuth connections
-- Stores per-user Spotify access/refresh tokens for "Now Playing" features.

CREATE TABLE spotify_connections (
  user_id       UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  spotify_user_id TEXT,
  access_token  TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  token_expires_at TIMESTAMPTZ NOT NULL,
  scopes        TEXT NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE spotify_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_own_spotify" ON spotify_connections
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
