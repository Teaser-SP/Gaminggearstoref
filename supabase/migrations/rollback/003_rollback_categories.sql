-- Rollback: Categories Table
-- Description: Remove categories table and related objects
-- Author: System
-- Date: 2026-06-01

-- Drop triggers
DROP TRIGGER IF EXISTS trigger_check_category_hierarchy ON categories;
DROP TRIGGER IF EXISTS trigger_categories_updated_at ON categories;

-- Drop functions
DROP FUNCTION IF EXISTS check_category_hierarchy();

-- Drop indexes
DROP INDEX IF EXISTS idx_categories_name_search;
DROP INDEX IF EXISTS idx_categories_deleted_at;
DROP INDEX IF EXISTS idx_categories_created_at;
DROP INDEX IF EXISTS idx_categories_display_order;
DROP INDEX IF EXISTS idx_categories_is_active;
DROP INDEX IF EXISTS idx_categories_parent_id;
DROP INDEX IF EXISTS idx_categories_slug;

-- Drop table
DROP TABLE IF EXISTS categories;

-- Verification
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'categories') THEN
        RAISE EXCEPTION 'categories table still exists';
    END IF;
    RAISE NOTICE 'categories rollback completed';
END $$;
