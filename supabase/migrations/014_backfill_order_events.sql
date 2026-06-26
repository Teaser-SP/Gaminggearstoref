-- =====================================================
-- Migration: 014 — Backfill Order Events
-- Description: Backfill initial timeline events for
--              existing orders that pre-date the
--              fulfillment tracking system (migration 013).
-- Author: System
-- Date: 2026-06-26
-- Depends on: 013_fulfillment_foundation
-- =====================================================

INSERT INTO public.order_events (
    order_id,
    event_code,
    title,
    description,
    status,
    actor_type,
    source,
    is_customer_visible,
    metadata,
    occurred_at
)
SELECT
    o.id,
    'order_confirmed'::order_event_code,
    'Order Confirmed',
    'Order created before the fulfillment tracking system was introduced.',
    o.status,
    'system',
    'migration',
    TRUE,
    '{}'::jsonb,
    COALESCE(o.order_date, o.created_at)
FROM public.orders o
WHERE NOT EXISTS (
    SELECT 1
    FROM public.order_events e
    WHERE e.order_id = o.id
);

DO $$
BEGIN
  RAISE NOTICE 'Migration 014 complete: order events backfilled for existing orders';
END $$;
