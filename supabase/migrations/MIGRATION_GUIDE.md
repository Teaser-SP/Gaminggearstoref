# Database Migration Guide

## Overview

This directory contains SQL migrations for the foundation database schema. Migrations create the relational database structure required for the application.

**Migration Version:** 1.0.0  
**Database:** PostgreSQL (Supabase)  
**Date:** 2026-06-01

---

## Migration Files

### Forward Migrations (Apply Order)

1. `001_enable_extensions.sql` - Enable UUID and crypto extensions
2. `002_create_user_profiles.sql` - User profile data
3. `003_create_categories.sql` - Product categories
4. `004_create_brands.sql` - Product brands
5. `005_create_audit_logs.sql` - Audit trail
6. `006_enable_rls_policies.sql` - Row-level security
7. `007_seed_initial_data.sql` - Sample data (optional)

### Rollback Migrations (Reverse Order)

- `rollback/007_rollback_seed_data.sql`
- `rollback/006_rollback_rls_policies.sql`
- `rollback/005_rollback_audit_logs.sql`
- `rollback/004_rollback_brands.sql`
- `rollback/003_rollback_categories.sql`
- `rollback/002_rollback_user_profiles.sql`
- `rollback/001_rollback_extensions.sql` (use with caution)

---

## Execution Instructions

### Using Supabase Dashboard

1. Open Supabase Dashboard
2. Navigate to SQL Editor
3. Execute migrations in order:

```sql
-- 1. Extensions
\i 001_enable_extensions.sql

-- 2. User Profiles
\i 002_create_user_profiles.sql

-- 3. Categories
\i 003_create_categories.sql

-- 4. Brands
\i 004_create_brands.sql

-- 5. Audit Logs
\i 005_create_audit_logs.sql

-- 6. RLS Policies
\i 006_enable_rls_policies.sql

-- 7. Seed Data (optional)
\i 007_seed_initial_data.sql
```

### Using Supabase CLI

```bash
# Apply all migrations
supabase db reset

# Or apply specific migration
supabase db push
```

### Using psql

```bash
# Connect to database
psql "postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres"

# Run migrations in order
\i supabase/migrations/001_enable_extensions.sql
\i supabase/migrations/002_create_user_profiles.sql
\i supabase/migrations/003_create_categories.sql
\i supabase/migrations/004_create_brands.sql
\i supabase/migrations/005_create_audit_logs.sql
\i supabase/migrations/006_enable_rls_policies.sql
\i supabase/migrations/007_seed_initial_data.sql
```

---

## Validation Queries

After running migrations, validate with these queries:

### 1. Check Tables Exist

```sql
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN ('user_profiles', 'categories', 'brands', 'audit_logs')
ORDER BY table_name;

-- Expected: 4 rows
```

### 2. Check Extensions

```sql
SELECT extname, extversion
FROM pg_extension
WHERE extname IN ('uuid-ossp', 'pgcrypto');

-- Expected: 2 rows
```

### 3. Check RLS Enabled

```sql
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('user_profiles', 'categories', 'brands', 'audit_logs');

-- Expected: All should have rowsecurity = true
```

### 4. Check Policies

```sql
SELECT schemaname, tablename, policyname, permissive, roles, cmd
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- Expected: Multiple policies per table
```

### 5. Check Triggers

```sql
SELECT trigger_name, event_manipulation, event_object_table
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;

-- Expected: updated_at triggers, audit triggers, user creation trigger
```

### 6. Check Indexes

```sql
SELECT tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
AND tablename IN ('user_profiles', 'categories', 'brands', 'audit_logs')
ORDER BY tablename, indexname;

-- Expected: Multiple indexes per table
```

### 7. Check Foreign Keys

```sql
SELECT
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_schema = 'public'
ORDER BY tc.table_name;

-- Expected: Foreign keys for user_profiles -> auth.users, categories -> categories
```

### 8. Check Seeded Data

```sql
-- Categories count
SELECT COUNT(*) FROM categories WHERE deleted_at IS NULL;
-- Expected: 9 (5 top-level + 4 subcategories)

-- Brands count
SELECT COUNT(*) FROM brands WHERE deleted_at IS NULL;
-- Expected: 5

-- Category hierarchy
SELECT
    p.name AS parent,
    c.name AS child
FROM categories c
LEFT JOIN categories p ON c.parent_id = p.id
WHERE c.deleted_at IS NULL
ORDER BY p.name, c.name;
```

### 9. Test RLS Policies

```sql
-- This should fail if RLS is working (requires auth context)
SET ROLE anon;
SELECT * FROM user_profiles;
-- Expected: Empty result or error (no auth.uid())

-- Reset role
RESET ROLE;
```

### 10. Comprehensive Validation

