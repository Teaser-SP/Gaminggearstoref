-- ============================================================
-- Migration: 029_pim_standardization.sql
-- Purpose  : Apply PIM Standard v1.0 to the four existing
--            PIM child tables.
-- Standard : src/imports/pasted_text/pim-standard-v1.md
-- Pre-flight: Live schema audited 2026-07-04. All changes
--             below are based exclusively on confirmed live
--             column presence, nullability, and constraints.
-- ============================================================
--
-- Tables affected:
--   public.product_prices
--   public.product_images
--   public.product_specs
--   public.product_features
--
-- This migration ONLY:
--   • Adds missing standard columns (product_prices)
--   • Sets missing NOT NULL constraints
--   • Sets missing DEFAULT values at the column level
--   • Adds missing CHECK constraints on verification_status
--   • Adds missing updated_at auto-triggers
--   • Adds missing indexes
--
-- This migration does NOT:
--   • Remove any column
--   • Rename any table or column
--   • Touch foreign keys (verified present and correct)
--   • Touch UNIQUE constraints (verified present and correct)
--   • Drop or recreate any existing constraint
--   • Touch any table outside the four listed above
-- ============================================================

BEGIN;

-- ============================================================
-- SHARED: ensure set_updated_at() exists
-- (originally created in migration 008; CREATE OR REPLACE
--  is idempotent and safe)
-- ============================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


-- ============================================================
-- 1. product_prices
-- ============================================================
-- Live audit result:
--   EXISTS  : id, product_id (UNIQUE), cost_price,
--             selling_price NOT NULL, sale_price, msrp,
--             supplier_price, profit_amount, profit_margin,
--             tax_rate, currency_code NOT NULL DEFAULT 'USD',
--             is_on_sale NOT NULL DEFAULT FALSE,
--             sale_start_at, sale_end_at,
--             created_at NOT NULL DEFAULT NOW(),
--             updated_at NOT NULL DEFAULT NOW()
--   MISSING : is_visible, ai_generated, verification_status,
--             updated_at trigger, verification_status index
--
-- Note: UNIQUE(product_id) already provides an implicit
--       B-tree index on product_id. No second index needed.
-- Note: product_prices is a 1:1 table; display_order is
--       omitted per the PIM standard exception.
-- ============================================================

ALTER TABLE public.product_prices
  ADD COLUMN IF NOT EXISTS is_visible
    BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE public.product_prices
  ADD COLUMN IF NOT EXISTS ai_generated
    BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.product_prices
  ADD COLUMN IF NOT EXISTS verification_status
    TEXT NOT NULL DEFAULT 'pending';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname    = 'chk_product_prices_verification_status'
      AND conrelid   = 'public.product_prices'::regclass
  ) THEN
    ALTER TABLE public.product_prices
      ADD CONSTRAINT chk_product_prices_verification_status
        CHECK (verification_status IN (
          'pending','verified','approved',
          'rejected','superseded','archived'
        ));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name        = 'trg_product_prices_updated_at'
      AND event_object_table  = 'product_prices'
      AND event_object_schema = 'public'
  ) THEN
    CREATE TRIGGER trg_product_prices_updated_at
      BEFORE UPDATE ON public.product_prices
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;

-- Index on verification_status (product_id index already
-- provided by the UNIQUE constraint on product_id)
CREATE INDEX IF NOT EXISTS idx_product_prices_verification_status
  ON public.product_prices (verification_status);


-- ============================================================
-- 2. product_images
-- ============================================================
-- Live audit result:
--   EXISTS  : id, product_id (FK CASCADE), image_url,
--             is_primary NOT NULL DEFAULT FALSE,
--             display_order (nullable, no column default),
--             image_type (nullable), source_type (nullable),
--             verification_status (nullable, unconstrained),
--             ai_generated (nullable), is_visible (nullable),
--             created_at NOT NULL DEFAULT NOW(),
--             updated_at (nullable, no column default)
--   MISSING : NOT NULL on is_visible, ai_generated, updated_at;
--             DEFAULT on display_order, updated_at at column level;
--             CHECK on verification_status;
--             updated_at trigger; standard indexes
-- ============================================================

-- Backfill NULLs before hardening (safety-net: normalize
-- migrations 022–024 should have filled these already)
UPDATE public.product_images
  SET is_visible   = TRUE  WHERE is_visible   IS NULL;
UPDATE public.product_images
  SET ai_generated = FALSE WHERE ai_generated IS NULL;
UPDATE public.product_images
  SET updated_at   = NOW() WHERE updated_at   IS NULL;
UPDATE public.product_images
  SET display_order = 0    WHERE display_order IS NULL;

