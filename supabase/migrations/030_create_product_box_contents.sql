-- ============================================================
-- Migration: 030_create_product_box_contents.sql
-- Module   : PIM Extension v1.0
-- Purpose  : Create product_box_contents — every item
--            included inside the retail package.
-- Standard : src/imports/pasted_text/pim-extension-standard-v1.md
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.product_box_contents (

    -- ── PIM Standard: identity ────────────────────────────
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id   UUID         NOT NULL
                     REFERENCES public.products(id)
                     ON DELETE CASCADE,

    -- ── Business columns ──────────────────────────────────
    -- Human-readable name of the included item.
    -- Examples: "USB-C Cable", "Wireless Receiver", "User Manual"
    item_name    TEXT         NOT NULL,

    -- Number of this item in the box. NULL = unspecified.
    quantity     INTEGER      DEFAULT 1,

    -- Unit of measure when quantity alone is ambiguous.
    -- Examples: "pair", "set", "m" (metres of cable)
    unit         TEXT,

    -- Free-text notes visible to admins only (not the storefront).
    notes        TEXT,

    -- ── PIM Standard: ordering & visibility ──────────────
    display_order INTEGER      NOT NULL DEFAULT 0,
    is_visible    BOOLEAN      NOT NULL DEFAULT TRUE,

    -- ── PIM Standard: provenance ──────────────────────────
    ai_generated  BOOLEAN      NOT NULL DEFAULT FALSE,

    -- ── PIM Standard: verification ────────────────────────
    verification_status TEXT   NOT NULL DEFAULT 'pending'
        CONSTRAINT chk_product_box_contents_verification_status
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
    WHERE trigger_name        = 'trg_product_box_contents_updated_at'
      AND event_object_table  = 'product_box_contents'
      AND event_object_schema = 'public'
  ) THEN
    CREATE TRIGGER trg_product_box_contents_updated_at
      BEFORE UPDATE ON public.product_box_contents
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;

-- ── Indexes ───────────────────────────────────────────────────

-- Primary lookup: all box contents for a product, ordered
CREATE INDEX IF NOT EXISTS idx_product_box_contents_product_id
  ON public.product_box_contents (product_id, display_order);

-- Verification queue
CREATE INDEX IF NOT EXISTS idx_product_box_contents_verification_status
  ON public.product_box_contents (verification_status)
  WHERE is_visible = TRUE;

-- ── RLS ───────────────────────────────────────────────────────
-- Matches the pattern of existing PIM tables:
--   • SELECT is open (anon key can read; storefront uses this).
--   • DELETE is explicitly permitted so the repair workflow can
--     replace rows without requiring service-role key.
--   • INSERT / UPDATE rely on service-role bypass (no policy
--     needed for those operations from trusted backend callers).

ALTER TABLE public.product_box_contents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_box_contents_select ON public.product_box_contents;
CREATE POLICY product_box_contents_select
  ON public.product_box_contents
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS product_box_contents_delete ON public.product_box_contents;
CREATE POLICY product_box_contents_delete
  ON public.product_box_contents
  FOR DELETE
  USING (true);

-- ── Verification ──────────────────────────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name   = 'product_box_contents'
  ) THEN
    RAISE EXCEPTION 'Migration 030: product_box_contents was not created';
  END IF;

  RAISE NOTICE 'Migration 030 complete: product_box_contents created';
END $$;

COMMIT;
