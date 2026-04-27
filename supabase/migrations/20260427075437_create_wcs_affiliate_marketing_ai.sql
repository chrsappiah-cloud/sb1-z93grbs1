/*
  # Create WCS Affiliate, Marketing, and AI Job Tables

  ## Summary
  This migration adds three new domain areas to WCS PodStudio:

  1. **Affiliate System**
     - `affiliate_partners` — Organizations or individuals who receive referral commissions
     - `affiliate_offers` — Specific products/services being promoted (courses, books, care resources)
     - `affiliate_links` — Unique trackable links generated per creator per offer
     - `affiliate_conversions` — Recorded conversion events with commission amounts

  2. **Marketing Campaigns**
     - `campaigns` — Campaign containers tied to shows/episodes with channel, copy, and CTA
     - `campaign_assets` — Generated marketing assets (social posts, email copy, landing pages)

  3. **AI Jobs**
     - `ai_jobs` — Records of all AI generation tasks (scripts, summaries, transcripts, accessibility)

  ## Security
  - RLS enabled on all 7 tables
  - Authenticated users can only access their own data
  - Affiliate partners are admin-managed; creators can read active offers
*/

-- =====================
-- AFFILIATE PARTNERS
-- =====================
CREATE TABLE IF NOT EXISTS affiliate_partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact_email text NOT NULL,
  website_url text DEFAULT '',
  payout_method text DEFAULT 'bank_transfer',
  tax_status text DEFAULT 'pending',
  commission_default_pct numeric(5,2) DEFAULT 20.00,
  status text DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE affiliate_partners ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read active partners"
  ON affiliate_partners FOR SELECT
  TO authenticated
  USING (status = 'active');

-- =====================
-- AFFILIATE OFFERS
-- =====================
CREATE TABLE IF NOT EXISTS affiliate_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id uuid REFERENCES affiliate_partners(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  destination_url text NOT NULL,
  commission_model text DEFAULT 'percentage' CHECK (commission_model IN ('percentage', 'flat', 'tiered')),
  commission_value numeric(10,2) DEFAULT 0,
  attribution_window_days integer DEFAULT 30,
  disclosure_text text DEFAULT '',
  category text DEFAULT 'general',
  status text DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE affiliate_offers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read active offers"
  ON affiliate_offers FOR SELECT
  TO authenticated
  USING (status = 'active');

-- =====================
-- AFFILIATE LINKS
-- =====================
CREATE TABLE IF NOT EXISTS affiliate_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id uuid REFERENCES affiliate_offers(id) ON DELETE CASCADE,
  creator_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  token text UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(12), 'hex'),
  label text DEFAULT '',
  episode_id uuid REFERENCES episodes(id) ON DELETE SET NULL,
  clicks integer DEFAULT 0,
  conversions integer DEFAULT 0,
  total_earned numeric(10,2) DEFAULT 0,
  status text DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE affiliate_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own affiliate links"
  ON affiliate_links FOR SELECT
  TO authenticated
  USING (auth.uid() = creator_id);

CREATE POLICY "Users can insert own affiliate links"
  ON affiliate_links FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Users can update own affiliate links"
  ON affiliate_links FOR UPDATE
  TO authenticated
  USING (auth.uid() = creator_id)
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Users can delete own affiliate links"
  ON affiliate_links FOR DELETE
  TO authenticated
  USING (auth.uid() = creator_id);

-- =====================
-- AFFILIATE CONVERSIONS
-- =====================
CREATE TABLE IF NOT EXISTS affiliate_conversions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  link_id uuid REFERENCES affiliate_links(id) ON DELETE CASCADE,
  creator_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  amount numeric(10,2) DEFAULT 0,
  commission_earned numeric(10,2) DEFAULT 0,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'paid', 'rejected')),
  converted_at timestamptz DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE affiliate_conversions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own conversions"
  ON affiliate_conversions FOR SELECT
  TO authenticated
  USING (auth.uid() = creator_id);

