-- Complete Neon Database Schema for Code Homie Application
-- Migration from Supabase to Neon PostgreSQL

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users table (replaces Supabase auth.users)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    external_id VARCHAR(255) UNIQUE, -- Stack Auth user ID
    email VARCHAR(255) UNIQUE NOT NULL,
    email_verified BOOLEAN DEFAULT FALSE,
    password_hash VARCHAR(255),
    first_name VARCHAR(255),
    last_name VARCHAR(255),
    full_name VARCHAR(255),
    username VARCHAR(255) UNIQUE,
    avatar_url TEXT,
    has_image BOOLEAN DEFAULT FALSE,
    provider VARCHAR(50) DEFAULT 'stack',
    provider_id TEXT,
    primary_email_address VARCHAR(255),
    primary_phone_number VARCHAR(20),
    primary_web3_wallet VARCHAR(255),
    phone_number_verified BOOLEAN DEFAULT FALSE,
    two_factor_enabled BOOLEAN DEFAULT FALSE,
    public_metadata JSONB DEFAULT '{}',
    unsafe_metadata JSONB DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    last_sign_in_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Teams table
CREATE TABLE teams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    tier VARCHAR(50) DEFAULT 'free',
    stripe_customer_id VARCHAR(255),
    stripe_subscription_id VARCHAR(255),
    subscription_status VARCHAR(50) DEFAULT 'inactive',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User-Team relationships
CREATE TABLE users_teams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
    role VARCHAR(50) DEFAULT 'member',
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, team_id)
);

-- Sessions table (replaces Supabase auth.sessions)
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    access_token VARCHAR(255),
    refresh_token VARCHAR(255),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Password reset tokens
CREATE TABLE password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Email verification tokens
CREATE TABLE email_verification_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Magic link tokens
CREATE TABLE magic_link_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- OAuth providers
CREATE TABLE oauth_providers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL,
    provider_user_id VARCHAR(255) NOT NULL,
    access_token TEXT,
    refresh_token TEXT,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(provider, provider_user_id)
);

-- Fragments (code snippets/projects)
CREATE TABLE fragments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    content TEXT NOT NULL,
    language VARCHAR(50),
    template VARCHAR(50),
    tags TEXT[],
    is_public BOOLEAN DEFAULT FALSE,
    is_published BOOLEAN DEFAULT FALSE,
    published_url VARCHAR(255),
    team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Fragment executions/runs
CREATE TABLE fragment_executions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fragment_id UUID REFERENCES fragments(id) ON DELETE CASCADE,
    execution_id VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    output TEXT,
    error TEXT,
    duration_ms INTEGER,
    sandbox_id VARCHAR(255),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- API keys
CREATE TABLE api_keys (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
    key_hash VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    permissions TEXT[],
    last_used_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Rate limiting
CREATE TABLE rate_limits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    identifier VARCHAR(255) NOT NULL,
    action VARCHAR(50) NOT NULL,
    count INTEGER DEFAULT 1,
    window_start TIMESTAMP WITH TIME ZONE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(identifier, action, window_start)
);

-- Audit logs
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id UUID,
    metadata JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_external_id ON users(external_id);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_provider ON users(provider, provider_id);
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_token ON sessions(session_token);
CREATE INDEX idx_users_teams_user_id ON users_teams(user_id);
CREATE INDEX idx_users_teams_team_id ON users_teams(team_id);
CREATE INDEX idx_users_teams_default ON users_teams(user_id, is_default) WHERE is_default = TRUE;
CREATE INDEX idx_fragments_team_id ON fragments(team_id);
CREATE INDEX idx_fragments_user_id ON fragments(user_id);
CREATE INDEX idx_fragments_public ON fragments(is_public, is_published);
CREATE INDEX idx_fragment_executions_fragment_id ON fragment_executions(fragment_id);
CREATE INDEX idx_api_keys_team_id ON api_keys(team_id);
CREATE INDEX idx_api_keys_hash ON api_keys(key_hash);
CREATE INDEX idx_rate_limits_identifier ON rate_limits(identifier, action, window_start);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_team_id ON audit_logs(team_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

-- Updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_teams_updated_at BEFORE UPDATE ON teams FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_sessions_updated_at BEFORE UPDATE ON sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_fragments_updated_at BEFORE UPDATE ON fragments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_api_keys_updated_at BEFORE UPDATE ON api_keys FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE users_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE fragments ENABLE ROW LEVEL SECURITY;
ALTER TABLE fragment_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view own profile" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);

-- Teams policies
CREATE POLICY "Team members can view team" ON teams FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM users_teams 
        WHERE users_teams.team_id = teams.id 
        AND users_teams.user_id = auth.uid()
    )
);

