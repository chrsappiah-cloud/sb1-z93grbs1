/*
  # WCS Platform - Shows, Episodes, Chapters, Transcripts

  ## Tables
  1. `shows` - Podcast shows owned by users or organizations
  2. `episodes` - Individual podcast episodes belonging to shows
  3. `chapters` - Chapter markers within episodes
  4. `transcripts` - Full-text and segmented transcripts for episodes

  ## Security
  - RLS on all tables
  - Access scoped to show owners and org members
*/

CREATE TABLE IF NOT EXISTS shows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid REFERENCES organizations(id) ON DELETE SET NULL,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  subtitle text DEFAULT '',
  summary text DEFAULT '',
  artwork_url text,
  language text DEFAULT 'en',
  category text DEFAULT 'Education',
  distribution_status text NOT NULL DEFAULT 'draft',
  rss_url text,
  website_url text,
  explicit boolean DEFAULT false,
  episode_count integer DEFAULT 0,
  total_downloads integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE shows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners and org members can view shows"
  ON shows FOR SELECT TO authenticated
  USING (
    owner_id = auth.uid() OR
    (org_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM memberships
      WHERE memberships.org_id = shows.org_id
      AND memberships.user_id = auth.uid()
    ))
  );

CREATE POLICY "Owners can insert shows"
  ON shows FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners and admins can update shows"
  ON shows FOR UPDATE TO authenticated
  USING (
    owner_id = auth.uid() OR
    (org_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM memberships
      WHERE memberships.org_id = shows.org_id
      AND memberships.user_id = auth.uid()
      AND memberships.role IN ('admin', 'superAdmin', 'editor')
    ))
  )
  WITH CHECK (
    owner_id = auth.uid() OR
    (org_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM memberships
      WHERE memberships.org_id = shows.org_id
      AND memberships.user_id = auth.uid()
      AND memberships.role IN ('admin', 'superAdmin', 'editor')
    ))
  );

-- Episodes
CREATE TABLE IF NOT EXISTS episodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  show_id uuid NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  title text NOT NULL,
  summary text DEFAULT '',
  audio_url text,
  duration_seconds integer DEFAULT 0,
  transcript_status text NOT NULL DEFAULT 'none',
  status text NOT NULL DEFAULT 'draft',
  season_number integer,
  episode_number integer,
  scheduled_publish_at timestamptz,
  published_at timestamptz,
  artwork_url text,
  keywords text[] DEFAULT '{}',
  explicit boolean DEFAULT false,
  downloads integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE episodes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Show access grants episode view"
  ON episodes FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM shows
      WHERE shows.id = episodes.show_id
      AND (
        shows.owner_id = auth.uid() OR
        (shows.org_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM memberships
          WHERE memberships.org_id = shows.org_id
          AND memberships.user_id = auth.uid()
        ))
      )
    )
  );

CREATE POLICY "Show owners can insert episodes"
  ON episodes FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM shows
      WHERE shows.id = show_id
      AND shows.owner_id = auth.uid()
    )
  );

CREATE POLICY "Show editors can update episodes"
  ON episodes FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM shows
      WHERE shows.id = episodes.show_id
      AND (
        shows.owner_id = auth.uid() OR
        (shows.org_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM memberships
          WHERE memberships.org_id = shows.org_id
          AND memberships.user_id = auth.uid()
          AND memberships.role IN ('admin', 'superAdmin', 'editor')
        ))
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM shows
      WHERE shows.id = episodes.show_id
      AND (
        shows.owner_id = auth.uid() OR
        (shows.org_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM memberships
          WHERE memberships.org_id = shows.org_id
          AND memberships.user_id = auth.uid()
          AND memberships.role IN ('admin', 'superAdmin', 'editor')
        ))
      )
    )
  );

-- Chapters
CREATE TABLE IF NOT EXISTS chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id uuid NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  title text NOT NULL,
  start_time numeric NOT NULL,
  image_url text,
  link_url text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Episode access grants chapter view"
  ON chapters FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM episodes
      JOIN shows ON shows.id = episodes.show_id
      WHERE episodes.id = chapters.episode_id
      AND (
        shows.owner_id = auth.uid() OR
        (shows.org_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM memberships
          WHERE memberships.org_id = shows.org_id
          AND memberships.user_id = auth.uid()
        ))
      )
    )
  );

CREATE POLICY "Show owners can insert chapters"
  ON chapters FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM episodes
      JOIN shows ON shows.id = episodes.show_id
      WHERE episodes.id = episode_id
      AND shows.owner_id = auth.uid()
    )
  );

CREATE POLICY "Show owners can update chapters"
  ON chapters FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM episodes
      JOIN shows ON shows.id = episodes.show_id
      WHERE episodes.id = chapters.episode_id
      AND shows.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM episodes
      JOIN shows ON shows.id = episodes.show_id
      WHERE episodes.id = chapters.episode_id
      AND shows.owner_id = auth.uid()
    )
  );

CREATE POLICY "Show owners can delete chapters"
  ON chapters FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM episodes
      JOIN shows ON shows.id = episodes.show_id
      WHERE episodes.id = chapters.episode_id
      AND shows.owner_id = auth.uid()
    )
  );

-- Transcripts
CREATE TABLE IF NOT EXISTS transcripts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id uuid UNIQUE NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  full_text text DEFAULT '',
  segments jsonb DEFAULT '[]',
  language text DEFAULT 'en',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE transcripts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Episode access grants transcript view"
  ON transcripts FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM episodes
      JOIN shows ON shows.id = episodes.show_id
      WHERE episodes.id = transcripts.episode_id
      AND (
        shows.owner_id = auth.uid() OR
        (shows.org_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM memberships
          WHERE memberships.org_id = shows.org_id
          AND memberships.user_id = auth.uid()
        ))
      )
    )
  );

CREATE INDEX IF NOT EXISTS idx_episodes_show_id ON episodes(show_id);
CREATE INDEX IF NOT EXISTS idx_episodes_status ON episodes(status);
CREATE INDEX IF NOT EXISTS idx_episodes_published_at ON episodes(published_at);
CREATE INDEX IF NOT EXISTS idx_shows_owner_id ON shows(owner_id);
CREATE INDEX IF NOT EXISTS idx_chapters_episode_id ON chapters(episode_id);
