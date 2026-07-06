-- ============================================================
-- Migration: 026_normalize_product_specs.sql
-- Module    : Product Specifications
-- Purpose   : Backfill default values on rows that pre-date
--             the new columns added in migration 025
-- ============================================================

BEGIN;

UPDATE public.product_specs
SET
    spec_group          = COALESCE(spec_group,          'General'),
    display_order       = COALESCE(display_order,       0),
    ai_generated        = COALESCE(ai_generated,        FALSE),
    verification_status = COALESCE(verification_status, 'verified'),
    is_visible          = COALESCE(is_visible,          TRUE),
    updated_at          = NOW();

COMMIT;
