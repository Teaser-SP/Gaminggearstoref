-- Migration: Enable RLS Policies
-- Description: Row-level security policies for all tables
-- Author: System
-- Date: 2026-06-01

-- ============================================
-- USER PROFILES RLS
-- ============================================

-- Enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own profile
CREATE POLICY "Users can view own profile"
    ON user_profiles
    FOR SELECT
    USING (auth.uid() = id);

-- Policy: Users can update their own profile
CREATE POLICY "Users can update own profile"
    ON user_profiles
    FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id AND role = (SELECT role FROM user_profiles WHERE id = auth.uid()));

-- Policy: Admins can view all profiles
CREATE POLICY "Admins can view all profiles"
    ON user_profiles
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    );

-- Policy: Admins can update profiles (including roles)
CREATE POLICY "Admins can update profiles"
    ON user_profiles
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    );

-- Policy: Service role bypass (for signup)
-- Note: This is handled by service_role key, no policy needed

-- ============================================
-- CATEGORIES RLS
-- ============================================

-- Enable RLS
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can view active categories
CREATE POLICY "Public read access to active categories"
    ON categories
    FOR SELECT
    USING (is_active = true AND deleted_at IS NULL);

-- Policy: Admins can view all categories (including inactive)
CREATE POLICY "Admins can view all categories"
    ON categories
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    );

-- Policy: Admins can insert categories
CREATE POLICY "Admins can insert categories"
    ON categories
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    );

-- Policy: Admins can update categories
CREATE POLICY "Admins can update categories"
    ON categories
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    );

-- Policy: Admins can delete categories
CREATE POLICY "Admins can delete categories"
    ON categories
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    );

-- ============================================
-- BRANDS RLS
-- ============================================

-- Enable RLS
ALTER TABLE brands ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can view active brands
CREATE POLICY "Public read access to active brands"
    ON brands
    FOR SELECT
    USING (is_active = true AND deleted_at IS NULL);

-- Policy: Admins can view all brands (including inactive)
CREATE POLICY "Admins can view all brands"
    ON brands
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    );

-- Policy: Admins can insert brands
CREATE POLICY "Admins can insert brands"
    ON brands
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    );

-- Policy: Admins can update brands
CREATE POLICY "Admins can update brands"
    ON brands
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    );

-- Policy: Admins can delete brands
CREATE POLICY "Admins can delete brands"
    ON brands
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    );

-- ============================================
-- AUDIT LOGS RLS
-- ============================================

-- Enable RLS
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Only admins can view audit logs
CREATE POLICY "Admins can view audit logs"
    ON audit_logs
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    );

-- Policy: No manual inserts (handled by triggers)
-- No INSERT policy - audit logs are only created via triggers

-- Policy: No updates to audit logs (immutable)
-- No UPDATE policy - audit logs should never be modified

-- Policy: Only super_admins can delete audit logs
CREATE POLICY "Super admins can delete audit logs"
    ON audit_logs
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE id = auth.uid()
            AND role = 'super_admin'
        )
    );

-- ============================================
-- HELPER FUNCTIONS FOR RLS
-- ============================================

-- Function to check if current user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM user_profiles
        WHERE id = auth.uid()
        AND role IN ('admin', 'super_admin')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if current user is super admin
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM user_profiles
        WHERE id = auth.uid()
        AND role = 'super_admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get current user role
CREATE OR REPLACE FUNCTION current_user_role()
RETURNS VARCHAR AS $$
BEGIN
    RETURN (
        SELECT role FROM user_profiles
        WHERE id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Verification
DO $$
BEGIN
    -- Check RLS is enabled
    IF NOT EXISTS (
        SELECT 1 FROM pg_tables
        WHERE tablename = 'user_profiles'
        AND rowsecurity = true
    ) THEN
        RAISE EXCEPTION 'RLS not enabled on user_profiles';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_tables
        WHERE tablename = 'categories'
        AND rowsecurity = true
    ) THEN
        RAISE EXCEPTION 'RLS not enabled on categories';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_tables
        WHERE tablename = 'brands'
        AND rowsecurity = true
    ) THEN
        RAISE EXCEPTION 'RLS not enabled on brands';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_tables
        WHERE tablename = 'audit_logs'
        AND rowsecurity = true
    ) THEN
        RAISE EXCEPTION 'RLS not enabled on audit_logs';
    END IF;

    RAISE NOTICE 'RLS policies created successfully';
END $$;
