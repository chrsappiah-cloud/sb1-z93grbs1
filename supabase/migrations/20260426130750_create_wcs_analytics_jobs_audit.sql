/*
  # WCS Platform - Analytics, Publish Jobs, Audit Logs

  ## Tables
  1. `analytics_snapshots` - Periodic download/listener rollups per show or episode
  2. `publish_jobs` - Publishing queue and status tracking
  3. `audit_logs` - Immutable platform audit trail for all key actions

  ## Security
  - RLS on all tables
  - Analytics scoped to show owners/members
  - Audit logs: users see their own; admins see all (enforced in application layer)
*/

CREATE TABLE IF NOT EXISTS analytics_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  show_id uuid REFERENCES shows(id) ON DELETE CASCADE,
  episode_id uuid REFERENCES episodes(id) ON DELETE CASCADE,
  period text NOT NULL DEFAULT 'daily',
  period_start date NOT NULL,
  downloads integer DEFAULT 0,
  unique_listeners integer DEFAULT 0,
  plays integer DEFAULT 0,
  avg_listen_duration integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE analytics_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Show owners can view their analytics"
  ON analytics_snapshots FOR SELECT TO authenticated
  USING (
    show_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM shows
      WHERE shows.id = analytics_snapshots.show_id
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

-- Publish Jobs
CREATE TABLE IF NOT EXISTS publish_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id uuid NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'queued',
  scheduled_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  error_message text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE publish_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Episode owners can view publish jobs"
  ON publish_jobs FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM episodes
      JOIN shows ON shows.id = episodes.show_id
      WHERE episodes.id = publish_jobs.episode_id
      AND shows.owner_id = auth.uid()
    )
  );

-- Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  metadata jsonb DEFAULT '{}',
  ip_address text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own audit logs"
  ON audit_logs FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_analytics_show_id ON analytics_snapshots(show_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_publish_jobs_episode_id ON publish_jobs(episode_id);
