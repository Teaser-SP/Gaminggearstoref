-- Rollback: Seed Initial Data
-- Description: Remove seeded data
-- Author: System
-- Date: 2026-06-01

-- Delete seeded brands
DELETE FROM brands
WHERE slug IN ('apple', 'samsung', 'sony', 'microsoft', 'dell');

-- Delete seeded categories (children first due to FK)
DELETE FROM categories
WHERE slug IN ('laptops', 'desktops', 'smartphones', 'tablets');

DELETE FROM categories
WHERE slug IN ('electronics', 'computers', 'mobile-devices', 'audio', 'home-kitchen');

-- Verification
DO $$
BEGIN
    RAISE NOTICE 'Seed data rollback completed';
END $$;
