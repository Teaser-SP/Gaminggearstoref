-- Rollback: Extensions
-- Description: Remove extensions (CAUTION: may affect other schemas)
-- Author: System
-- Date: 2026-06-01
-- WARNING: Only run this if you're certain no other tables use these extensions

-- Note: In production, you typically do NOT drop extensions as other
-- parts of the database may depend on them. This is provided for
-- completeness but should be used with extreme caution.

-- Uncomment to actually drop extensions (NOT RECOMMENDED in production)

-- DROP EXTENSION IF EXISTS "pgcrypto";
-- DROP EXTENSION IF EXISTS "uuid-ossp";

-- Verification (just notify, don't drop by default)
DO $$
BEGIN
    RAISE NOTICE 'Extension rollback skipped (extensions are typically shared)';
    RAISE NOTICE 'To manually drop extensions, uncomment the DROP EXTENSION commands';
    RAISE WARNING 'Dropping extensions may affect other database objects!';
END $$;
