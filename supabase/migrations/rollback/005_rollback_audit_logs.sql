-- Rollback: Audit Logs Table
-- Description: Remove audit_logs table, triggers, and functions
-- Author: System
-- Date: 2026-06-01

-- Drop triggers on other tables
DROP TRIGGER IF EXISTS trigger_audit_brands ON brands;
DROP TRIGGER IF EXISTS trigger_audit_categories ON categories;
DROP TRIGGER IF EXISTS trigger_audit_user_profiles ON user_profiles;

-- Drop audit function
DROP FUNCTION IF EXISTS create_audit_log();

-- Drop audit_logs table
DROP TABLE IF EXISTS audit_logs;

-- Verification
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'audit_logs') THEN
        RAISE EXCEPTION 'audit_logs table still exists';
    END IF;
    RAISE NOTICE 'audit_logs rollback completed';
END $$;
