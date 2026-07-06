-- ============================================================
-- Migration: 028_normalize_product_features.sql
-- Module    : Product Features
-- Purpose   : Normalize legacy feature rows
-- ============================================================

BEGIN;

UPDATE public.product_features
SET
    feature_category    = COALESCE(feature_category,    'General'),
    feature_priority    = COALESCE(feature_priority,    display_order, 0),
    ai_generated        = COALESCE(ai_generated,        FALSE),
    verification_status = COALESCE(verification_status, 'verified'),
    is_visible          = COALESCE(is_visible,          TRUE),
    updated_at          = NOW();

COMMIT;
