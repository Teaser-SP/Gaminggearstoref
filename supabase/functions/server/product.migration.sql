-- =============================================================================
-- Product Domain Migration
-- Adds status workflow, soft delete, and audit columns to the products table.
-- Creates product_specs, product_images, product_tags, product_status_history.
-- Idempotent: safe to run multiple times.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Extend products table with new columns
-- ---------------------------------------------------------------------------

ALTER TABLE IF EXISTS products
  ADD COLUMN IF NOT EXISTS short_description     TEXT,
  ADD COLUMN IF NOT EXISTS status                VARCHAR(20)  NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS deleted_at            TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deleted_by            UUID         REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS published_at          TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS view_count            INTEGER      NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS track_inventory       BOOLEAN      NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS allow_backorder       BOOLEAN      NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS warranty              VARCHAR(200),
  ADD COLUMN IF NOT EXISTS features              JSONB        NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS created_by            UUID         REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_by            UUID         REFERENCES auth.users(id) ON DELETE SET NULL;

-- Add status constraint (run in DO block so it's idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'products' AND constraint_name = 'products_status_check'
  ) THEN
    ALTER TABLE products
      ADD CONSTRAINT products_status_check
        CHECK (status IN ('draft', 'pending', 'approved', 'published', 'archived'));
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 2. product_specs — structured key-value specifications
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS product_specs (
  id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID         NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  spec_key      VARCHAR(100) NOT NULL,
  spec_value    VARCHAR(500) NOT NULL,
  spec_group    VARCHAR(100),
  display_order INTEGER      NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Prevent duplicate keys within the same product
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'product_specs' AND constraint_name = 'uq_product_specs_product_key'
  ) THEN
    ALTER TABLE product_specs
      ADD CONSTRAINT uq_product_specs_product_key UNIQUE (product_id, spec_key);
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 3. product_images — relational image management
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS product_images (
  id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID         NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url           VARCHAR(500) NOT NULL,
  alt_text      VARCHAR(200),
  is_primary    BOOLEAN      NOT NULL DEFAULT FALSE,
  display_order INTEGER      NOT NULL DEFAULT 0,
  width         INTEGER,
  height        INTEGER,
  file_size     INTEGER,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 4. product_tags — normalized tags
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS product_tags (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID        NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  tag        VARCHAR(50) NOT NULL,
  UNIQUE (product_id, tag)
);

-- ---------------------------------------------------------------------------
-- 5. product_status_history — full audit trail of status transitions
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS product_status_history (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id       UUID        NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  from_status      VARCHAR(20),
  to_status        VARCHAR(20) NOT NULL,
  changed_by       UUID        NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  reason           TEXT,
  moderator_notes  TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 6. Indexes — products table
-- ---------------------------------------------------------------------------

-- Slug lookup (already unique if created with UNIQUE constraint)
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug
  ON products (slug)
  WHERE deleted_at IS NULL;

-- Status filtering (most common admin filter)
CREATE INDEX IF NOT EXISTS idx_products_status
  ON products (status)
  WHERE deleted_at IS NULL;

-- Category browsing
CREATE INDEX IF NOT EXISTS idx_products_category_id
  ON products (category_id)
  WHERE deleted_at IS NULL;

-- Brand browsing
CREATE INDEX IF NOT EXISTS idx_products_brand_id
  ON products (brand_id)
  WHERE deleted_at IS NULL;

-- Active published products (customer-facing hot path)
CREATE INDEX IF NOT EXISTS idx_products_published_active
  ON products (created_at DESC)
  WHERE status = 'published' AND is_active = TRUE AND deleted_at IS NULL;

-- Featured products
CREATE INDEX IF NOT EXISTS idx_products_featured
  ON products (display_order ASC, created_at DESC)
  WHERE is_featured = TRUE AND status = 'published' AND is_active = TRUE AND deleted_at IS NULL;

-- Price range filtering
CREATE INDEX IF NOT EXISTS idx_products_price
  ON products (price)
  WHERE deleted_at IS NULL;

-- Stock monitoring (low-stock alerts)
CREATE INDEX IF NOT EXISTS idx_products_stock
  ON products (stock_quantity ASC)
  WHERE is_active = TRUE AND track_inventory = TRUE AND deleted_at IS NULL;

-- Soft-delete visibility (admin view of deleted)
CREATE INDEX IF NOT EXISTS idx_products_deleted_at
  ON products (deleted_at)
  WHERE deleted_at IS NOT NULL;

-- Full-text search vector (name + short_description)
CREATE INDEX IF NOT EXISTS idx_products_fts
  ON products
  USING GIN (
    to_tsvector('english',
      COALESCE(name, '') || ' ' ||
      COALESCE(short_description, '') || ' ' ||
      COALESCE(description, '')
    )
  )
  WHERE deleted_at IS NULL;

-- ---------------------------------------------------------------------------
-- 7. Indexes — product_specs / images / tags / status_history
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_product_specs_product_id
  ON product_specs (product_id, display_order);

CREATE INDEX IF NOT EXISTS idx_product_specs_group
  ON product_specs (product_id, spec_group);

CREATE INDEX IF NOT EXISTS idx_product_images_product_id
  ON product_images (product_id, display_order);

CREATE INDEX IF NOT EXISTS idx_product_images_primary
  ON product_images (product_id)
  WHERE is_primary = TRUE;

CREATE INDEX IF NOT EXISTS idx_product_tags_product_id
  ON product_tags (product_id);

CREATE INDEX IF NOT EXISTS idx_product_tags_tag
  ON product_tags (tag);

CREATE INDEX IF NOT EXISTS idx_product_status_history_product
  ON product_status_history (product_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_product_status_history_actor
  ON product_status_history (changed_by, created_at DESC);

-- ---------------------------------------------------------------------------
-- 8. updated_at trigger helper (reuse or create)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name = 'trg_products_updated_at' AND event_object_table = 'products'
  ) THEN
    CREATE TRIGGER trg_products_updated_at
      BEFORE UPDATE ON products
      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 9. RLS Policies
-- ---------------------------------------------------------------------------

-- Enable RLS on new tables
ALTER TABLE product_specs          ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images         ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_tags           ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_status_history ENABLE ROW LEVEL SECURITY;

-- product_specs
-- Customers: read specs only for published+active products
DROP POLICY IF EXISTS product_specs_select_public ON product_specs;
CREATE POLICY product_specs_select_public ON product_specs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM products p
      WHERE p.id = product_specs.product_id
        AND p.status = 'published'
        AND p.is_active = TRUE
        AND p.deleted_at IS NULL
    )
  );

