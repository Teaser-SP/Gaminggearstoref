-- Migration: Add DELETE policy to product_images
-- Required by the Batch Repair Workflow.
-- Without this policy every DELETE from the anon/service-role client returns 403,
-- old image rows survive, and each repair run appends rather than replaces.

CREATE POLICY product_images_delete ON product_images
  FOR DELETE USING (true);

DO $$
BEGIN
  RAISE NOTICE 'Migration 011 complete: product_images DELETE policy added';
END $$;
