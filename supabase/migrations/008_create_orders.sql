-- Migration: Create Orders and Order Items
-- Description: Commerce schema for order persistence and line item tracking
-- Author: System
-- Date: 2026-06-11

-- ─── orders ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS orders (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number        TEXT          NOT NULL UNIQUE,
  user_id             UUID          REFERENCES auth.users(id) ON DELETE SET NULL,
  status              TEXT          NOT NULL DEFAULT 'confirmed'
                                    CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')),
  payment_method      TEXT,
  total_amount        NUMERIC(10,2) NOT NULL CHECK (total_amount >= 0),
  discount_amount     NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  final_amount        NUMERIC(10,2) NOT NULL CHECK (final_amount >= 0),
  shipping_address    JSONB         NOT NULL DEFAULT '{}',
  order_date          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  estimated_delivery  TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ─── order_items ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS order_items (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id      UUID          NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id    UUID          REFERENCES products(id) ON DELETE SET NULL,
  product_name  TEXT          NOT NULL,
  price         NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  quantity      INTEGER       NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ─── updated_at trigger ──────────────────────────────────────────────────────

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
    WHERE trigger_name = 'trg_orders_updated_at'
      AND event_object_table = 'orders'
  ) THEN
    CREATE TRIGGER trg_orders_updated_at
      BEFORE UPDATE ON orders
      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
  END IF;
END $$;

-- ─── Indexes ─────────────────────────────────────────────────────────────────

-- Fast lookup by order number (used on order confirmation and tracking pages)
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_order_number
  ON orders (order_number);

-- Customer order history queries
CREATE INDEX IF NOT EXISTS idx_orders_user_id
  ON orders (user_id, created_at DESC);

-- Status filtering (admin order management)
CREATE INDEX IF NOT EXISTS idx_orders_status
  ON orders (status, created_at DESC);

-- Line items by order (used when loading order detail)
CREATE INDEX IF NOT EXISTS idx_order_items_order_id
  ON order_items (order_id);

-- Product-level sales reporting
CREATE INDEX IF NOT EXISTS idx_order_items_product_id
  ON order_items (product_id);

-- ─── RLS ─────────────────────────────────────────────────────────────────────

ALTER TABLE orders     ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- orders: customers can read their own orders
DROP POLICY IF EXISTS orders_select_own ON orders;
CREATE POLICY orders_select_own ON orders
  FOR SELECT USING (
    auth.uid() = user_id
  );

-- orders: customers can insert their own orders
DROP POLICY IF EXISTS orders_insert_own ON orders;
CREATE POLICY orders_insert_own ON orders
  FOR INSERT WITH CHECK (
    auth.uid() = user_id OR user_id IS NULL
  );

-- orders: admins and moderators can read all orders
DROP POLICY IF EXISTS orders_select_admin ON orders;
CREATE POLICY orders_select_admin ON orders
  FOR SELECT USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid())
    IN ('admin', 'super_admin', 'moderator')
  );

-- orders: admins can update any order (status changes, refunds)
DROP POLICY IF EXISTS orders_update_admin ON orders;
CREATE POLICY orders_update_admin ON orders
  FOR UPDATE USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid())
    IN ('admin', 'super_admin')
  );

-- order_items: customers can read items belonging to their own orders
DROP POLICY IF EXISTS order_items_select_own ON order_items;
CREATE POLICY order_items_select_own ON order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_items.order_id
        AND o.user_id = auth.uid()
    )
  );

-- order_items: customers can insert items for their own orders
DROP POLICY IF EXISTS order_items_insert_own ON order_items;
CREATE POLICY order_items_insert_own ON order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_items.order_id
        AND (o.user_id = auth.uid() OR o.user_id IS NULL)
    )
  );

-- order_items: admins can read all order items
DROP POLICY IF EXISTS order_items_select_admin ON order_items;
CREATE POLICY order_items_select_admin ON order_items
  FOR SELECT USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid())
    IN ('admin', 'super_admin', 'moderator')
  );

-- ─── Verify ──────────────────────────────────────────────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'orders'
  ) THEN
    RAISE EXCEPTION 'orders table was not created';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'order_items'
  ) THEN
    RAISE EXCEPTION 'order_items table was not created';
  END IF;

  RAISE NOTICE 'Migration 008 complete: orders and order_items tables created';
END $$;
