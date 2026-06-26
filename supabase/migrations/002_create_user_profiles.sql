-- Migration: Create User Profiles Table
-- Description: User profile data extending Supabase Auth users
-- Author: System
-- Date: 2026-06-01

-- Create user_profiles table
CREATE TABLE IF NOT EXISTS user_profiles (
    -- Primary key references auth.users
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Profile fields
    username VARCHAR(30) UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),

    -- Address stored as JSONB
    address JSONB DEFAULT '{}'::jsonb,

    -- User preferences
    preferences JSONB DEFAULT '{}'::jsonb,

    -- Role (enum type for type safety)
    role VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'super_admin')),

    -- Status
    is_active BOOLEAN NOT NULL DEFAULT true,

    -- Timestamps
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    -- Soft delete support
    deleted_at TIMESTAMP WITH TIME ZONE
);

-- Add comments
COMMENT ON TABLE user_profiles IS 'Extended user profile data linked to Supabase Auth users';
COMMENT ON COLUMN user_profiles.id IS 'References auth.users.id';
COMMENT ON COLUMN user_profiles.role IS 'User role: customer, admin, or super_admin';
COMMENT ON COLUMN user_profiles.address IS 'User address stored as JSON object';
COMMENT ON COLUMN user_profiles.preferences IS 'User preferences and settings';
COMMENT ON COLUMN user_profiles.deleted_at IS 'Timestamp for soft delete (NULL = active)';

-- Create indexes
CREATE INDEX idx_user_profiles_username ON user_profiles(username) WHERE deleted_at IS NULL;
CREATE INDEX idx_user_profiles_role ON user_profiles(role) WHERE deleted_at IS NULL;
CREATE INDEX idx_user_profiles_is_active ON user_profiles(is_active) WHERE deleted_at IS NULL;
CREATE INDEX idx_user_profiles_created_at ON user_profiles(created_at);
CREATE INDEX idx_user_profiles_deleted_at ON user_profiles(deleted_at);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_user_profiles_updated_at
    BEFORE UPDATE ON user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create trigger to auto-create profile on user signup
CREATE OR REPLACE FUNCTION create_user_profile()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO user_profiles (id, full_name, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
        'customer'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_create_user_profile
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION create_user_profile();

-- Verification
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_profiles') THEN
        RAISE EXCEPTION 'user_profiles table not created';
    END IF;
    RAISE NOTICE 'user_profiles table created successfully';
END $$;
