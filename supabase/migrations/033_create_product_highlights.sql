-- ============================================================
-- Migration: 033_create_product_highlights.sql
-- Module   : PIM Extension v1.0
-- Purpose  : Create product_highlights — short marketing
--            callouts displayed prominently on the storefront.
--            Examples: "Ultra-low latency", "70-hour battery"
-- Standard : src/imports/pasted_text/pim-extension-standard-v1.md
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.product_highlights (

    -- ── PIM Standard: identity ────────────────────────────
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id   UUID         NOT NULL
                     REFERENCES public.products(id)
                     ON DELETE CASCADE,

    -- ── Business columns ──────────────────────────────────
    -- The highlight text shown to the customer.
    -- Keep concise: aim for < 60 characters.
    -- Examples: "Ultra-low latency", "RGB Lighting",
    --           "Hot-swappable Switches", "70-hour Battery"
    highlight_text TEXT       NOT NULL,

    -- Optional icon identifier for the storefront UI.
    -- Resolved by the frontend component; stored as a slug.
    -- Examples: "zap", "battery", "wifi", "rgb", "weight"
    -- NULL = no icon displayed.
    icon_name    TEXT,

    -- ── PIM Standard: ordering & visibility ──────────────
    display_order INTEGER      NOT NULL DEFAULT 0,
    is_visible    BOOLEAN      NOT NULL DEFAULT TRUE,

    -- ── PIM Standard: provenance ──────────────────────────
    ai_generated  BOOLEAN      NOT NULL DEFAULT FALSE,

    -- ── PIM Standard: verification ────────────────────────
    verification_status TEXT   NOT NULL DEFAULT 'pending'
        CONSTRAINT chk_product_highlights_verification_status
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
    WHERE trigger_name        = 'trg_product_highlights_updated_at'
      AND event_object_table  = 'product_highlights'
      AND event_object_schema = 'public'
  ) THEN
    CREATE TRIGGER trg_product_highlights_updated_at
      BEFORE UPDATE ON public.product_highlights
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;

-- ── Indexes ───────────────────────────────────────────────────

-- Primary lookup: all highlights for a product in display order
CREATE INDEX IF NOT EXISTS idx_product_highlights_product_id
  ON public.product_highlights (product_id, display_order);

-- Verification queue
CREATE INDEX IF NOT EXISTS idx_product_highlights_verification_status
  ON public.product_highlights (verification_status)
  WHERE is_visible = TRUE;

-- ── RLS ───────────────────────────────────────────────────────

ALTER TABLE public.product_highlights ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_highlights_select ON public.product_highlights;
CREATE POLICY product_highlights_select
  ON public.product_highlights
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS product_highlights_delete ON public.product_highlights;
CREATE POLICY product_highlights_delete
  ON public.product_highlights
  FOR DELETE
  USING (true);

-- ── Verification ──────────────────────────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name   = 'product_highlights'
  ) THEN
    RAISE EXCEPTION 'Migration 033: product_highlights was not created';
  END IF;

  RAISE NOTICE 'Migration 033 complete: product_highlights created';
END $$;

COMMIT;