-- Fragments policies
CREATE POLICY "Users can view own fragments" ON fragments FOR SELECT USING (
    user_id = auth.uid() OR 
    team_id IN (
        SELECT team_id FROM users_teams WHERE user_id = auth.uid()
    ) OR
    is_public = TRUE
);

CREATE POLICY "Users can create fragments" ON fragments FOR INSERT WITH CHECK (
    user_id = auth.uid() OR
    team_id IN (
        SELECT team_id FROM users_teams WHERE user_id = auth.uid()
    )
);

CREATE POLICY "Users can update own fragments" ON fragments FOR UPDATE USING (
    user_id = auth.uid() OR
    team_id IN (
        SELECT team_id FROM users_teams WHERE user_id = auth.uid()
    )
);

-- Insert default admin user (for initial setup)
INSERT INTO users (email, email_verified, full_name, provider) VALUES 
('admin@codehomie.com', true, 'Admin User', 'local');

-- Insert default team
INSERT INTO teams (name, email, tier) VALUES 
('Default Team', 'admin@codehomie.com', 'free');

-- Link admin user to default team
INSERT INTO users_teams (user_id, team_id, role, is_default) 
SELECT 
    (SELECT id FROM users WHERE email = 'admin@codehomie.com'),
    (SELECT id FROM teams WHERE email = 'admin@codehomie.com'),
    'owner',
    true;
-- Grant permissions to authenticated users
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Grant permissions to anonymous users  
GRANT USAGE ON SCHEMA public TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon;

-- Set default privileges for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO anon;
-- Complete Row Level Security (RLS) Policies
-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE users_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_verification_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE magic_link_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE oauth_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE fragments ENABLE ROW LEVEL SECURITY;
ALTER TABLE fragment_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to get user ID from auth
CREATE OR REPLACE FUNCTION get_user_id_from_auth() 
RETURNS UUID AS $$
BEGIN
    RETURN auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check if user is team member