-- =====================
-- CAMPAIGNS
-- =====================
CREATE TABLE IF NOT EXISTS campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  show_id uuid REFERENCES shows(id) ON DELETE SET NULL,
  episode_id uuid REFERENCES episodes(id) ON DELETE SET NULL,
  title text NOT NULL,
  channel text DEFAULT 'email' CHECK (channel IN ('email', 'social', 'landing_page', 'newsletter', 'multi')),
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'active', 'completed', 'paused')),
  cta_text text DEFAULT '',
  cta_url text DEFAULT '',
  start_date date,
  end_date date,
  impressions integer DEFAULT 0,
  clicks integer DEFAULT 0,
  conversions integer DEFAULT 0,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own campaigns"
  ON campaigns FOR SELECT
  TO authenticated
  USING (auth.uid() = creator_id);

CREATE POLICY "Users can insert own campaigns"
  ON campaigns FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Users can update own campaigns"
  ON campaigns FOR UPDATE
  TO authenticated
  USING (auth.uid() = creator_id)
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Users can delete own campaigns"
  ON campaigns FOR DELETE
  TO authenticated
  USING (auth.uid() = creator_id);

-- =====================
-- CAMPAIGN ASSETS
-- =====================
CREATE TABLE IF NOT EXISTS campaign_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES campaigns(id) ON DELETE CASCADE,
  creator_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  asset_type text DEFAULT 'social_post' CHECK (asset_type IN ('social_post', 'email', 'landing_page', 'newsletter', 'soundbite', 'quote_card')),
  platform text DEFAULT 'general',
  content text DEFAULT '',
  ai_generated boolean DEFAULT false,
  approved boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE campaign_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own campaign assets"
  ON campaign_assets FOR SELECT
  TO authenticated
  USING (auth.uid() = creator_id);

CREATE POLICY "Users can insert own campaign assets"
  ON campaign_assets FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Users can update own campaign assets"
  ON campaign_assets FOR UPDATE
  TO authenticated
  USING (auth.uid() = creator_id)
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Users can delete own campaign assets"
  ON campaign_assets FOR DELETE
  TO authenticated
  USING (auth.uid() = creator_id);

-- =====================
-- AI JOBS
-- =====================
CREATE TABLE IF NOT EXISTS ai_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  job_type text NOT NULL CHECK (job_type IN ('script', 'outline', 'summary', 'transcript_cleanup', 'social_post', 'email_copy', 'accessibility_summary', 'care_review', 'show_notes', 'title_suggestions', 'quiz_draft')),
  input_ref text DEFAULT '',
  input_text text DEFAULT '',
  output_text text DEFAULT '',
  model text DEFAULT 'gpt-4o',
  status text DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  evaluator_score numeric(3,2),
  episode_id uuid REFERENCES episodes(id) ON DELETE SET NULL,
  show_id uuid REFERENCES shows(id) ON DELETE SET NULL,
  error_message text,
  duration_ms integer,
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

ALTER TABLE ai_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own AI jobs"
  ON ai_jobs FOR SELECT
  TO authenticated
  USING (auth.uid() = creator_id);

CREATE POLICY "Users can insert own AI jobs"
  ON ai_jobs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Users can update own AI jobs"
  ON ai_jobs FOR UPDATE
  TO authenticated
  USING (auth.uid() = creator_id)
  WITH CHECK (auth.uid() = creator_id);

-- Add indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_affiliate_links_creator ON affiliate_links(creator_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_conversions_creator ON affiliate_conversions(creator_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_creator ON campaigns(creator_id);
CREATE INDEX IF NOT EXISTS idx_campaign_assets_campaign ON campaign_assets(campaign_id);
CREATE INDEX IF NOT EXISTS idx_ai_jobs_creator ON ai_jobs(creator_id);
CREATE INDEX IF NOT EXISTS idx_ai_jobs_episode ON ai_jobs(episode_id);
