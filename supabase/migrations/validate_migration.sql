-- Migration Validation Script
-- Run this after applying all migrations to verify database state
-- Author: System
-- Date: 2026-06-01

\echo '================================================'
\echo '  Database Migration Validation'
\echo '================================================'
\echo ''

-- 1. Check Extensions
\echo '1. Checking Extensions...'
SELECT
    extname AS extension,
    extversion AS version,
    CASE
        WHEN extname IN ('uuid-ossp', 'pgcrypto') THEN '✓ REQUIRED'
        ELSE '  optional'
    END AS status
FROM pg_extension
WHERE extname IN ('uuid-ossp', 'pgcrypto')
ORDER BY extname;

\echo ''

-- 2. Check Tables
\echo '2. Checking Tables...'
SELECT
    table_name,
    CASE
        WHEN table_name IN ('user_profiles', 'categories', 'brands', 'audit_logs') THEN '✓ EXISTS'
        ELSE '  other'
    END AS status
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN ('user_profiles', 'categories', 'brands', 'audit_logs')
ORDER BY table_name;

\echo ''

-- 3. Check RLS Status
\echo '3. Checking Row-Level Security...'
SELECT
    tablename,
    CASE
        WHEN rowsecurity THEN '✓ ENABLED'
        ELSE '✗ DISABLED'
    END AS rls_status
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('user_profiles', 'categories', 'brands', 'audit_logs')
ORDER BY tablename;

\echo ''

-- 4. Check Policies Count
\echo '4. Checking RLS Policies...'
SELECT
    tablename,
    COUNT(*) AS policy_count,
    CASE
        WHEN COUNT(*) > 0 THEN '✓ CONFIGURED'
        ELSE '✗ MISSING'
    END AS status
FROM pg_policies
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY tablename;

\echo ''

-- 5. Check Triggers
\echo '5. Checking Triggers...'
SELECT
    event_object_table AS table_name,
    trigger_name,
    event_manipulation AS event,
    '✓ EXISTS' AS status
FROM information_schema.triggers
WHERE trigger_schema = 'public'
AND event_object_table IN ('user_profiles', 'categories', 'brands', 'audit_logs')
ORDER BY event_object_table, trigger_name;

\echo ''

-- 6. Check Indexes
\echo '6. Checking Indexes...'
SELECT
    tablename,
    COUNT(*) AS index_count,
    CASE
        WHEN COUNT(*) >= 3 THEN '✓ OPTIMIZED'
        WHEN COUNT(*) > 0 THEN '⚠ MINIMAL'
        ELSE '✗ NONE'
    END AS status
FROM pg_indexes
WHERE schemaname = 'public'
AND tablename IN ('user_profiles', 'categories', 'brands', 'audit_logs')
GROUP BY tablename
ORDER BY tablename;

\echo ''

-- 7. Check Foreign Keys
\echo '7. Checking Foreign Keys...'
SELECT
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS references_table,
    ccu.column_name AS references_column,
    '✓ CONFIGURED' AS status
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_schema = 'public'
AND tc.table_name IN ('user_profiles', 'categories', 'brands', 'audit_logs')
ORDER BY tc.table_name, kcu.column_name;

\echo ''

-- 8. Check Seeded Data
\echo '8. Checking Seeded Data...'
SELECT
    'categories' AS table_name,
    COUNT(*) AS record_count,
    CASE
        WHEN COUNT(*) >= 5 THEN '✓ SEEDED'
        WHEN COUNT(*) > 0 THEN '⚠ PARTIAL'
        ELSE '✗ EMPTY'
    END AS status
FROM categories
WHERE deleted_at IS NULL

UNION ALL

SELECT
    'brands' AS table_name,
    COUNT(*) AS record_count,
    CASE
        WHEN COUNT(*) >= 5 THEN '✓ SEEDED'
        WHEN COUNT(*) > 0 THEN '⚠ PARTIAL'
        ELSE '✗ EMPTY'
    END AS status
FROM brands
WHERE deleted_at IS NULL

UNION ALL

SELECT
    'user_profiles' AS table_name,
    COUNT(*) AS record_count,
    CASE
        WHEN COUNT(*) > 0 THEN '✓ HAS USERS'
        ELSE '⚠ NO USERS'
    END AS status
FROM user_profiles
WHERE deleted_at IS NULL

ORDER BY table_name;

\echo ''

-- 9. Test Category Hierarchy
\echo '9. Checking Category Hierarchy...'
SELECT
    c.name AS child_category,
    p.name AS parent_category,
    CASE
        WHEN p.name IS NOT NULL THEN '✓ HIERARCHICAL'
        ELSE '  ROOT'
    END AS status
FROM categories c
LEFT JOIN categories p ON c.parent_id = p.id
WHERE c.deleted_at IS NULL
ORDER BY p.name NULLS FIRST, c.name;

\echo ''

-- 10. Overall Summary
\echo '10. Overall Summary...'
\echo '================================================'

DO $$
DECLARE
    v_tables INTEGER;
    v_policies INTEGER;
    v_triggers INTEGER;
    v_indexes INTEGER;
    v_categories INTEGER;
    v_brands INTEGER;
    v_status TEXT := '✓ PASS';
BEGIN
    -- Count everything
    SELECT COUNT(*) INTO v_tables
    FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name IN ('user_profiles', 'categories', 'brands', 'audit_logs');

    SELECT COUNT(*) INTO v_policies
    FROM pg_policies
    WHERE schemaname = 'public';

    SELECT COUNT(*) INTO v_triggers
    FROM information_schema.triggers
    WHERE trigger_schema = 'public';

    SELECT COUNT(*) INTO v_indexes
    FROM pg_indexes
    WHERE schemaname = 'public'
    AND tablename IN ('user_profiles', 'categories', 'brands', 'audit_logs');

    SELECT COUNT(*) INTO v_categories FROM categories WHERE deleted_at IS NULL;
    SELECT COUNT(*) INTO v_brands FROM brands WHERE deleted_at IS NULL;

    -- Print summary
    RAISE NOTICE 'Tables Created:     % / 4', v_tables;
    RAISE NOTICE 'RLS Policies:       %', v_policies;
    RAISE NOTICE 'Triggers:           %', v_triggers;
    RAISE NOTICE 'Indexes:            %', v_indexes;
    RAISE NOTICE 'Categories:         %', v_categories;
    RAISE NOTICE 'Brands:             %', v_brands;
    RAISE NOTICE '';

    -- Validation checks
    IF v_tables != 4 THEN
        v_status := '✗ FAIL';
        RAISE WARNING 'Missing tables! Expected 4, found %', v_tables;
    END IF;

    IF v_policies < 15 THEN
        v_status := '⚠ WARN';
        RAISE WARNING 'Low policy count: %', v_policies;
    END IF;

    IF v_triggers < 8 THEN
        v_status := '⚠ WARN';
        RAISE WARNING 'Low trigger count: %', v_triggers;
    END IF;

    IF v_indexes < 20 THEN
        v_status := '⚠ WARN';
        RAISE WARNING 'Low index count: %', v_indexes;
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE '================================================';
    RAISE NOTICE 'Migration Status: %', v_status;
    RAISE NOTICE '================================================';
END $$;

\echo ''
\echo 'Validation complete. Review output above.'
\echo ''
