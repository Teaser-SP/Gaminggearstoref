-- ============================================================
-- Migration: 031_create_product_warranties.sql
-- Module   : PIM Extension v1.0
-- Purpose  : Create product_warranties — warranty terms
--            for a product, optionally per region.
-- Standard : src/imports/pasted_text/pim-extension-standard-v1.md
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.product_warranties (

    -- ── PIM Standard: identity ────────────────────────────
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id   UUID         NOT NULL
                     REFERENCES public.products(id)
                     ON DELETE CASCADE,

    -- ── Business columns ──────────────────────────────────
    -- Entity providing the warranty.
    -- Examples: "Logitech", "Corsair", "Authorized Reseller"
    provider     TEXT         NOT NULL,

    -- Classification of the warranty.
    -- Examples: "Limited", "Full", "Extended", "Manufacturer"
    warranty_type TEXT        NOT NULL,

    -- Duration expressed in whole months for consistent comparison.
    -- 12 = 1 year, 24 = 2 years, etc.
    duration_months INTEGER   NOT NULL,

    -- ISO 3166-1 alpha-2 region code, or NULL for global.
    -- Examples: "US", "EU", "IN"
    region       CHAR(2),

    -- Link to the full warranty terms document.
    terms_url    TEXT,

    -- Admin notes; not displayed on the storefront.
    notes        TEXT,

    -- ── PIM Standard: ordering & visibility ──────────────
    display_order INTEGER      NOT NULL DEFAULT 0,
    is_visible    BOOLEAN      NOT NULL DEFAULT TRUE,

    -- ── PIM Standard: provenance ──────────────────────────
    ai_generated  BOOLEAN      NOT NULL DEFAULT FALSE,

    -- ── PIM Standard: verification ────────────────────────
    verification_status TEXT   NOT NULL DEFAULT 'pending'
        CONSTRAINT chk_product_warranties_verification_status
            CHECK (verification_status IN (
                'pending','verified','approved',
                'rejected','superseded','archived'
            )),

    -- ── PIM Standard: timestamps ──────────────────────────
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()

);

-- ── Trigger: auto-update updated_at ──────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name        = 'trg_product_warranties_updated_at'
      AND event_object_table  = 'product_warranties'
      AND event_object_schema = 'public'
  ) THEN
    CREATE TRIGGER trg_product_warranties_updated_at
      BEFORE UPDATE ON public.product_warranties
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;

-- ── Indexes ───────────────────────────────────────────────────

-- Primary lookup: all warranties for a product
CREATE INDEX IF NOT EXISTS idx_product_warranties_product_id
  ON public.product_warranties (product_id, display_order);

-- Region filtering (find all US warranties, all EU warranties)
CREATE INDEX IF NOT EXISTS idx_product_warranties_region
  ON public.product_warranties (product_id, region);

-- Verification queue
CREATE INDEX IF NOT EXISTS idx_product_warranties_verification_status
  ON public.product_warranties (verification_status)
  WHERE is_visible = TRUE;

-- ── RLS ───────────────────────────────────────────────────────

ALTER TABLE public.product_warranties ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_warranties_select ON public.product_warranties;
CREATE POLICY product_warranties_select
  ON public.product_warranties
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS product_warranties_delete ON public.product_warranties;
CREATE POLICY product_warranties_delete
  ON public.product_warranties
  FOR DELETE
  USING (true);

-- ── Verification ──────────────────────────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name   = 'product_warranties'
  ) THEN
    RAISE EXCEPTION 'Migration 031: product_warranties was not created';
  END IF;

  RAISE NOTICE 'Migration 031 complete: product_warranties created';
END $$;

COMMIT;
