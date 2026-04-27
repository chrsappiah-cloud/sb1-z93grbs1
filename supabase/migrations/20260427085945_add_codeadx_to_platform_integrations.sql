/*
  # Add CodeADX to platform_integrations allowed platforms

  Extends the platform CHECK constraint to include 'codeadx' so the
  CodeADX promo code marketplace account can be stored alongside other
  platform connections.

  ## Changes
  - Drops and recreates the `platform` CHECK constraint on `platform_integrations`
    to include 'codeadx'
*/

DO $$
BEGIN
  -- Drop existing constraint if present
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'platform_integrations'
      AND constraint_type = 'CHECK'
      AND constraint_name LIKE '%platform%'
  ) THEN
    ALTER TABLE platform_integrations
      DROP CONSTRAINT IF EXISTS platform_integrations_platform_check;
  END IF;

  -- Re-add with codeadx included
  ALTER TABLE platform_integrations
    ADD CONSTRAINT platform_integrations_platform_check
    CHECK (platform IN (
      'rss_com','spotify','apple_podcasts','google_podcasts','amazon_music',
      'youtube','twitter_x','linkedin','facebook','instagram','tiktok',
      'threads','bluesky','mastodon','newsletter','codeadx'
    ));
END $$;
