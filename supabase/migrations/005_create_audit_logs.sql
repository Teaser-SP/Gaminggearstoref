-- Migration: Create Audit Logs Table
-- Description: Audit trail for all data modifications
-- Author: System
-- Date: 2026-06-01

-- Create audit_logs table
CREATE TABLE IF NOT EXISTS audit_logs (
    -- Primary key
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- What was changed
    table_name VARCHAR(100) NOT NULL,
    action VARCHAR(10) NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    record_id UUID NOT NULL,

    -- Who made the change
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,

    -- Data snapshots
    old_data JSONB,
    new_data JSONB,

    -- Request metadata
    ip_address INET,
    user_agent TEXT,

    -- Timestamp (no updated_at needed for audit logs)
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    -- Constraints
    CONSTRAINT check_action_has_data CHECK (
        (action = 'INSERT' AND new_data IS NOT NULL) OR
        (action = 'UPDATE' AND old_data IS NOT NULL AND new_data IS NOT NULL) OR
        (action = 'DELETE' AND old_data IS NOT NULL)
    )
);

-- Add comments
COMMENT ON TABLE audit_logs IS 'Audit trail for data modifications';
COMMENT ON COLUMN audit_logs.table_name IS 'Name of the table that was modified';
COMMENT ON COLUMN audit_logs.action IS 'Type of operation: INSERT, UPDATE, or DELETE';
COMMENT ON COLUMN audit_logs.record_id IS 'ID of the record that was modified';
COMMENT ON COLUMN audit_logs.user_id IS 'User who made the change';
COMMENT ON COLUMN audit_logs.old_data IS 'Data before change (UPDATE/DELETE)';
COMMENT ON COLUMN audit_logs.new_data IS 'Data after change (INSERT/UPDATE)';
COMMENT ON COLUMN audit_logs.ip_address IS 'IP address of requester';
COMMENT ON COLUMN audit_logs.user_agent IS 'User agent string of requester';

-- Create indexes for common queries
CREATE INDEX idx_audit_logs_table_name ON audit_logs(table_name);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_record_id ON audit_logs(record_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_table_record ON audit_logs(table_name, record_id);
CREATE INDEX idx_audit_logs_user_created ON audit_logs(user_id, created_at DESC);

-- Create composite index for common filter combinations
CREATE INDEX idx_audit_logs_filters ON audit_logs(table_name, action, user_id, created_at DESC);

-- Create trigger function for audit logging
CREATE OR REPLACE FUNCTION create_audit_log()
RETURNS TRIGGER AS $$
DECLARE
    audit_user_id UUID;
BEGIN
    -- Try to get user_id from session
    BEGIN
        audit_user_id := auth.uid();
    EXCEPTION WHEN OTHERS THEN
        audit_user_id := NULL;
    END;

    -- Insert audit log
    IF (TG_OP = 'DELETE') THEN
        INSERT INTO audit_logs (table_name, action, record_id, user_id, old_data)
        VALUES (TG_TABLE_NAME, TG_OP, OLD.id, audit_user_id, to_jsonb(OLD));
        RETURN OLD;

    ELSIF (TG_OP = 'UPDATE') THEN
        INSERT INTO audit_logs (table_name, action, record_id, user_id, old_data, new_data)
        VALUES (TG_TABLE_NAME, TG_OP, NEW.id, audit_user_id, to_jsonb(OLD), to_jsonb(NEW));
        RETURN NEW;

    ELSIF (TG_OP = 'INSERT') THEN
        INSERT INTO audit_logs (table_name, action, record_id, user_id, new_data)
        VALUES (TG_TABLE_NAME, TG_OP, NEW.id, audit_user_id, to_jsonb(NEW));
        RETURN NEW;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Apply audit triggers to tables
CREATE TRIGGER trigger_audit_user_profiles
    AFTER INSERT OR UPDATE OR DELETE ON user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER trigger_audit_categories
    AFTER INSERT OR UPDATE OR DELETE ON categories
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER trigger_audit_brands
    AFTER INSERT OR UPDATE OR DELETE ON brands
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

-- Verification
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'audit_logs') THEN
        RAISE EXCEPTION 'audit_logs table not created';
    END IF;
    RAISE NOTICE 'audit_logs table created successfully';
END $$;
