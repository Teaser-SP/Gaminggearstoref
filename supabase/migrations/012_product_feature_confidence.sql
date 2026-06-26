-- Migration: Add feature_confidence column and product_features DELETE policy
-- Required by Batch Repair Workflow Phase 3.5C.3

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS feature_confidence NUMERIC(5,2) DEFAULT 0
    CHECK (feature_confidence BETWEEN 0 AND 100);

-- Allow the anon/service-role client to delete rows when replacing features.
-- Without this policy DELETE returns 403 and inserts accumulate instead of replacing.
CREATE POLICY IF NOT EXISTS product_features_delete ON product_features
  FOR DELETE USING (true);

-- Refresh the repair overview view to include feature_confidence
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
  p.feature_confidence,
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
  COUNT(DISTINCT pi.id)   AS images_count,
  COUNT(DISTINCT pf.id)   AS features_count
FROM products p
LEFT JOIN categories c       ON p.category_id = c.id
LEFT JOIN product_specs ps   ON ps.product_id = p.id
LEFT JOIN product_images pi  ON pi.product_id = p.id
LEFT JOIN product_features pf ON pf.product_id = p.id
GROUP BY p.id, c.name;

DO $$
BEGIN
  RAISE NOTICE 'Migration 012 complete: feature_confidence column + product_features DELETE policy added';
END $$;
