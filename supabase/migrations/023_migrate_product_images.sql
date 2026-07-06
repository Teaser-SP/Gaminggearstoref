-- ============================================================
-- Migration: 023_migrate_product_images.sql
-- Module    : Images
-- Purpose   : Migrate products.image_url into product_images
-- ============================================================

BEGIN;

INSERT INTO public.product_images (
    product_id,
    image_url,
    is_primary,
    display_order,
    image_type,
    source_type,
    verification_status,
    ai_generated,
    is_visible,
    created_at,
    updated_at
)
SELECT
    p.id,
    p.image_url,
    TRUE,
    1,
    'front',
    'legacy',
    'verified',
    FALSE,
    TRUE,
    NOW(),
    NOW()
FROM public.products p
WHERE p.image_url IS NOT NULL
  AND TRIM(p.image_url) <> ''
  AND NOT EXISTS (
      SELECT 1
      FROM public.product_images pi
      WHERE pi.product_id = p.id
        AND pi.image_url  = p.image_url
  );

COMMIT;
