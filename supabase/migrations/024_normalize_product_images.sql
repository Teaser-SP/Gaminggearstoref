-- ============================================================
-- Migration: 024_normalize_product_images.sql
-- Module    : Images
-- Purpose   : Backfill default values on rows that pre-date
--             the new columns added in migration 022
-- ============================================================

BEGIN;

UPDATE public.product_images
SET
    image_type          = COALESCE(image_type,          'front'),
    source_type         = COALESCE(source_type,         'legacy'),
    verification_status = COALESCE(verification_status, 'verified'),
    ai_generated        = COALESCE(ai_generated,        FALSE),
    is_visible          = COALESCE(is_visible,          TRUE),
    updated_at          = NOW();

COMMIT;
