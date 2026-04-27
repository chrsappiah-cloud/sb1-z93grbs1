/*
  # Create WCS Subscription and Financial Management Tables

  ## Summary
  This migration adds Apple IAP-backed subscription management and an administrator
  financial monitoring system.

  ## New Tables

  1. **subscription_plans**
     - Master plan definitions (Free, Creator Pro, Investor, Enterprise)
     - Apple product IDs for IAP mapping
     - Feature flags stored as JSONB array

  2. **user_subscriptions**
     - Per-user active subscription record
     - Apple receipt/transaction IDs
     - Billing period, status, renewal dates

  3. **subscription_events**
     - Immutable audit log of every subscription lifecycle event
     - (purchase, renewal, cancellation, upgrade, downgrade, refund)

  4. **financial_transfers**
     - Records of admin payouts and bank transfers
     - Supports pending → processing → completed → failed states
     - Linked to admin user who authorised the transfer

  5. **revenue_snapshots**
     - Periodic revenue aggregates (daily/weekly/monthly)
     - MRR, ARR, new subs, churned subs, refunds

  ## Security
  - RLS on all tables
  - Users can only read their own subscription data
  - financial_transfers and revenue_snapshots restricted to admin/superAdmin roles
  - subscription_plans are public-readable (no sensitive data)
*/

-- =====================
-- SUBSCRIPTION PLANS
-- =====================
CREATE TABLE IF NOT EXISTS subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text DEFAULT '',
  tier text NOT NULL CHECK (tier IN ('free', 'creator', 'investor', 'enterprise')),
  price_monthly numeric(10,2) DEFAULT 0,
  price_annual numeric(10,2) DEFAULT 0,
  apple_product_id_monthly text DEFAULT '',
  apple_product_id_annual text DEFAULT '',
  features jsonb DEFAULT '[]'::jsonb,
  limits jsonb DEFAULT '{}'::jsonb,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read active plans"
  ON subscription_plans FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Seed the four plan tiers
INSERT INTO subscription_plans (name, slug, tier, description, price_monthly, price_annual, apple_product_id_monthly, apple_product_id_annual, features, limits, sort_order) VALUES
(
  'Free', 'free', 'free',
  'Perfect for getting started with your first podcast',
  0, 0,
  'com.wcs.podstudio.free', 'com.wcs.podstudio.free',
  '["1 show","3 episodes per month","Basic analytics","RSS feed","Public podcast page","Community support"]'::jsonb,
  '{"shows": 1, "episodes_per_month": 3, "storage_gb": 1, "ai_credits": 0}'::jsonb,
  1
),
(
  'Creator Pro', 'creator_pro', 'creator',
  'Everything a serious podcaster needs to grow and monetise',
  29, 290,
  'com.wcs.podstudio.creator.monthly', 'com.wcs.podstudio.creator.annual',
  '["Unlimited shows","Unlimited episodes","Advanced analytics & CSV export","AI Studio (500 credits/mo)","Affiliate Center","Marketing campaigns","Custom domain","Priority support","Transcript cleanup","Accessibility summaries"]'::jsonb,
  '{"shows": -1, "episodes_per_month": -1, "storage_gb": 50, "ai_credits": 500}'::jsonb,
  2
),
(
  'Investor', 'investor', 'investor',
  'For investors and strategic partners of World Class Scholars',
  0, 0,
  'com.wcs.podstudio.investor', 'com.wcs.podstudio.investor',
  '["All Creator Pro features","Investor financial dashboard","Revenue reports","Transfer monitoring","Quarterly briefings","Dedicated account manager","White-label options","API access","Custom integrations","Co-branding rights"]'::jsonb,
  '{"shows": -1, "episodes_per_month": -1, "storage_gb": 500, "ai_credits": 2000}'::jsonb,
  3
),
(
  'Enterprise', 'enterprise', 'enterprise',
  'Custom deployment for organisations and care networks',
  199, 1990,
  'com.wcs.podstudio.enterprise.monthly', 'com.wcs.podstudio.enterprise.annual',
  '["Everything in Investor","Multi-org management","SSO / SAML","Custom AI guardrails","Dedicated infrastructure","SLA guarantee","Compliance reporting","GDPR data processing agreement","Onboarding & training","Volume affiliate commissions"]'::jsonb,
  '{"shows": -1, "episodes_per_month": -1, "storage_gb": -1, "ai_credits": -1}'::jsonb,
  4
)
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- USER SUBSCRIPTIONS
-- =====================
CREATE TABLE IF NOT EXISTS user_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES subscription_plans(id),
  status text DEFAULT 'active' CHECK (status IN ('trialing', 'active', 'past_due', 'cancelled', 'expired', 'paused')),
  billing_period text DEFAULT 'monthly' CHECK (billing_period IN ('monthly', 'annual', 'lifetime', 'complimentary')),
  apple_original_transaction_id text DEFAULT '',
  apple_latest_receipt text DEFAULT '',
  apple_expires_date timestamptz,
  current_period_start timestamptz DEFAULT now(),
  current_period_end timestamptz,
  cancelled_at timestamptz,
  trial_end timestamptz,
  amount_paid numeric(10,2) DEFAULT 0,
  currency text DEFAULT 'GBP',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own subscription"
  ON user_subscriptions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own subscription"
  ON user_subscriptions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own subscription"
  ON user_subscriptions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- =====================
