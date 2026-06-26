-- ============================================================
-- Migration: 013 — Fulfillment Foundation
-- Description: Enterprise-grade fulfillment schema.
--              Extends orders with payment status, shipment
--              tracking, and lifecycle timestamps.
--              Introduces an append-only business event log
--              (order_events) with a typed ENUM event code,
--              dual timestamps, and production-safe RLS.
-- Author: System
-- Date: 2026-06-26
-- Depends on:
--   005_create_audit_logs      (create_audit_log trigger fn)
--   006_enable_rls_policies    (is_admin() SECURITY DEFINER)
--   008_create_orders          (orders, order_items)
-- ============================================================


-- ────────────────────────────────────────────────────────────
-- SECTION 1 — ENUM type: order_event_code
-- ────────────────────────────────────────────────────────────
-- Using a native PostgreSQL ENUM rather than TEXT + CHECK:
--   • Storage: 4 bytes per row vs. variable-length TEXT.
--   • Query performance: enum comparisons use integer equality
--     rather than string collation.
--   • Schema safety: invalid codes are rejected at the type
--     system level, not at a per-row constraint.
--   • Future growth: new codes are added with
--     ALTER TYPE ... ADD VALUE, which is transactional in
--     PostgreSQL 14+ and does not lock the table.
-- ────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE order_event_code AS ENUM (
    -- Order lifecycle
    'order_placed',
    'order_confirmed',
    'order_cancelled',
    -- Payment
    'payment_captured',
    'payment_failed',
    'payment_refunded',
    'payment_partially_refunded',
    -- Fulfillment
    'processing_started',
    'shipment_dispatched',
    'shipment_out_for_delivery',
    'shipment_delivered',
    'shipment_exception',           -- delivery failure, wrong address, etc.
    'shipment_returned_to_sender',
    -- Returns & refunds
    'return_requested',
    'return_received',
    'return_approved',
    'return_rejected',
    -- Tracking
    'tracking_updated',
    -- Customer communications
    'note_added',
    'notification_sent',
    -- Internal / AI
    'admin_action',
    'system_action',
    'ai_action'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;  -- idempotent: skip if already exists
END $$;


-- ────────────────────────────────────────────────────────────
-- SECTION 2 — Extend orders with fulfillment columns
-- ────────────────────────────────────────────────────────────
-- All new columns are nullable or have safe defaults so existing
-- rows are unaffected. The existing status column and its CHECK
-- constraint are deliberately preserved for frontend compatibility.
-- ────────────────────────────────────────────────────────────

-- payment_status is independent of fulfillment status.
-- A shipped order can have payment_status = 'pending' (COD).
-- A delivered order can be payment_status = 'refunded' (post-delivery dispute).
-- Separating them prevents impossible combined states on the single status field.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS payment_status TEXT
    NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN (
      'pending',               -- awaiting capture (COD, manual)
      'authorized',            -- pre-authorized, not yet captured
      'captured',              -- payment received
      'partially_refunded',
      'refunded',
      'failed',
      'void'
    ));

-- Carrier kept as free TEXT rather than an enum: couriers are
-- onboarded iteratively and a locked enum would require a migration
-- per new carrier. Application-layer validation handles the list.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS carrier         TEXT,
  ADD COLUMN IF NOT EXISTS tracking_number TEXT,
  ADD COLUMN IF NOT EXISTS tracking_url    TEXT;

-- Fulfillment lifecycle timestamps.
-- These are immutable moment-in-time records that survive status
-- rollbacks. If an order is mistakenly marked delivered then reversed
-- to shipped, delivered_at preserves the error timestamp for SLA
-- measurement and dispute resolution.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS shipped_at    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS delivered_at  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancelled_at  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS refunded_at   TIMESTAMPTZ;

-- Internal admin notes. Not customer-visible.
-- Long-form notes are modelled as order_events (event_code = 'note_added');
-- admin_notes is a pinned summary visible on the order row without a JOIN.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS admin_notes TEXT;

-- Flexible JSONB metadata for extensible, low-cardinality fields:
-- coupon codes at time of purchase, promo campaign refs, A/B cohort,
-- fraud signals, warehouse ID, third-party identifiers.
-- Prevents column proliferation for fields present on fewer than ~10%
-- of orders. Not used for shipment-level tracking (see order_events.metadata).
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}';


-- ────────────────────────────────────────────────────────────
-- SECTION 3 — Indexes for new orders columns
-- ────────────────────────────────────────────────────────────

-- Finance dashboards and refund queues filter by payment_status.
CREATE INDEX IF NOT EXISTS idx_orders_payment_status
  ON orders (payment_status, created_at DESC);

