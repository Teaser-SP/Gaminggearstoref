-- Rollback: RLS Policies
-- Description: Remove all RLS policies and helper functions
-- Author: System
-- Date: 2026-06-01

-- Drop helper functions
DROP FUNCTION IF EXISTS is_admin();
DROP FUNCTION IF EXISTS is_super_admin();
DROP FUNCTION IF EXISTS current_user_role();

-- Drop audit_logs policies
DROP POLICY IF EXISTS "Admins can view audit logs" ON audit_logs;
DROP POLICY IF EXISTS "Super admins can delete audit logs" ON audit_logs;

-- Drop brands policies
DROP POLICY IF EXISTS "Public read access to active brands" ON brands;
DROP POLICY IF EXISTS "Admins can view all brands" ON brands;
DROP POLICY IF EXISTS "Admins can insert brands" ON brands;
DROP POLICY IF EXISTS "Admins can update brands" ON brands;
DROP POLICY IF EXISTS "Admins can delete brands" ON brands;

-- Drop categories policies
DROP POLICY IF EXISTS "Public read access to active categories" ON categories;
DROP POLICY IF EXISTS "Admins can view all categories" ON categories;
DROP POLICY IF EXISTS "Admins can insert categories" ON categories;
DROP POLICY IF EXISTS "Admins can update categories" ON categories;
DROP POLICY IF EXISTS "Admins can delete categories" ON categories;

-- Drop user_profiles policies
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Admins can update profiles" ON user_profiles;

-- Disable RLS
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE brands DISABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs DISABLE ROW LEVEL SECURITY;

-- Verification
DO $$
BEGIN
    RAISE NOTICE 'RLS policies rollback completed';
END $$;