```sql
-- Run all checks
DO $$
DECLARE
    table_count INTEGER;
    policy_count INTEGER;
    trigger_count INTEGER;
    index_count INTEGER;
BEGIN
    -- Count tables
    SELECT COUNT(*) INTO table_count
    FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name IN ('user_profiles', 'categories', 'brands', 'audit_logs');

    -- Count policies
    SELECT COUNT(*) INTO policy_count
    FROM pg_policies
    WHERE schemaname = 'public';

    -- Count triggers
    SELECT COUNT(*) INTO trigger_count
    FROM information_schema.triggers
    WHERE trigger_schema = 'public';

    -- Count indexes
    SELECT COUNT(*) INTO index_count
    FROM pg_indexes
    WHERE schemaname = 'public'
    AND tablename IN ('user_profiles', 'categories', 'brands', 'audit_logs');

    RAISE NOTICE 'Tables: % (expected: 4)', table_count;
    RAISE NOTICE 'Policies: % (expected: 15+)', policy_count;
    RAISE NOTICE 'Triggers: % (expected: 8+)', trigger_count;
    RAISE NOTICE 'Indexes: % (expected: 20+)', index_count;

    IF table_count != 4 THEN
        RAISE EXCEPTION 'Missing tables! Found %, expected 4', table_count;
    END IF;

    IF policy_count < 15 THEN
        RAISE WARNING 'Low policy count: %', policy_count;
    END IF;

    RAISE NOTICE 'Migration validation PASSED';
END $$;
```

---

## Rollback Instructions

### Full Rollback (Reverse Order)

```bash
# Using psql
psql "postgresql://..." << EOF
\i supabase/migrations/rollback/007_rollback_seed_data.sql
\i supabase/migrations/rollback/006_rollback_rls_policies.sql
\i supabase/migrations/rollback/005_rollback_audit_logs.sql
\i supabase/migrations/rollback/004_rollback_brands.sql
\i supabase/migrations/rollback/003_rollback_categories.sql
\i supabase/migrations/rollback/002_rollback_user_profiles.sql
-- Skip 001 unless necessary
EOF
```

### Partial Rollback

To rollback only specific migrations, run rollback scripts in reverse order up to the point you want to revert to.

**Example: Rollback RLS policies only**
```sql
\i supabase/migrations/rollback/006_rollback_rls_policies.sql
```

Then re-apply the corrected migration:
```sql
\i supabase/migrations/006_enable_rls_policies.sql
```

---

## Troubleshooting

### Issue: Migration fails with "extension already exists"
**Solution:** This is normal. Extensions are shared across the database.

### Issue: "relation already exists"
**Solution:** Table already created. Either:
1. Drop the table first: `DROP TABLE table_name CASCADE;`
2. Or use the rollback script for that migration

### Issue: RLS blocks all queries
**Solution:** 
1. Check you're using service_role key in backend
2. Or temporarily disable RLS: `ALTER TABLE table_name DISABLE ROW LEVEL SECURITY;`

### Issue: Trigger fails on auth.users
**Solution:** Ensure auth schema exists and is accessible

### Issue: Foreign key constraint fails
**Solution:** Ensure parent tables are created first (follow migration order)

---

## Migration Checklist

Before running migrations:
- [ ] Backup existing database
- [ ] Review each migration file
- [ ] Verify connection credentials
- [ ] Check current database state

After running migrations:
- [ ] Run validation queries
- [ ] Test RLS policies
- [ ] Verify triggers fire correctly
- [ ] Check seeded data
- [ ] Test with service role
- [ ] Test with anon role
- [ ] Document any customizations

---

## Database Schema Summary

### user_profiles
- Links to auth.users
- Stores profile data, role, preferences
- Soft delete support
- Auto-created on signup

### categories
- Hierarchical structure (parent_id)
- Slug for URLs
- Display ordering
- Soft delete support

### brands
- Brand/manufacturer data
- Slug for URLs
- Logo and website URLs
- Soft delete support

### audit_logs
- Immutable audit trail
- Captures INSERT/UPDATE/DELETE
- Stores old/new data snapshots
- Links to user who made change

---

## Security Notes

**RLS Policies:**
- Users can only access their own profile
- Admins can access all profiles
- Public read access to active categories/brands
- Admin-only write access to categories/brands
- Admin-only read access to audit logs

**Triggers:**
- Auto-create user profile on signup
- Auto-update updated_at timestamps
- Auto-create audit logs on data changes
- Prevent circular category hierarchy

**Indexes:**
- Optimized for common queries
- Full-text search on names
- Filtered indexes exclude soft-deleted records

---

## Next Steps

After successful migration:

1. Update Edge Functions to use tables instead of KV store
2. Test API endpoints with real database
3. Verify RLS policies work correctly
4. Set up backup schedule
5. Monitor audit logs
6. Plan for products table migration (future)

---

**Migration Version:** 1.0.0  
**Database Engine:** PostgreSQL 15+  
**Required Extensions:** uuid-ossp, pgcrypto  
**Supabase Version:** Latest
