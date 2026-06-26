-- Migration: Seed Initial Data
-- Description: Insert initial data for development and testing
-- Author: System
-- Date: 2026-06-01
-- Note: This is optional for production

-- Insert sample categories (only if table is empty)
INSERT INTO categories (name, slug, description, display_order, is_active)
SELECT * FROM (VALUES
    ('Electronics', 'electronics', 'Electronic devices and accessories', 1, true),
    ('Computers', 'computers', 'Desktop and laptop computers', 2, true),
    ('Mobile Devices', 'mobile-devices', 'Smartphones and tablets', 3, true),
    ('Audio', 'audio', 'Headphones, speakers, and audio equipment', 4, true),
    ('Home & Kitchen', 'home-kitchen', 'Home and kitchen appliances', 5, true)
) AS v(name, slug, description, display_order, is_active)
WHERE NOT EXISTS (SELECT 1 FROM categories LIMIT 1);

-- Insert sample brands (only if table is empty)
INSERT INTO brands (name, slug, description, website_url, display_order, is_active)
SELECT * FROM (VALUES
    ('Apple', 'apple', 'Technology and consumer electronics', 'https://www.apple.com', 1, true),
    ('Samsung', 'samsung', 'Electronics and mobile devices', 'https://www.samsung.com', 2, true),
    ('Sony', 'sony', 'Electronics and entertainment', 'https://www.sony.com', 3, true),
    ('Microsoft', 'microsoft', 'Software and hardware products', 'https://www.microsoft.com', 4, true),
    ('Dell', 'dell', 'Computers and technology solutions', 'https://www.dell.com', 5, true)
) AS v(name, slug, description, website_url, display_order, is_active)
WHERE NOT EXISTS (SELECT 1 FROM brands LIMIT 1);

-- Create hierarchical categories
DO $$
DECLARE
    electronics_id UUID;
    computers_id UUID;
BEGIN
    -- Get parent IDs
    SELECT id INTO electronics_id FROM categories WHERE slug = 'electronics';
    SELECT id INTO computers_id FROM categories WHERE slug = 'computers';

    -- Add subcategories under Electronics (only if they don't exist)
    IF NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'laptops') THEN
        INSERT INTO categories (name, slug, description, parent_id, display_order, is_active)
        VALUES ('Laptops', 'laptops', 'Portable computers', computers_id, 1, true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'desktops') THEN
        INSERT INTO categories (name, slug, description, parent_id, display_order, is_active)
        VALUES ('Desktops', 'desktops', 'Desktop computers', computers_id, 2, true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'smartphones') THEN
        INSERT INTO categories (name, slug, description, parent_id, display_order, is_active)
        SELECT 'Smartphones', 'smartphones', 'Mobile phones', id, 1, true
        FROM categories WHERE slug = 'mobile-devices';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'tablets') THEN
        INSERT INTO categories (name, slug, description, parent_id, display_order, is_active)
        SELECT 'Tablets', 'tablets', 'Tablet devices', id, 2, true
        FROM categories WHERE slug = 'mobile-devices';
    END IF;

    RAISE NOTICE 'Seed data inserted successfully';
END $$;

-- Verification
DO $$
DECLARE
    category_count INTEGER;
    brand_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO category_count FROM categories WHERE deleted_at IS NULL;
    SELECT COUNT(*) INTO brand_count FROM brands WHERE deleted_at IS NULL;

    RAISE NOTICE 'Categories created: %', category_count;
    RAISE NOTICE 'Brands created: %', brand_count;

    IF category_count = 0 THEN
        RAISE WARNING 'No categories were seeded';
    END IF;

    IF brand_count = 0 THEN
        RAISE WARNING 'No brands were seeded';
    END IF;
END $$;
