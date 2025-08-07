-- Complete Row Level Security (RLS) Schema for Fragments Application
-- This file contains comprehensive RLS policies for authenticated and anonymous users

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
-- Anonymous users can only view public profiles (if any)
CREATE POLICY "anonymous view public users" ON users
  FOR SELECT
  TO anon
  USING (false); -- No public user viewing for anonymous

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

-- Token tables policies (password_reset, email_verification, magic_link)
CREATE POLICY "anonymous token access" ON password_reset_tokens
  FOR SELECT
  TO anon
  USING (false);

CREATE POLICY "authenticated no token access" ON password_reset_tokens
  FOR ALL
  TO authenticated
  USING (false);

CREATE POLICY "anonymous token access" ON email_verification_tokens
  FOR SELECT
  TO anon
  USING (false);

CREATE POLICY "authenticated no token access" ON email_verification_tokens
  FOR ALL
  TO authenticated
  USING (false);

CREATE POLICY "anonymous token access" ON magic_link_tokens
  FOR SELECT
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
  USING (false); -- No public fragments for anonymous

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