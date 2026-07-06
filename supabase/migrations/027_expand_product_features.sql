-- ============================================================
-- Migration: 027_expand_product_features.sql
-- Module    : Product Features
-- Purpose   : Expand product_features to V1 schema
-- ============================================================

BEGIN;

ALTER TABLE public.product_features
    ADD COLUMN IF NOT EXISTS feature_category    TEXT;

ALTER TABLE public.product_features
    ADD COLUMN IF NOT EXISTS feature_priority    INTEGER DEFAULT 0;

ALTER TABLE public.product_features
    ADD COLUMN IF NOT EXISTS ai_generated        BOOLEAN DEFAULT FALSE;

ALTER TABLE public.product_features
    ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'pending';

ALTER TABLE public.product_features
    ADD COLUMN IF NOT EXISTS is_visible          BOOLEAN DEFAULT TRUE;

ALTER TABLE public.product_features
    ADD COLUMN IF NOT EXISTS updated_at          TIMESTAMPTZ DEFAULT NOW();

COMMIT;
