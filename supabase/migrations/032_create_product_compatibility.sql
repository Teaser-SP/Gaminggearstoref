-- ============================================================
-- Migration: 032_create_product_compatibility.sql
-- Module   : PIM Extension v1.0
-- Purpose  : Create product_compatibility — each row records
--            one compatibility claim for a product.
--            Examples: OS, console, accessory, software.
-- Standard : src/imports/pasted_text/pim-extension-standard-v1.md
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.product_compatibility (

    -- ── PIM Standard: identity ────────────────────────────
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id   UUID         NOT NULL
                     REFERENCES public.products(id)
                     ON DELETE CASCADE,

    -- ── Business columns ──────────────────────────────────
    -- Category of the compatibility claim.
    -- Constrained to prevent free-text drift across products.
    compatibility_type TEXT   NOT NULL
        CONSTRAINT chk_product_compatibility_type
            CHECK (compatibility_type IN (
                'os',
                'console',
                'accessory',
                'software',
                'hardware',
                'other'
            )),

    -- The specific compatible item.
    -- Examples: "Windows 11", "PlayStation 5", "iCUE", "Logitech PowerPlay"
    compatibility_value TEXT  NOT NULL,

    -- Optional clarifying note.
    -- Example: "Requires firmware v2.0 or later"
    notes        TEXT,

    -- ── PIM Standard: ordering & visibility ──────────────
    display_order INTEGER      NOT NULL DEFAULT 0,
    is_visible    BOOLEAN      NOT NULL DEFAULT TRUE,

    -- ── PIM Standard: provenance ──────────────────────────
    ai_generated  BOOLEAN      NOT NULL DEFAULT FALSE,

    -- ── PIM Standard: verification ────────────────────────
    verification_status TEXT   NOT NULL DEFAULT 'pending'
        CONSTRAINT chk_product_compatibility_verification_status
            CHECK (verification_status IN (
                'pending','verified','approved',
                'rejected','superseded','archived'
            )),

    -- ── PIM Standard: timestamps ──────────────────────────
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    -- ── Uniqueness ────────────────────────────────────────
    -- Prevent duplicate (type, value) pairs for the same product.
    CONSTRAINT uq_product_compatibility_type_value
        UNIQUE (product_id, compatibility_type, compatibility_value)

);

-- ── Trigger: auto-update updated_at ──────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name        = 'trg_product_compatibility_updated_at'
      AND event_object_table  = 'product_compatibility'
      AND event_object_schema = 'public'
  ) THEN
    CREATE TRIGGER trg_product_compatibility_updated_at
      BEFORE UPDATE ON public.product_compatibility
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;

-- ── Indexes ───────────────────────────────────────────────────

-- Primary lookup: all compatibility rows for a product
CREATE INDEX IF NOT EXISTS idx_product_compatibility_product_id
  ON public.product_compatibility (product_id, display_order);

-- Type filtering: find all OS-compatible products, all console-compatible, etc.
CREATE INDEX IF NOT EXISTS idx_product_compatibility_type
  ON public.product_compatibility (compatibility_type, compatibility_value);

-- Verification queue
CREATE INDEX IF NOT EXISTS idx_product_compatibility_verification_status
  ON public.product_compatibility (verification_status)
  WHERE is_visible = TRUE;

-- ── RLS ───────────────────────────────────────────────────────

ALTER TABLE public.product_compatibility ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_compatibility_select ON public.product_compatibility;
CREATE POLICY product_compatibility_select
  ON public.product_compatibility
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS product_compatibility_delete ON public.product_compatibility;
CREATE POLICY product_compatibility_delete
  ON public.product_compatibility
  FOR DELETE
  USING (true);

-- ── Verification ──────────────────────────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name   = 'product_compatibility'
  ) THEN
    RAISE EXCEPTION 'Migration 032: product_compatibility was not created';
  END IF;

  RAISE NOTICE 'Migration 032 complete: product_compatibility created';
END $$;

COMMIT;