CREATE OR REPLACE FUNCTION is_team_member(team_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM users_teams ut
        WHERE ut.team_id = team_uuid 
        AND (
            ut.user_id = get_user_id_from_auth() 
            OR EXISTS (
                SELECT 1 FROM users u 
                WHERE u.id = ut.user_id 
                AND u.external_id::uuid = get_user_id_from_auth()
            )
        )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check if user is team admin/owner
CREATE OR REPLACE FUNCTION is_team_admin(team_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM users_teams ut
        WHERE ut.team_id = team_uuid 
        AND ut.role IN ('owner', 'admin')
        AND (
            ut.user_id = get_user_id_from_auth() 
            OR EXISTS (
                SELECT 1 FROM users u 
                WHERE u.id = ut.user_id 
                AND u.external_id::uuid = get_user_id_from_auth()
            )
        )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to get internal user ID from auth
CREATE OR REPLACE FUNCTION get_internal_user_id()
RETURNS UUID AS $$
DECLARE
    internal_id UUID;
BEGIN
    SELECT id INTO internal_id 
    FROM users 
    WHERE external_id::uuid = get_user_id_from_auth() OR id = get_user_id_from_auth();
    RETURN internal_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Users table policies
CREATE POLICY "anonymous view public users" ON users
  FOR SELECT
  TO anon
  USING (false);

CREATE POLICY "authenticated view own profile" ON users
  FOR SELECT
  TO authenticated
  USING (id = get_internal_user_id() OR external_id::uuid = get_user_id_from_auth());

CREATE POLICY "authenticated update own profile" ON users
  FOR UPDATE
  TO authenticated
  USING (id = get_internal_user_id() OR external_id::uuid = get_user_id_from_auth())
  WITH CHECK (id = get_internal_user_id() OR external_id::uuid = get_user_id_from_auth());

-- Teams table policies
CREATE POLICY "anonymous no team access" ON teams
  FOR ALL
  TO anon
  USING (false);

CREATE POLICY "authenticated view member teams" ON teams
  FOR SELECT
  TO authenticated
  USING (is_team_member(id));

CREATE POLICY "authenticated update admin teams" ON teams
  FOR UPDATE
  TO authenticated
  USING (is_team_admin(id))
  WITH CHECK (is_team_admin(id));

-- Users_teams table policies
CREATE POLICY "anonymous no membership access" ON users_teams
  FOR ALL
  TO anon
  USING (false);

CREATE POLICY "authenticated view own memberships" ON users_teams
  FOR SELECT
  TO authenticated
  USING (user_id = get_internal_user_id() OR is_team_member(team_id));

CREATE POLICY "authenticated manage team memberships" ON users_teams
  FOR ALL
  TO authenticated
  USING (is_team_admin(team_id))
  WITH CHECK (is_team_admin(team_id));

-- Sessions table policies
CREATE POLICY "anonymous no session access" ON sessions
  FOR ALL
  TO anon
  USING (false);

CREATE POLICY "authenticated view own sessions" ON sessions
  FOR SELECT
  TO authenticated
  USING (user_id = get_internal_user_id());

CREATE POLICY "authenticated manage own sessions" ON sessions
  FOR ALL
  TO authenticated
  USING (user_id = get_internal_user_id())
  WITH CHECK (user_id = get_internal_user_id());

-- Token tables policies
CREATE POLICY "anonymous no token access" ON password_reset_tokens
  FOR ALL
  TO anon
  USING (false);

CREATE POLICY "authenticated no token access" ON password_reset_tokens
  FOR ALL
  TO authenticated
  USING (false);

CREATE POLICY "anonymous no token access" ON email_verification_tokens
  FOR ALL
  TO anon
  USING (false);

CREATE POLICY "authenticated no token access" ON email_verification_tokens
  FOR ALL
  TO authenticated
  USING (false);

CREATE POLICY "anonymous no token access" ON magic_link_tokens
  FOR ALL
  TO anon
  USING (false);

CREATE POLICY "authenticated no token access" ON magic_link_tokens
  FOR ALL
  TO authenticated
  USING (false);

-- OAuth providers table policies
CREATE POLICY "anonymous no oauth access" ON oauth_providers
  FOR ALL
  TO anon
  USING (false);

CREATE POLICY "authenticated view own oauth" ON oauth_providers
  FOR SELECT
  TO authenticated
  USING (user_id = get_internal_user_id());

CREATE POLICY "authenticated manage own oauth" ON oauth_providers
  FOR ALL
  TO authenticated
  USING (user_id = get_internal_user_id())
  WITH CHECK (user_id = get_internal_user_id());

-- Fragments table policies
CREATE POLICY "anonymous view public fragments" ON fragments
  FOR SELECT
  TO anon
  USING (false);

CREATE POLICY "authenticated create fragments" ON fragments
  FOR INSERT
  TO authenticated
  WITH CHECK (is_team_member(team_id));

CREATE POLICY "authenticated view team fragments" ON fragments
  FOR SELECT
  TO authenticated
  USING (is_team_member(team_id));

CREATE POLICY "authenticated update own fragments" ON fragments
  FOR UPDATE
  TO authenticated
  USING (user_id = get_internal_user_id() OR is_team_admin(team_id))
  WITH CHECK (user_id = get_internal_user_id() OR is_team_admin(team_id));

CREATE POLICY "authenticated delete own fragments" ON fragments
  FOR DELETE
  TO authenticated
  USING (user_id = get_internal_user_id() OR is_team_admin(team_id));

-- Fragment executions table policies
CREATE POLICY "anonymous no execution access" ON fragment_executions
  FOR ALL
  TO anon
  USING (false);

CREATE POLICY "authenticated view team executions" ON fragment_executions
  FOR SELECT
  TO authenticated
  USING (is_team_member((SELECT team_id FROM fragments WHERE id = fragment_id)));

CREATE POLICY "authenticated create executions" ON fragment_executions
  FOR INSERT
  TO authenticated
  WITH CHECK (is_team_member((SELECT team_id FROM fragments WHERE id = fragment_id)));

-- API keys table policies
CREATE POLICY "anonymous no api key access" ON api_keys
  FOR ALL
  TO anon
  USING (false);

CREATE POLICY "authenticated view team api keys" ON api_keys
  FOR SELECT
  TO authenticated
  USING (is_team_member(team_id));

CREATE POLICY "authenticated manage team api keys" ON api_keys
  FOR ALL
  TO authenticated
  USING (is_team_admin(team_id))
  WITH CHECK (is_team_admin(team_id));

-- Rate limits table policies
CREATE POLICY "anonymous rate limit access" ON rate_limits
  FOR SELECT
  TO anon
  USING (identifier = 'anonymous');

CREATE POLICY "anonymous create rate limits" ON rate_limits
  FOR INSERT
  TO anon
  WITH CHECK (identifier = 'anonymous');

CREATE POLICY "authenticated view own rate limits" ON rate_limits
  FOR SELECT
  TO authenticated
  USING (identifier = get_user_id_from_auth()::text OR identifier = get_internal_user_id()::text);

CREATE POLICY "authenticated manage own rate limits" ON rate_limits
  FOR ALL
  TO authenticated
  USING (identifier = get_user_id_from_auth()::text OR identifier = get_internal_user_id()::text)
  WITH CHECK (identifier = get_user_id_from_auth()::text OR identifier = get_internal_user_id()::text);

-- Audit logs table policies
CREATE POLICY "anonymous no audit access" ON audit_logs
  FOR ALL
  TO anon
  USING (false);

CREATE POLICY "authenticated view team audit logs" ON audit_logs
  FOR SELECT
  TO authenticated
  USING (team_id IS NULL OR is_team_member(team_id));

CREATE POLICY "authenticated create audit logs" ON audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = get_internal_user_id() OR team_id IS NULL OR is_team_member(team_id));

-- Force RLS on all tables
ALTER TABLE users FORCE ROW LEVEL SECURITY;
ALTER TABLE teams FORCE ROW LEVEL SECURITY;
ALTER TABLE users_teams FORCE ROW LEVEL SECURITY;
ALTER TABLE sessions FORCE ROW LEVEL SECURITY;
ALTER TABLE password_reset_tokens FORCE ROW LEVEL SECURITY;
ALTER TABLE email_verification_tokens FORCE ROW LEVEL SECURITY;
ALTER TABLE magic_link_tokens FORCE ROW LEVEL SECURITY;
ALTER TABLE oauth_providers FORCE ROW LEVEL SECURITY;
ALTER TABLE fragments FORCE ROW LEVEL SECURITY;
ALTER TABLE fragment_executions FORCE ROW LEVEL SECURITY;
ALTER TABLE api_keys FORCE ROW LEVEL SECURITY;
ALTER TABLE rate_limits FORCE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;
-- Team Creator Default Permissions
-- Grant these permissions to users who create a team
CREATE POLICY team_creator_delete_team ON teams
  FOR DELETE TO authenticated
  USING (is_team_admin(id));

CREATE POLICY team_creator_invite_members ON users_teams
  FOR INSERT TO authenticated
  WITH CHECK (is_team_admin(team_id));

CREATE POLICY team_creator_manage_api_keys ON api_keys
  FOR ALL TO authenticated
  USING (is_team_admin(team_id))
  WITH CHECK (is_team_admin(team_id));

CREATE POLICY team_creator_read_members ON users_teams
  FOR SELECT TO authenticated
  USING (is_team_member(team_id));

CREATE POLICY team_creator_remove_members ON users_teams
  FOR DELETE TO authenticated
  USING (is_team_admin(team_id));

CREATE POLICY team_creator_update_team ON teams
  FOR UPDATE TO authenticated
  USING (is_team_admin(id))
  WITH CHECK (is_team_admin(id));

CREATE POLICY team_creator_change_team_visibility ON teams
  FOR UPDATE TO authenticated
  USING (is_team_admin(id))
  WITH CHECK (is_team_admin(id));

CREATE POLICY team_creator_manage_billing ON teams
  FOR UPDATE TO authenticated
  USING (is_team_admin(id))
  WITH CHECK (is_team_admin(id));

CREATE POLICY team_creator_manage_fragments ON fragments
  FOR ALL TO authenticated
  USING (is_team_admin(team_id))
  WITH CHECK (is_team_admin(team_id));

CREATE POLICY team_creator_manage_sessions ON sessions
  FOR ALL TO authenticated
  USING (user_id = get_internal_user_id())
  WITH CHECK (user_id = get_internal_user_id());

CREATE POLICY team_creator_manage_team_settings ON teams
  FOR UPDATE TO authenticated
  USING (is_team_admin(id))
  WITH CHECK (is_team_admin(id));

CREATE POLICY team_creator_read_fragments ON fragments
  FOR SELECT TO authenticated
  USING (is_team_member(team_id));

CREATE POLICY team_creator_use_api_keys ON api_keys
  FOR SELECT TO authenticated
  USING (is_team_member(team_id));

CREATE POLICY team_creator_view_audit_logs ON audit_logs
  FOR SELECT TO authenticated
  USING (is_team_member(team_id));

-- Team Member Default Permissions
-- Grant these permissions to users who join a team
CREATE POLICY team_member_invite_members ON users_teams
  FOR INSERT TO authenticated
  WITH CHECK (is_team_member(team_id));

CREATE POLICY team_member_view_members ON users_teams
  FOR SELECT TO authenticated
  USING (is_team_member(team_id));

CREATE POLICY team_member_create_fragments ON fragments
  FOR INSERT TO authenticated
  WITH CHECK (is_team_member(team_id));

CREATE POLICY team_member_read_fragments ON fragments
  FOR SELECT TO authenticated
  USING (is_team_member(team_id));

CREATE POLICY team_member_update_own_fragments ON fragments
  FOR UPDATE TO authenticated
  USING (user_id = get_internal_user_id() AND is_team_member(team_id))
  WITH CHECK (user_id = get_internal_user_id() AND is_team_member(team_id));

CREATE POLICY team_member_delete_own_fragments ON fragments
  FOR DELETE TO authenticated
  USING (user_id = get_internal_user_id() AND is_team_member(team_id));

CREATE POLICY team_member_use_api_keys ON api_keys
  FOR SELECT TO authenticated
  USING (is_team_member(team_id));

CREATE POLICY team_member_view_team ON teams
  FOR SELECT TO authenticated
  USING (is_team_member(id));

CREATE POLICY team_member_view_audit_logs ON audit_logs
  FOR SELECT TO authenticated
  USING (is_team_member(team_id));