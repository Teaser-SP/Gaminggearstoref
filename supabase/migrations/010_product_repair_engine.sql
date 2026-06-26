-- Migration: Product Repair Engine
-- Description: Adds confidence scoring, repair tracking, duplicate detection,
--              and category mismatch flagging for the self-healing catalog system
-- Author: System
-- Date: 2026-06-17

-- ─── Confidence & Repair Columns ─────────────────────────────────────────────

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS image_confidence       NUMERIC(5,2) DEFAULT 0 CHECK (image_confidence BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS spec_confidence        NUMERIC(5,2) DEFAULT 0 CHECK (spec_confidence BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS description_confidence NUMERIC(5,2) DEFAULT 0 CHECK (description_confidence BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS source_confidence      NUMERIC(5,2) DEFAULT 0 CHECK (source_confidence BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS overall_confidence     NUMERIC(5,2) DEFAULT 0 CHECK (overall_confidence BETWEEN 0 AND 100),

  ADD COLUMN IF NOT EXISTS duplicate_image        BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS category_mismatch      BOOLEAN DEFAULT FALSE,

  ADD COLUMN IF NOT EXISTS last_repair_at         TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS repair_status          TEXT DEFAULT 'pending'
                                                  CHECK (repair_status IN ('pending','repairing','repaired','failed')),
  ADD COLUMN IF NOT EXISTS repair_notes           TEXT,

  ADD COLUMN IF NOT EXISTS extracted_source_url   TEXT,
  ADD COLUMN IF NOT EXISTS extracted_images       JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS extracted_specs        JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS extracted_description  TEXT;

-- ─── Repair Log Table ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS product_repair_log (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  repair_type   TEXT NOT NULL,   -- 'image' | 'spec' | 'description' | 'source' | 'full'
  repair_action TEXT NOT NULL,   -- 'replaced' | 'flagged' | 'skipped' | 'failed'
  old_value     TEXT,
  new_value     TEXT,
  confidence    NUMERIC(5,2),
  notes         TEXT,
  repaired_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_repair_log_product_id ON product_repair_log (product_id);
CREATE INDEX IF NOT EXISTS idx_repair_log_repaired_at ON product_repair_log (repaired_at DESC);

-- ─── Indexes for Repair Engine Queries ───────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_products_overall_confidence ON products (overall_confidence);
CREATE INDEX IF NOT EXISTS idx_products_duplicate_image    ON products (duplicate_image) WHERE duplicate_image = TRUE;
CREATE INDEX IF NOT EXISTS idx_products_category_mismatch  ON products (category_mismatch) WHERE category_mismatch = TRUE;
CREATE INDEX IF NOT EXISTS idx_products_repair_status      ON products (repair_status);

-- ─── Helper View: Repair Dashboard ───────────────────────────────────────────

CREATE OR REPLACE VIEW product_repair_overview AS
SELECT
  p.id,
  p.name,
  p.brand,
  c.name                  AS category,
  p.image_url,
  p.source_url,
  p.source_domain,
  p.verification_status,
  p.repair_status,
  p.image_confidence,
  p.spec_confidence,
  p.description_confidence,
  p.source_confidence,
  p.overall_confidence,
  p.duplicate_image,
  p.category_mismatch,
  p.last_repair_at,
  p.repair_notes,
  p.extracted_source_url,
  p.extracted_images,
  p.extracted_specs,
  p.extracted_description,
  COUNT(DISTINCT ps.id)   AS specs_count,
  COUNT(DISTINCT pi.id)   AS images_count
FROM products p
LEFT JOIN categories c  ON p.category_id = c.id
LEFT JOIN product_specs ps ON ps.product_id = p.id
LEFT JOIN product_images pi ON pi.product_id = p.id
GROUP BY p.id, c.name;

DO $$
BEGIN
  RAISE NOTICE 'Migration 010 complete: product repair engine columns and tables added';
END $$;
