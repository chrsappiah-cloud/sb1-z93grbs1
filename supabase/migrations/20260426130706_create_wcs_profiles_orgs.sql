/*
  # WCS Platform - Profiles and Organizations

  Creates base tables for user profiles and organizations before dependent tables.

  ## Tables
  1. `profiles` - Extended auth user profiles (display name, role, bio)
  2. `organizations` - Podcast organizations/teams
  3. `memberships` - User membership in organizations with roles

  ## Security
  - RLS enabled on all tables
  - Users can only view/edit their own profile
  - Org members can view their own organization
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  avatar_url text,
  bio text DEFAULT '',
  role text NOT NULL DEFAULT 'creator',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

-- Organizations
CREATE TABLE IF NOT EXISTS organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  logo_url text,
  website_url text,
  description text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- Memberships (created before org policy that references it)
CREATE TABLE IF NOT EXISTS memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'creator',
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, org_id)
);

ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view memberships in their org"
  ON memberships FOR SELECT TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM memberships m2
      WHERE m2.org_id = memberships.org_id
      AND m2.user_id = auth.uid()
      AND m2.role IN ('admin', 'superAdmin')
    )
  );

CREATE POLICY "Admins can insert memberships"
  ON memberships FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM memberships m2
      WHERE m2.org_id = org_id
      AND m2.user_id = auth.uid()
      AND m2.role IN ('admin', 'superAdmin')
    )
  );

-- Now add org policy that references memberships
CREATE POLICY "Org members can view their org"
  ON organizations FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM memberships
      WHERE memberships.org_id = organizations.id
      AND memberships.user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_memberships_user_id ON memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_memberships_org_id ON memberships(org_id);
