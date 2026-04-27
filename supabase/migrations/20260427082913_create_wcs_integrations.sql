/*
  # Create WCS Integrations Table

  ## Summary
  Stores external platform credentials and social media handles for each user.
  Covers RSS.com podcast hosting, and all major social media platforms used
  for episode marketing and distribution.

  ## New Tables

  1. **platform_integrations**
     - One row per user per platform
     - Stores handle/username, connection URL, OAuth tokens (encrypted at rest via Supabase),
       and a status flag
     - Platforms: rss_com, spotify, apple_podcasts, youtube, twitter_x, linkedin,
       facebook, instagram, tiktok, threads, bluesky, mastodon, newsletter (generic)

  ## Security
  - RLS enabled
  - Users can only read/write their own integration records
*/

CREATE TABLE IF NOT EXISTS platform_integrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN (
    'rss_com','spotify','apple_podcasts','google_podcasts','amazon_music',
    'youtube','twitter_x','linkedin','facebook','instagram','tiktok',
    'threads','bluesky','mastodon','newsletter'
  )),
  display_name text DEFAULT '',
  handle text DEFAULT '',
  profile_url text DEFAULT '',
  feed_url text DEFAULT '',
  access_token text DEFAULT '',
  refresh_token text DEFAULT '',
  token_expires_at timestamptz,
  connected boolean DEFAULT false,
  auto_publish boolean DEFAULT false,
  notes text DEFAULT '',
  last_synced_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, platform)
);

ALTER TABLE platform_integrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own integrations"
  ON platform_integrations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own integrations"
  ON platform_integrations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own integrations"
  ON platform_integrations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own integrations"
  ON platform_integrations FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_platform_integrations_user ON platform_integrations(user_id);
