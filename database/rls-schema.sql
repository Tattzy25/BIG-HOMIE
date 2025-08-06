-- Row Level Security (RLS) Schema for Fragments Application
-- This file contains all the RLS policies to be applied to the database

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

-- Users table policies
CREATE POLICY "view own profile" ON users
  FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR external_id::uuid = auth.uid());

CREATE POLICY "update own profile" ON users
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR external_id::uuid = auth.uid());

-- Teams table policies
CREATE POLICY "view team members" ON teams
  FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM users_teams ut 
    WHERE ut.team_id = id 
    AND (ut.user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = ut.user_id 
      AND u.external_id::uuid = auth.uid()
    ))
  ));

CREATE POLICY "update team owners" ON teams
  FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM users_teams ut 
    WHERE ut.team_id = id 
    AND ut.role IN ('owner', 'admin')
    AND (ut.user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = ut.user_id 
      AND u.external_id::uuid = auth.uid()
    ))
  ));

-- Users_teams table policies
CREATE POLICY "view own memberships" ON users_teams
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM users u 
    WHERE u.id = user_id 
    AND u.external_id::uuid = auth.uid()
  ));

CREATE POLICY "manage team memberships" ON users_teams
  FOR ALL
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM users_teams ut 
    WHERE ut.team_id = team_id 
    AND ut.role IN ('owner', 'admin')
    AND (ut.user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = ut.user_id 
      AND u.external_id::uuid = auth.uid()
    ))
  ));

-- Sessions table policies
CREATE POLICY "view own sessions" ON sessions
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM users u 
    WHERE u.id = user_id 
    AND u.external_id::uuid = auth.uid()
  ));

CREATE POLICY "manage own sessions" ON sessions
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM users u 
    WHERE u.id = user_id 
    AND u.external_id::uuid = auth.uid()
  ));

-- Fragments table policies
CREATE POLICY "create fragments" ON fragments
  FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM users_teams ut 
    WHERE ut.team_id = team_id 
    AND (ut.user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = ut.user_id 
      AND u.external_id::uuid = auth.uid()
    ))
  ));

CREATE POLICY "view fragments" ON fragments
  FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM users_teams ut 
    WHERE ut.team_id = team_id 
    AND (ut.user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = ut.user_id 
      AND u.external_id::uuid = auth.uid()
    ))
  ));

CREATE POLICY "update fragments" ON fragments
  FOR UPDATE
  TO authenticated
  USING (created_by = auth.uid() OR created_by = (
    SELECT u.id FROM users u WHERE u.external_id::uuid = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM users_teams ut 
    WHERE ut.team_id = team_id 
    AND ut.role IN ('owner', 'admin')
    AND (ut.user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = ut.user_id 
      AND u.external_id::uuid = auth.uid()
    ))
  ));

CREATE POLICY "delete fragments" ON fragments
  FOR DELETE
  TO authenticated
  USING (created_by = auth.uid() OR created_by = (
    SELECT u.id FROM users u WHERE u.external_id::uuid = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM users_teams ut 
    WHERE ut.team_id = team_id 
    AND ut.role IN ('owner', 'admin')
    AND (ut.user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = ut.user_id 
      AND u.external_id::uuid = auth.uid()
    ))
  ));

-- Fragment executions table policies
CREATE POLICY "view fragment executions" ON fragment_executions
  FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM fragments f
    JOIN users_teams ut ON f.team_id = ut.team_id
    WHERE f.id = fragment_id 
    AND (ut.user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = ut.user_id 
      AND u.external_id::uuid = auth.uid()
    ))
  ));

CREATE POLICY "create fragment executions" ON fragment_executions
  FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM fragments f
    JOIN users_teams ut ON f.team_id = ut.team_id
    WHERE f.id = fragment_id 
    AND (ut.user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = ut.user_id 
      AND u.external_id::uuid = auth.uid()
    ))
  ));

-- API keys table policies
CREATE POLICY "view team api keys" ON api_keys
  FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM users_teams ut 
    WHERE ut.team_id = team_id 
    AND ut.role IN ('owner', 'admin')
    AND (ut.user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = ut.user_id 
      AND u.external_id::uuid = auth.uid()
    ))
  ));

CREATE POLICY "manage team api keys" ON api_keys
  FOR ALL
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM users_teams ut 
    WHERE ut.team_id = team_id 
    AND ut.role IN ('owner', 'admin')
    AND (ut.user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = ut.user_id 
      AND u.external_id::uuid = auth.uid()
    ))
  ));

-- Rate limits table policies
CREATE POLICY "view own rate limits" ON rate_limits
  FOR SELECT
  TO authenticated
  USING (identifier = auth.uid()::text OR identifier = (
    SELECT u.external_id::text FROM users u WHERE u.id = auth.uid()
  ));

CREATE POLICY "manage own rate limits" ON rate_limits
  FOR ALL
  TO authenticated
  USING (identifier = auth.uid()::text OR identifier = (
    SELECT u.external_id::text FROM users u WHERE u.id = auth.uid()
  ));

-- Audit logs table policies
CREATE POLICY "view team audit logs" ON audit_logs
  FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM users_teams ut 
    WHERE ut.team_id = team_id 
    AND ut.role IN ('owner', 'admin')
    AND (ut.user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = ut.user_id 
      AND u.external_id::uuid = auth.uid()
    ))
  ));

CREATE POLICY "create audit logs" ON audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() OR user_id = (
    SELECT u.id FROM users u WHERE u.external_id::uuid = auth.uid()
  ));