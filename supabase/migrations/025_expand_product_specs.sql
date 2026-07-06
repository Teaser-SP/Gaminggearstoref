-- ============================================================
-- Migration: 025_expand_product_specs.sql
-- Module    : Product Specifications
-- Purpose   : Expand product_specs to V1 schema
-- ============================================================

BEGIN;

ALTER TABLE public.product_specs
    ADD COLUMN IF NOT EXISTS spec_group          TEXT;

ALTER TABLE public.product_specs
    ADD COLUMN IF NOT EXISTS unit                TEXT;

ALTER TABLE public.product_specs
    ADD COLUMN IF NOT EXISTS display_order       INTEGER DEFAULT 0;

ALTER TABLE public.product_specs
    ADD COLUMN IF NOT EXISTS ai_generated        BOOLEAN DEFAULT FALSE;

ALTER TABLE public.product_specs
    ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'pending';

ALTER TABLE public.product_specs
    ADD COLUMN IF NOT EXISTS is_visible          BOOLEAN DEFAULT TRUE;

ALTER TABLE public.product_specs
    ADD COLUMN IF NOT EXISTS updated_at          TIMESTAMPTZ DEFAULT NOW();

COMMIT;