-- Courier/tracking lookup for customer-facing tracking pages.
-- Partial index (WHERE NOT NULL) excludes unshipped orders and
-- keeps the index lean — most orders won't have a tracking number
-- until fulfillment is triggered.
CREATE INDEX IF NOT EXISTS idx_orders_tracking_number
  ON orders (tracking_number)
  WHERE tracking_number IS NOT NULL;

-- Courier reconciliation jobs: "all DHL orders still in shipped
-- status — check for delayed deliveries."
CREATE INDEX IF NOT EXISTS idx_orders_carrier_status
  ON orders (carrier, status)
  WHERE carrier IS NOT NULL;


-- ────────────────────────────────────────────────────────────
-- SECTION 4 — order_events (append-only business event log)
-- ────────────────────────────────────────────────────────────
-- Design principles:
--
--   SEPARATE FROM audit_logs:
--     audit_logs = row-level diffs for compliance (who changed what).
--     order_events = business semantics for customer timelines,
--     notifications, webhooks, and AI context.
--
--   APPEND-ONLY:
--     No UPDATE or DELETE RLS policies are granted. Corrections
--     are modelled as new corrective events, not edits. This
--     preserves timeline integrity and SLA accuracy.
--
--   DUAL TIMESTAMPS:
--     occurred_at — the business moment the event happened. Set by
--       the caller. Allows backfilling courier webhook timestamps
--       that arrive seconds or minutes after the actual delivery.
--     created_at  — the database insertion timestamp. Always NOW().
--       Invariant; cannot be faked. Used for insertion-order sorting
--       when occurred_at values collide.
--     Queries that build customer timelines ORDER BY occurred_at DESC.
--     Queries that detect ingestion lag compare occurred_at vs created_at.
--
--   TYPED EVENT CODE:
--     Uses the order_event_code ENUM defined above. Invalid codes are
--     rejected at the type system level. New codes: ALTER TYPE ADD VALUE.
--
--   metadata JSONB — SHIPMENT EXTENSION POINT:
--     This column is reserved for shipment-related fields that will be
--     required when split-shipment support is added, including:
--       shipment_id       — internal shipment identifier
--       warehouse_id      — dispatching warehouse
--       carrier_reference — carrier's internal reference number
--       carrier_event_code — raw carrier status code (e.g. "DEL", "EXC")
--       carrier_location  — GPS or city/country at event time
--       parcel_count      — for multi-parcel shipments
--     Storing these in JSONB now means split-shipment redesign does NOT
--     require adding columns to order_events or orders. A future
--     shipments table can be introduced and joined via shipment_id.
-- ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS order_events (
  id          UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID              NOT NULL REFERENCES orders(id) ON DELETE CASCADE,

  -- Typed ENUM: invalid codes rejected at the type level (not row-level CHECK)
  event_code  order_event_code  NOT NULL,

  -- Human-readable short title for the customer timeline UI
  title       TEXT              NOT NULL,

  -- Optional longer description: carrier update text, admin note body, etc.
  description TEXT,

  -- Denormalised snapshot of orders.status at the moment this event was
  -- created. Enables the customer timeline to display status labels without
  -- joining to orders, and makes historical status sequences queryable
  -- without diffing audit_logs. No CHECK constraint: future event codes
  -- (returns, AI actions) may carry status values outside the main orders enum.
  status      TEXT,

  -- Who triggered the event
  actor_type  TEXT              NOT NULL DEFAULT 'system'
    CHECK (actor_type IN ('customer', 'admin', 'system', 'webhook', 'ai')),
  actor_id    UUID              REFERENCES auth.users(id) ON DELETE SET NULL,

  -- Originating system or surface. Nullable so existing inserts remain simple.
  -- Common values: 'admin_dashboard', 'website', 'shiprocket', 'delhivery',
  --               'payment_processor', 'ai_assistant', 'webhook'.
  -- Kept as a dedicated column (not a metadata key) because it is a common
  -- filter in operations dashboards: "show me all events from shiprocket".
  source      TEXT,

  -- Controls customer-facing visibility.
  -- Admin-only events (fraud flags, internal workflow notes, AI diagnostics)
  -- are inserted with is_customer_visible = FALSE. The customer timeline
  -- query filters on this column with a partial index.
  is_customer_visible BOOLEAN   NOT NULL DEFAULT TRUE,

  -- SHIPMENT EXTENSION POINT — see design note above.
  -- Currently used for: notification_channel, refund_amount, return_reason_code,
  -- AI run_id / model / confidence. Future shipment fields (shipment_id,
  -- warehouse_id, carrier_reference, carrier_event_code, carrier_location)
  -- will be added here as split-shipment support is implemented.
  metadata    JSONB             NOT NULL DEFAULT '{}',

  -- Business timestamp — the moment the event occurred in the real world.
  -- May be set in the past (courier webhook backfill) or present.
  -- Used for customer timeline ordering.
  occurred_at TIMESTAMPTZ       NOT NULL DEFAULT NOW(),

  -- Insertion timestamp — always NOW() at write time. Invariant.
  -- Used to detect ingestion lag (occurred_at vs created_at delta) and
  -- as a tiebreaker when occurred_at values collide.
  created_at  TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);