-- Normalize any verification_status value that would violate
-- the upcoming CHECK constraint
UPDATE public.product_images
  SET verification_status = 'pending'
  WHERE verification_status IS NULL
     OR verification_status NOT IN (
          'pending','verified','approved',
          'rejected','superseded','archived'
        );

-- Harden columns to NOT NULL and set column-level defaults
ALTER TABLE public.product_images
  ALTER COLUMN is_visible    SET NOT NULL,
  ALTER COLUMN is_visible    SET DEFAULT TRUE,
  ALTER COLUMN ai_generated  SET NOT NULL,
  ALTER COLUMN ai_generated  SET DEFAULT FALSE,
  ALTER COLUMN updated_at    SET NOT NULL,
  ALTER COLUMN updated_at    SET DEFAULT NOW(),
  ALTER COLUMN display_order SET DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname    = 'chk_product_images_verification_status'
      AND conrelid   = 'public.product_images'::regclass
  ) THEN
    ALTER TABLE public.product_images
      ADD CONSTRAINT chk_product_images_verification_status
        CHECK (verification_status IN (
          'pending','verified','approved',
          'rejected','superseded','archived'
        ));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name        = 'trg_product_images_updated_at'
      AND event_object_table  = 'product_images'
      AND event_object_schema = 'public'
  ) THEN
    CREATE TRIGGER trg_product_images_updated_at
      BEFORE UPDATE ON public.product_images
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_product_images_product_id
  ON public.product_images (product_id, display_order);

CREATE INDEX IF NOT EXISTS idx_product_images_is_primary
  ON public.product_images (product_id)
  WHERE is_primary = TRUE;

CREATE INDEX IF NOT EXISTS idx_product_images_verification_status
  ON public.product_images (verification_status)
  WHERE is_visible = TRUE;


-- ============================================================
-- 3. product_specs
-- ============================================================
-- Live audit result:
--   EXISTS  : id, product_id (FK CASCADE), spec_key NOT NULL,
--             spec_value NOT NULL, spec_group (nullable),
--             unit (nullable), display_order (nullable),
--             ai_generated (nullable),
--             verification_status (nullable, unconstrained),
--             is_visible (nullable),
--             created_at NOT NULL DEFAULT NOW(),
--             updated_at (nullable, no column default)
--   MISSING : NOT NULL on is_visible, ai_generated, updated_at;
--             DEFAULT on display_order, spec_group, updated_at;
--             CHECK on verification_status;
--             updated_at trigger; standard indexes
-- ============================================================

UPDATE public.product_specs
  SET is_visible    = TRUE       WHERE is_visible    IS NULL;
UPDATE public.product_specs
  SET ai_generated  = FALSE      WHERE ai_generated  IS NULL;
UPDATE public.product_specs
  SET updated_at    = NOW()      WHERE updated_at    IS NULL;
UPDATE public.product_specs
  SET display_order = 0          WHERE display_order  IS NULL;
UPDATE public.product_specs
  SET spec_group    = 'General'  WHERE spec_group     IS NULL;
UPDATE public.product_specs
  SET verification_status = 'pending'
  WHERE verification_status IS NULL
     OR verification_status NOT IN (
          'pending','verified','approved',
          'rejected','superseded','archived'
        );

ALTER TABLE public.product_specs
  ALTER COLUMN is_visible    SET NOT NULL,
  ALTER COLUMN is_visible    SET DEFAULT TRUE,
  ALTER COLUMN ai_generated  SET NOT NULL,
  ALTER COLUMN ai_generated  SET DEFAULT FALSE,
  ALTER COLUMN updated_at    SET NOT NULL,
  ALTER COLUMN updated_at    SET DEFAULT NOW(),
  ALTER COLUMN display_order SET DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname    = 'chk_product_specs_verification_status'
      AND conrelid   = 'public.product_specs'::regclass
  ) THEN
    ALTER TABLE public.product_specs
      ADD CONSTRAINT chk_product_specs_verification_status
        CHECK (verification_status IN (
          'pending','verified','approved',
          'rejected','superseded','archived'
        ));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name        = 'trg_product_specs_updated_at'
      AND event_object_table  = 'product_specs'
      AND event_object_schema = 'public'
  ) THEN
    CREATE TRIGGER trg_product_specs_updated_at
      BEFORE UPDATE ON public.product_specs
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_product_specs_product_id
  ON public.product_specs (product_id, display_order);

CREATE INDEX IF NOT EXISTS idx_product_specs_group
  ON public.product_specs (product_id, spec_group);

CREATE INDEX IF NOT EXISTS idx_product_specs_verification_status
  ON public.product_specs (verification_status)
  WHERE is_visible = TRUE;


