-- Rollback: User Profiles Table
-- Description: Remove user_profiles table and related objects
-- Author: System
-- Date: 2026-06-01

-- Drop trigger on auth.users
DROP TRIGGER IF EXISTS trigger_create_user_profile ON auth.users;

-- Drop triggers on user_profiles
DROP TRIGGER IF EXISTS trigger_user_profiles_updated_at ON user_profiles;

-- Drop functions
DROP FUNCTION IF EXISTS create_user_profile();

-- Drop indexes
DROP INDEX IF EXISTS idx_user_profiles_deleted_at;
DROP INDEX IF EXISTS idx_user_profiles_created_at;
DROP INDEX IF EXISTS idx_user_profiles_is_active;
DROP INDEX IF EXISTS idx_user_profiles_role;
DROP INDEX IF EXISTS idx_user_profiles_username;

-- Drop table
DROP TABLE IF EXISTS user_profiles;

-- Verification
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_profiles') THEN
        RAISE EXCEPTION 'user_profiles table still exists';
    END IF;
    RAISE NOTICE 'user_profiles rollback completed';
END $$;
