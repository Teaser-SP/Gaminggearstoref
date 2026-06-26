-- Rollback: Drop Orders and Order Items
-- Reverses migration 008_create_orders.sql

DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
