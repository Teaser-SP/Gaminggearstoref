-- Migration: Product Verification Fields
-- Description: Adds data quality and source tracking fields to products table
-- Author: System
-- Date: 2026-06-17

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS source_url        TEXT,
  ADD COLUMN IF NOT EXISTS source_domain     TEXT,
  ADD COLUMN IF NOT EXISTS verified_at       TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS verified_by       UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'unverified'
                                               CHECK (verification_status IN ('unverified', 'verified', 'rejected', 'needs_review'));

CREATE INDEX IF NOT EXISTS idx_products_verification_status
  ON products (verification_status);

DO $$
BEGIN
  RAISE NOTICE 'Migration 009 complete: product verification fields added';
END $$;
