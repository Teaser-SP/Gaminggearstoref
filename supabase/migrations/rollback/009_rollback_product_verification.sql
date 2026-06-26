-- Rollback: Remove product verification fields
ALTER TABLE products
  DROP COLUMN IF EXISTS source_url,
  DROP COLUMN IF EXISTS source_domain,
  DROP COLUMN IF EXISTS verified_at,
  DROP COLUMN IF EXISTS verified_by,
  DROP COLUMN IF EXISTS verification_status;
