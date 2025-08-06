-- Migration SQL: Supabase to Neon Database
-- This file contains only the new tables and modifications needed
-- to migrate from Supabase Auth to Neon-based authentication

-- Step 1: Create new authentication tables (already in schema.sql)
-- These tables replace Supabase auth functionality:
-- users, sessions, password_reset_tokens, email_verification_tokens, magic_link_tokens, oauth_providers

-- Step 2: Update existing tables to use new structure

-- Add columns to existing tables that reference Supabase auth
ALTER TABLE fragments ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id);
ALTER TABLE fragments ADD COLUMN IF NOT EXISTS team_id UUID REFERENCES teams(id);

-- Update foreign key constraints
-- Note: These will need to be run after data migration

-- Step 3: Create migration view for Supabase compatibility
CREATE OR REPLACE VIEW supabase_auth_users AS 
SELECT 
    id as uid,
    email,
    email_verified,
    full_name as raw_user_meta_data,
    avatar_url,
    provider,
    provider_id,
    last_sign_in_at,
    created_at,
    updated_at
FROM users;

-- Step 4: Create function to simulate Supabase auth methods
CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID AS $$
BEGIN
    RETURN current_setting('app.current_user_id', true)::UUID;
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION auth.jwt() RETURNS JSONB AS $$
BEGIN
    RETURN current_setting('app.current_jwt', true)::JSONB;
END;
$$ LANGUAGE plpgsql STABLE;

-- Step 5: Create indexes for migration queries
CREATE INDEX IF NOT EXISTS idx_fragments_user_id ON fragments(user_id);
CREATE INDEX IF NOT EXISTS idx_fragments_team_id ON fragments(team_id);

-- Step 6: Migration helper functions
CREATE OR REPLACE FUNCTION migrate_supabase_user(supabase_user_data JSONB) RETURNS UUID AS $$
DECLARE
    new_user_id UUID;
BEGIN
    INSERT INTO users (
        id,
        email,
        email_verified,
        full_name,
        avatar_url,
        provider,
        provider_id,
        metadata,
        last_sign_in_at,
        created_at,
        updated_at
    ) VALUES (
        (supabase_user_data->>'id')::UUID,
        supabase_user_data->>'email',
        (supabase_user_data->>'email_confirmed_at') IS NOT NULL,
        supabase_user_data->'raw_user_meta_data'->>'full_name',
        supabase_user_data->'raw_user_meta_data'->>'avatar_url',
        COALESCE(supabase_user_data->>'app_metadata'->>'provider', 'email'),
        supabase_user_data->>'id',
        supabase_user_data->'raw_user_meta_data',
        (supabase_user_data->>'last_sign_in_at')::TIMESTAMP WITH TIME ZONE,
        (supabase_user_data->>'created_at')::TIMESTAMP WITH TIME ZONE,
        (supabase_user_data->>'updated_at')::TIMESTAMP WITH TIME ZONE
    ) ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        email_verified = EXCLUDED.email_verified,
        full_name = EXCLUDED.full_name,
        avatar_url = EXCLUDED.avatar_url,
        last_sign_in_at = EXCLUDED.last_sign_in_at,
        updated_at = EXCLUDED.updated_at
    RETURNING id INTO new_user_id;
    
    RETURN new_user_id;
END;
$$ LANGUAGE plpgsql;

-- Step 7: Create triggers for updated_at on existing tables
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to any existing tables that need it
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'fragments') THEN
        ALTER TABLE fragments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        DROP TRIGGER IF EXISTS update_fragments_updated_at ON fragments;
        CREATE TRIGGER update_fragments_updated_at BEFORE UPDATE ON fragments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

-- Step 8: Create migration verification queries
-- These can be used to verify migration completion
CREATE OR REPLACE VIEW migration_status AS
SELECT 
    'users' as table_name,
    COUNT(*) as record_count,
    MIN(created_at) as earliest_record,
    MAX(updated_at) as latest_update
FROM users

UNION ALL

SELECT 
    'sessions' as table_name,
    COUNT(*) as record_count,
    MIN(created_at) as earliest_record,
    MAX(updated_at) as latest_update
FROM sessions

UNION ALL

SELECT 
    'teams' as table_name,
    COUNT(*) as record_count,
    MIN(created_at) as earliest_record,
    MAX(updated_at) as latest_update
FROM teams

UNION ALL

SELECT 
    'fragments' as table_name,
    COUNT(*) as record_count,
    MIN(created_at) as earliest_record,
    MAX(updated_at) as latest_update
FROM fragments;

-- Step 9: Create user management functions
CREATE OR REPLACE FUNCTION create_user_with_team(
    p_email VARCHAR(255),
    p_password_hash VARCHAR(255),
    p_full_name VARCHAR(255),
    p_team_name VARCHAR(255)
) RETURNS TABLE(user_id UUID, team_id UUID) AS $$
DECLARE
    new_user_id UUID;
    new_team_id UUID;
BEGIN
    -- Create user
    INSERT INTO users (email, password_hash, full_name)
    VALUES (p_email, p_password_hash, p_full_name)
    RETURNING id INTO new_user_id;
    
    -- Create team
    INSERT INTO teams (name, email, tier)
    VALUES (p_team_name, p_email, 'free')
    RETURNING id INTO new_team_id;
    
    -- Link user to team
    INSERT INTO users_teams (user_id, team_id, role, is_default)
    VALUES (new_user_id, new_team_id, 'owner', true);
    
    RETURN QUERY SELECT new_user_id, new_team_id;
END;
$$ LANGUAGE plpgsql;

-- Step 10: Authentication functions
CREATE OR REPLACE FUNCTION authenticate_user(
    p_email VARCHAR(255),
    p_password_hash VARCHAR(255)
) RETURNS TABLE(
    user_id UUID,
    session_token VARCHAR(255),
    access_token VARCHAR(255),
    refresh_token VARCHAR(255),
    expires_at TIMESTAMP WITH TIME ZONE
) AS $$
DECLARE
    found_user_id UUID;
    new_session_token VARCHAR(255);
    new_access_token VARCHAR(255);
    new_refresh_token VARCHAR(255);
    session_expiry TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Validate user
    SELECT id INTO found_user_id FROM users WHERE email = p_email AND password_hash = p_password_hash;
    
    IF found_user_id IS NULL THEN
        RETURN;
    END IF;
    
    -- Generate tokens
    new_session_token := encode(gen_random_bytes(32), 'hex');
    new_access_token := encode(gen_random_bytes(32), 'hex');
    new_refresh_token := encode(gen_random_bytes(32), 'hex');
    session_expiry := NOW() + INTERVAL '24 hours';
    
    -- Create session
    INSERT INTO sessions (user_id, session_token, access_token, refresh_token, expires_at)
    VALUES (found_user_id, new_session_token, new_access_token, new_refresh_token, session_expiry);
    
    -- Update last sign in
    UPDATE users SET last_sign_in_at = NOW() WHERE id = found_user_id;
    
    RETURN QUERY SELECT found_user_id, new_session_token, new_access_token, new_refresh_token, session_expiry;
END;
$$ LANGUAGE plpgsql;

-- Step 11: Cleanup commands for Supabase removal
-- These should be run after successful migration
-- DROP SCHEMA IF EXISTS auth CASCADE;
-- DROP SCHEMA IF EXISTS storage CASCADE;
-- DROP SCHEMA IF EXISTS realtime CASCADE;