-- SUBSCRIPTION EVENTS
-- =====================
CREATE TABLE IF NOT EXISTS subscription_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription_id uuid REFERENCES user_subscriptions(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES subscription_plans(id),
  event_type text NOT NULL CHECK (event_type IN ('purchased', 'renewed', 'upgraded', 'downgraded', 'cancelled', 'refunded', 'expired', 'reactivated', 'trial_started', 'trial_ended')),
  amount numeric(10,2) DEFAULT 0,
  currency text DEFAULT 'GBP',
  apple_transaction_id text DEFAULT '',
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE subscription_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own subscription events"
  ON subscription_events FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- =====================
-- FINANCIAL TRANSFERS
-- =====================
CREATE TABLE IF NOT EXISTS financial_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  authorised_by uuid REFERENCES auth.users(id),
  reference text UNIQUE NOT NULL DEFAULT concat('TXN-', upper(encode(gen_random_bytes(6), 'hex'))),
  transfer_type text DEFAULT 'payout' CHECK (transfer_type IN ('payout', 'refund', 'fee', 'adjustment', 'investor_distribution')),
  amount numeric(12,2) NOT NULL,
  currency text DEFAULT 'GBP',
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
  bank_account_last4 text DEFAULT '',
  bank_name text DEFAULT '',
  sort_code text DEFAULT '',
  description text DEFAULT '',
  apple_payout_id text DEFAULT '',
  scheduled_date date,
  processed_at timestamptz,
  failure_reason text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE financial_transfers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all transfers"
  ON financial_transfers FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'superAdmin')
    )
  );

CREATE POLICY "Admins can insert transfers"
  ON financial_transfers FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'superAdmin')
    )
  );

CREATE POLICY "Admins can update transfers"
  ON financial_transfers FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'superAdmin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'superAdmin')
    )
  );

-- =====================
-- REVENUE SNAPSHOTS
-- =====================
CREATE TABLE IF NOT EXISTS revenue_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period text NOT NULL CHECK (period IN ('daily', 'weekly', 'monthly')),
  period_start date NOT NULL,
  period_end date NOT NULL,
  gross_revenue numeric(12,2) DEFAULT 0,
  net_revenue numeric(12,2) DEFAULT 0,
  apple_fee numeric(12,2) DEFAULT 0,
  refunds numeric(12,2) DEFAULT 0,
  new_subscriptions integer DEFAULT 0,
  cancelled_subscriptions integer DEFAULT 0,
  active_subscriptions integer DEFAULT 0,
  mrr numeric(12,2) DEFAULT 0,
  arr numeric(12,2) DEFAULT 0,
  free_users integer DEFAULT 0,
  creator_users integer DEFAULT 0,
  investor_users integer DEFAULT 0,
  enterprise_users integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE revenue_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view revenue snapshots"
  ON revenue_snapshots FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'superAdmin')
    )
  );

CREATE POLICY "Admins can insert revenue snapshots"
  ON revenue_snapshots FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'superAdmin')
    )
  );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user ON user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_plan ON user_subscriptions(plan_id);
CREATE INDEX IF NOT EXISTS idx_subscription_events_user ON subscription_events(user_id);
CREATE INDEX IF NOT EXISTS idx_financial_transfers_status ON financial_transfers(status);
CREATE INDEX IF NOT EXISTS idx_revenue_snapshots_period ON revenue_snapshots(period, period_start);