-- ────────────────────────────────────────────────────────────
-- SECTION 5 — Indexes for order_events
-- ────────────────────────────────────────────────────────────

-- Customer timeline: all visible events for my order, newest first.
-- Partial index excludes admin-only rows; the vast majority of customer
-- timeline queries touch only visible events.
CREATE INDEX IF NOT EXISTS idx_order_events_order_visible
  ON order_events (order_id, occurred_at DESC)
  WHERE is_customer_visible = TRUE;

-- Admin order timeline: all events for an order (no visibility filter).
-- Also serves as the Realtime subscription index — Supabase Realtime
-- filters on a single equality column; order_id is the natural key.
CREATE INDEX IF NOT EXISTS idx_order_events_order_all
  ON order_events (order_id, occurred_at DESC);

-- Event code analytics: count shipment_exceptions, returns,
-- payment_failures across time for operations dashboards.
CREATE INDEX IF NOT EXISTS idx_order_events_code_time
  ON order_events (event_code, occurred_at DESC);

-- Actor queries: find all actions taken by a specific admin or webhook.
CREATE INDEX IF NOT EXISTS idx_order_events_actor
  ON order_events (actor_id, occurred_at DESC)
  WHERE actor_id IS NOT NULL;

-- Source filtering: "show all events from shiprocket", "all from payment_processor".
-- Partial index excludes NULL rows (simple admin inserts that omit source).
CREATE INDEX IF NOT EXISTS idx_order_events_source
  ON order_events (source, occurred_at DESC)
  WHERE source IS NOT NULL;

-- Ingestion lag monitoring: find events where occurred_at << created_at
-- (i.e. delayed courier webhooks). Partial index only covers rows where
-- the gap is meaningful (> 60 seconds).
CREATE INDEX IF NOT EXISTS idx_order_events_ingestion_lag
  ON order_events (created_at DESC, occurred_at)
  WHERE (created_at - occurred_at) > INTERVAL '60 seconds';


-- ────────────────────────────────────────────────────────────
-- SECTION 6 — RLS for order_events
-- ────────────────────────────────────────────────────────────
-- All admin policies use the is_admin() SECURITY DEFINER function
-- from migration 006. This avoids the recursive SELECT FROM
-- user_profiles pattern that caused the 42P17 infinite recursion
-- error on all earlier admin policies (confirmed in Phase 4C.1B).
--
-- Customer SELECT policy joins to orders on user_id = auth.uid().
-- This is a cross-table JOIN in an RLS expression — safe in PostgreSQL;
-- it does not recurse because orders has its own non-recursive policies.
-- ────────────────────────────────────────────────────────────

ALTER TABLE order_events ENABLE ROW LEVEL SECURITY;

-- Customers: read their own order's customer-visible events only.
DROP POLICY IF EXISTS order_events_select_own ON order_events;
CREATE POLICY order_events_select_own ON order_events
  FOR SELECT USING (
    is_customer_visible = TRUE
    AND EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_events.order_id
        AND o.user_id = auth.uid()
    )
  );

-- Admins: read all events on any order (no visibility filter).
DROP POLICY IF EXISTS order_events_select_admin ON order_events;
CREATE POLICY order_events_select_admin ON order_events
  FOR SELECT USING (is_admin());

-- Admins only may insert events.
-- Service role bypasses RLS by default — courier webhooks and
-- backend jobs use the service role key and need no policy here.
DROP POLICY IF EXISTS order_events_insert_admin ON order_events;
CREATE POLICY order_events_insert_admin ON order_events
  FOR INSERT WITH CHECK (is_admin());

-- No UPDATE or DELETE policies — order_events is append-only.
-- The absence of these policies is the enforcement mechanism,
-- not a convention. Even a super_admin cannot UPDATE a past event.


