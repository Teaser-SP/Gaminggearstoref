-- Rollback: Brands Table
-- Description: Remove brands table and related objects
-- Author: System
-- Date: 2026-06-01

-- Drop triggers
DROP TRIGGER IF EXISTS trigger_brands_updated_at ON brands;

-- Drop indexes
DROP INDEX IF EXISTS idx_brands_name_search;
DROP INDEX IF EXISTS idx_brands_deleted_at;
DROP INDEX IF EXISTS idx_brands_created_at;
DROP INDEX IF EXISTS idx_brands_display_order;
DROP INDEX IF EXISTS idx_brands_is_active;
DROP INDEX IF EXISTS idx_brands_slug;

-- Drop table
DROP TABLE IF EXISTS brands;

-- Verification
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'brands') THEN
        RAISE EXCEPTION 'brands table still exists';
    END IF;
    RAISE NOTICE 'brands rollback completed';
END $$;
