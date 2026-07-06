-- ============================================================
-- Migration: 022_expand_product_images.sql
-- Module    : Images
-- Purpose   : Add classification and metadata columns to
--             product_images before migrating legacy URLs
-- ============================================================

BEGIN;

ALTER TABLE public.product_images
    ADD COLUMN IF NOT EXISTS image_type          TEXT;

ALTER TABLE public.product_images
    ADD COLUMN IF NOT EXISTS source_type         TEXT;

ALTER TABLE public.product_images
    ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'pending';

ALTER TABLE public.product_images
    ADD COLUMN IF NOT EXISTS ai_generated        BOOLEAN DEFAULT FALSE;

ALTER TABLE public.product_images
    ADD COLUMN IF NOT EXISTS is_visible          BOOLEAN DEFAULT TRUE;

ALTER TABLE public.product_images
    ADD COLUMN IF NOT EXISTS updated_at          TIMESTAMPTZ DEFAULT NOW();

COMMIT;
