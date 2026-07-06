-- ============================================================
-- Migration: 021_migrate_product_prices.sql
-- Purpose  : Copy existing product prices into product_prices
-- NOTE     : Does NOT modify products table.
-- ============================================================

BEGIN;

INSERT INTO public.product_prices (
    product_id,
    selling_price,
    currency_code,
    created_at,
    updated_at
)
SELECT
    id,
    COALESCE(price, 0),
    'USD',
    NOW(),
    NOW()
FROM public.products
WHERE NOT EXISTS (
    SELECT 1
    FROM public.product_prices pp
    WHERE pp.product_id = products.id
);

COMMIT;