-- Admins: full access via service role (bypasses RLS)
DROP POLICY IF EXISTS product_specs_admin ON product_specs;
CREATE POLICY product_specs_admin ON product_specs
  FOR ALL USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin', 'super_admin', 'moderator')
  );

-- product_images
DROP POLICY IF EXISTS product_images_select_public ON product_images;
CREATE POLICY product_images_select_public ON product_images
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM products p
      WHERE p.id = product_images.product_id
        AND p.status = 'published'
        AND p.is_active = TRUE
        AND p.deleted_at IS NULL
    )
  );

DROP POLICY IF EXISTS product_images_admin ON product_images;
CREATE POLICY product_images_admin ON product_images
  FOR ALL USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin', 'super_admin', 'moderator')
  );

-- product_tags
DROP POLICY IF EXISTS product_tags_select_public ON product_tags;
CREATE POLICY product_tags_select_public ON product_tags
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM products p
      WHERE p.id = product_tags.product_id
        AND p.status = 'published'
        AND p.is_active = TRUE
        AND p.deleted_at IS NULL
    )
  );

DROP POLICY IF EXISTS product_tags_admin ON product_tags;
CREATE POLICY product_tags_admin ON product_tags
  FOR ALL USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin', 'super_admin', 'moderator')
  );

-- product_status_history — read-only for moderators, no customer access
DROP POLICY IF EXISTS product_status_history_admin ON product_status_history;
CREATE POLICY product_status_history_admin ON product_status_history
  FOR SELECT USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin', 'super_admin', 'moderator')
  );

DROP POLICY IF EXISTS product_status_history_insert_admin ON product_status_history;
CREATE POLICY product_status_history_insert_admin ON product_status_history
  FOR INSERT WITH CHECK (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin', 'super_admin', 'moderator')
  );

-- ---------------------------------------------------------------------------
-- 10. products table RLS updates (published-only for customers)
-- ---------------------------------------------------------------------------

-- Customers see only published, active, non-deleted products
DROP POLICY IF EXISTS products_select_published ON products;
CREATE POLICY products_select_published ON products
  FOR SELECT USING (
    -- Customers: published+active only
    (
      (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'customer'
      AND status = 'published'
      AND is_active = TRUE
      AND deleted_at IS NULL
    )
    OR
    -- Moderators: all non-deleted
    (
      (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('moderator', 'admin', 'super_admin')
      AND deleted_at IS NULL
    )
    OR
    -- Admins: everything including deleted
    (
      (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin', 'super_admin')
    )
  );

-- Only admins can create/update via direct SQL (service role bypasses RLS)
DROP POLICY IF EXISTS products_write_admin ON products;
CREATE POLICY products_write_admin ON products
  FOR ALL USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin', 'super_admin')
  );

-- ---------------------------------------------------------------------------
-- Done
-- ---------------------------------------------------------------------------
