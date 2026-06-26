-- Migration: Create Brands Table
-- Description: Product brands/manufacturers
-- Author: System
-- Date: 2026-06-01

-- Create brands table
CREATE TABLE IF NOT EXISTS brands (
    -- Primary key
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Brand details
    name VARCHAR(100) NOT NULL UNIQUE,
    slug VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,

    -- Media
    logo_url VARCHAR(500),
    website_url VARCHAR(500),

    -- Display
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    -- Soft delete support
    deleted_at TIMESTAMP WITH TIME ZONE,

    -- Constraints
    CONSTRAINT check_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
    CONSTRAINT check_website_url CHECK (website_url IS NULL OR website_url ~ '^https?://'),
    CONSTRAINT check_logo_url CHECK (logo_url IS NULL OR logo_url ~ '^https?://')
);

-- Add comments
COMMENT ON TABLE brands IS 'Product brands and manufacturers';
COMMENT ON COLUMN brands.slug IS 'URL-friendly identifier (lowercase, hyphens only)';
COMMENT ON COLUMN brands.website_url IS 'Brand official website';
COMMENT ON COLUMN brands.logo_url IS 'Brand logo image URL';
COMMENT ON COLUMN brands.display_order IS 'Sort order for display';
COMMENT ON COLUMN brands.deleted_at IS 'Timestamp for soft delete';

-- Create indexes
CREATE INDEX idx_brands_slug ON brands(slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_brands_is_active ON brands(is_active) WHERE deleted_at IS NULL;
CREATE INDEX idx_brands_display_order ON brands(display_order) WHERE deleted_at IS NULL;
CREATE INDEX idx_brands_created_at ON brands(created_at);
CREATE INDEX idx_brands_deleted_at ON brands(deleted_at);
CREATE INDEX idx_brands_name_search ON brands USING gin(to_tsvector('english', name)) WHERE deleted_at IS NULL;

-- Create trigger for updated_at
CREATE TRIGGER trigger_brands_updated_at
    BEFORE UPDATE ON brands
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Verification
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'brands') THEN
        RAISE EXCEPTION 'brands table not created';
    END IF;
    RAISE NOTICE 'brands table created successfully';
END $$;
