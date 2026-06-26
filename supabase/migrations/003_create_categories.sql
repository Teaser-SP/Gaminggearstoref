-- Migration: Create Categories Table
-- Description: Product categories with hierarchical structure
-- Author: System
-- Date: 2026-06-01

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
    -- Primary key
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Category details
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,

    -- Hierarchical structure
    parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,

    -- Media
    image_url VARCHAR(500),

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
    CONSTRAINT check_not_self_parent CHECK (id != parent_id)
);

-- Add comments
COMMENT ON TABLE categories IS 'Product categories with hierarchical support';
COMMENT ON COLUMN categories.slug IS 'URL-friendly identifier (lowercase, hyphens only)';
COMMENT ON COLUMN categories.parent_id IS 'Parent category for hierarchical structure';
COMMENT ON COLUMN categories.display_order IS 'Sort order for display';
COMMENT ON COLUMN categories.deleted_at IS 'Timestamp for soft delete';

-- Create indexes
CREATE INDEX idx_categories_slug ON categories(slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_categories_parent_id ON categories(parent_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_categories_is_active ON categories(is_active) WHERE deleted_at IS NULL;
CREATE INDEX idx_categories_display_order ON categories(display_order) WHERE deleted_at IS NULL;
CREATE INDEX idx_categories_created_at ON categories(created_at);
CREATE INDEX idx_categories_deleted_at ON categories(deleted_at);
CREATE INDEX idx_categories_name_search ON categories USING gin(to_tsvector('english', name)) WHERE deleted_at IS NULL;

-- Create trigger for updated_at
CREATE TRIGGER trigger_categories_updated_at
    BEFORE UPDATE ON categories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create function to prevent circular parent references
CREATE OR REPLACE FUNCTION check_category_hierarchy()
RETURNS TRIGGER AS $$
DECLARE
    current_parent_id UUID;
    depth INTEGER := 0;
    max_depth INTEGER := 10;
BEGIN
    -- If no parent, allow
    IF NEW.parent_id IS NULL THEN
        RETURN NEW;
    END IF;

    -- Check for circular reference
    current_parent_id := NEW.parent_id;

    WHILE current_parent_id IS NOT NULL AND depth < max_depth LOOP
        -- If we find ourselves, it's circular
        IF current_parent_id = NEW.id THEN
            RAISE EXCEPTION 'Circular category hierarchy detected';
        END IF;

        -- Get next parent
        SELECT parent_id INTO current_parent_id
        FROM categories
        WHERE id = current_parent_id;

        depth := depth + 1;
    END LOOP;

    -- Prevent excessive nesting
    IF depth >= max_depth THEN
        RAISE EXCEPTION 'Category hierarchy too deep (max % levels)', max_depth;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_check_category_hierarchy
    BEFORE INSERT OR UPDATE ON categories
    FOR EACH ROW
    WHEN (NEW.parent_id IS NOT NULL)
    EXECUTE FUNCTION check_category_hierarchy();

-- Verification
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'categories') THEN
        RAISE EXCEPTION 'categories table not created';
    END IF;
    RAISE NOTICE 'categories table created successfully';
END $$;