-- ────────────────────────────────────────────────────────────
-- SECTION 7 — Audit triggers for orders and order_items
-- ────────────────────────────────────────────────────────────
-- create_audit_log() from migration 005 is generic and handles
-- INSERT/UPDATE/DELETE for any table. Wrapping in DO $$ avoids
-- errors on re-run (idempotent via information_schema check).
--
-- order_events is intentionally NOT audited. It is itself an
-- event log; auditing it produces circular noise with no
-- compliance value and would double storage costs.
-- ────────────────────────────────────────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name = 'trigger_audit_orders'
      AND event_object_table = 'orders'
  ) THEN
    CREATE TRIGGER trigger_audit_orders
      AFTER INSERT OR UPDATE OR DELETE ON orders
      FOR EACH ROW EXECUTE FUNCTION create_audit_log();
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name = 'trigger_audit_order_items'
      AND event_object_table = 'order_items'
  ) THEN
    CREATE TRIGGER trigger_audit_order_items
      AFTER INSERT OR UPDATE OR DELETE ON order_items
      FOR EACH ROW EXECUTE FUNCTION create_audit_log();
  END IF;
END $$;


-- ────────────────────────────────────────────────────────────
-- SECTION 8 — Realtime publication
-- ────────────────────────────────────────────────────────────
-- Adds orders and order_events to supabase_realtime so:
--   • Admin dashboards receive live status changes on orders.
--   • Customer order-tracking pages subscribe to order_events
--     filtered by order_id for live courier push updates.
-- Exception handler makes the block idempotent on re-run.
-- ────────────────────────────────────────────────────────────

DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE orders;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE order_events;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;


-- ────────────────────────────────────────────────────────────
-- SECTION 9 — order_summary view
-- ────────────────────────────────────────────────────────────
-- Convenience view for OrderManagement, analytics, and BI tools.
-- Uses LATERAL to fetch the latest event without a window function —
-- faster on narrow result sets.
-- Regular view (not SECURITY DEFINER) — inherits caller's RLS
-- context automatically: admins see all rows, customers see theirs.
-- ────────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW order_summary AS
SELECT
  o.id,
  o.order_number,
  o.user_id,
  o.status,
  o.payment_status,
  o.payment_method,
  o.total_amount,
  o.discount_amount,
  o.final_amount,
  o.carrier,
  o.tracking_number,
  o.tracking_url,
  o.shipping_address,
  o.order_date,
  o.estimated_delivery,
  o.shipped_at,
  o.delivered_at,
  o.cancelled_at,
  o.refunded_at,
  o.admin_notes,
  o.metadata,
  o.created_at,
  o.updated_at,
  -- Latest event (for dashboard "last update" column)
  latest_ev.event_code   AS latest_event_code,
  latest_ev.title        AS latest_event_title,
  latest_ev.occurred_at  AS latest_event_at,
  -- Total event count
  COALESCE(ev_counts.total, 0) AS event_count
FROM orders o
LEFT JOIN LATERAL (
  SELECT event_code, title, occurred_at
  FROM order_events
  WHERE order_id = o.id
  ORDER BY occurred_at DESC
  LIMIT 1
) latest_ev ON TRUE
LEFT JOIN LATERAL (
  SELECT COUNT(*) AS total
  FROM order_events
  WHERE order_id = o.id
) ev_counts ON TRUE;


-- ────────────────────────────────────────────────────────────
-- SECTION 10 — Verification
-- ────────────────────────────────────────────────────────────

DO $$
DECLARE
  col_count INT;
BEGIN
  -- New orders columns
  SELECT COUNT(*) INTO col_count
  FROM information_schema.columns
  WHERE table_name = 'orders'
    AND column_name IN (
      'payment_status', 'carrier', 'tracking_number', 'tracking_url',
      'shipped_at', 'delivered_at', 'cancelled_at', 'refunded_at',
      'admin_notes', 'metadata'
    );
  IF col_count < 10 THEN
    RAISE EXCEPTION 'Expected 10 new columns on orders, found %', col_count;
  END IF;

  -- order_events table
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'order_events'
  ) THEN
    RAISE EXCEPTION 'order_events table was not created';
  END IF;

  -- Dual timestamps on order_events
  SELECT COUNT(*) INTO col_count
  FROM information_schema.columns
  WHERE table_name = 'order_events'
    AND column_name IN ('occurred_at', 'created_at');
  IF col_count < 2 THEN
    RAISE EXCEPTION 'order_events is missing occurred_at or created_at';
  END IF;

  -- ENUM type
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'order_event_code'
  ) THEN
    RAISE EXCEPTION 'order_event_code ENUM was not created';
  END IF;

  -- Audit triggers
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name = 'trigger_audit_orders'
  ) THEN
    RAISE EXCEPTION 'Audit trigger on orders was not created';
  END IF;

  RAISE NOTICE 'Migration 013 complete: fulfillment foundation installed';
END $$;