-- ============================================================
-- 4. product_features
-- ============================================================
-- Live audit result:
--   EXISTS  : id, product_id (FK CASCADE), feature_text NOT NULL,
--             feature_category (nullable), feature_priority (nullable),
--             display_order (nullable),
--             ai_generated (nullable),
--             verification_status (nullable, unconstrained),
--             is_visible (nullable),
--             created_at (no confirmed default),
--             updated_at (nullable, no column default)
--   MISSING : NOT NULL on is_visible, ai_generated, updated_at;
--             DEFAULT on display_order, feature_priority,
--             feature_category, updated_at;
--             CHECK on verification_status;
--             updated_at trigger;
--             ALL indexes (none existed in any migration)
-- ============================================================

UPDATE public.product_features
  SET is_visible        = TRUE       WHERE is_visible       IS NULL;
UPDATE public.product_features
  SET ai_generated      = FALSE      WHERE ai_generated     IS NULL;
UPDATE public.product_features
  SET updated_at        = NOW()      WHERE updated_at       IS NULL;
UPDATE public.product_features
  SET display_order     = 0          WHERE display_order    IS NULL;
UPDATE public.product_features
  SET feature_priority  = 0          WHERE feature_priority IS NULL;
-- UPDATE public.product_features
-- SET feature_category  = 'General'  WHERE feature_category IS NULL;
UPDATE public.product_features
  SET verification_status = 'pending'
  WHERE verification_status IS NULL
     OR verification_status NOT IN (
          'pending','verified','approved',
          'rejected','superseded','archived'
        );

ALTER TABLE public.product_features
  ALTER COLUMN is_visible       SET NOT NULL,
  ALTER COLUMN is_visible       SET DEFAULT TRUE,
  ALTER COLUMN ai_generated     SET NOT NULL,
  ALTER COLUMN ai_generated     SET DEFAULT FALSE,
  ALTER COLUMN updated_at       SET NOT NULL,
  ALTER COLUMN updated_at       SET DEFAULT NOW(),
  ALTER COLUMN display_order    SET DEFAULT 0,
  ALTER COLUMN feature_priority SET DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname    = 'chk_product_features_verification_status'
      AND conrelid   = 'public.product_features'::regclass
  ) THEN
    ALTER TABLE public.product_features
      ADD CONSTRAINT chk_product_features_verification_status
        CHECK (verification_status IN (
          'pending','verified','approved',
          'rejected','superseded','archived'
        ));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name        = 'trg_product_features_updated_at'
      AND event_object_table  = 'product_features'
      AND event_object_schema = 'public'
  ) THEN
    CREATE TRIGGER trg_product_features_updated_at
      BEFORE UPDATE ON public.product_features
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;

-- product_features had no indexes in any previous migration
CREATE INDEX IF NOT EXISTS idx_product_features_product_id
  ON public.product_features (product_id, display_order);

CREATE INDEX IF NOT EXISTS idx_product_features_priority
  ON public.product_features (product_id, feature_priority);

CREATE INDEX IF NOT EXISTS idx_product_features_verification_status
  ON public.product_features (verification_status)
  WHERE is_visible = TRUE;


-- ============================================================
-- VERIFICATION
-- ============================================================

DO $$
DECLARE v_err TEXT := '';
BEGIN
  -- New columns on product_prices
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='product_prices' AND column_name='is_visible')
    THEN v_err := v_err || 'product_prices.is_visible missing; '; END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='product_prices' AND column_name='ai_generated')
    THEN v_err := v_err || 'product_prices.ai_generated missing; '; END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='product_prices' AND column_name='verification_status')
    THEN v_err := v_err || 'product_prices.verification_status missing; '; END IF;

  -- Triggers
  IF NOT EXISTS (SELECT 1 FROM information_schema.triggers WHERE trigger_name='trg_product_prices_updated_at'   AND event_object_schema='public')
    THEN v_err := v_err || 'trigger product_prices missing; '; END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.triggers WHERE trigger_name='trg_product_images_updated_at'   AND event_object_schema='public')
    THEN v_err := v_err || 'trigger product_images missing; '; END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.triggers WHERE trigger_name='trg_product_specs_updated_at'    AND event_object_schema='public')
    THEN v_err := v_err || 'trigger product_specs missing; '; END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.triggers WHERE trigger_name='trg_product_features_updated_at' AND event_object_schema='public')
    THEN v_err := v_err || 'trigger product_features missing; '; END IF;

  IF v_err <> '' THEN
    RAISE EXCEPTION 'Migration 029 verification failed: %', v_err;
  END IF;

  RAISE NOTICE 'Migration 029 complete — PIM Standard v1.0 applied to product_prices, product_images, product_specs, product_features';
END $$;

COMMIT;
