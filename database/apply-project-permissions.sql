-- APPLY PROJECT PERMISSIONS TO EXISTING DATABASE
-- This script applies the project permissions schema to your NEON database
-- Run this script to create the complete project permissions system

-- ===========================================
-- STEP 1: CREATE PROJECTS TABLE
-- ===========================================

CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  visibility VARCHAR(20) DEFAULT 'private' CHECK (visibility IN ('private', 'team', 'public')),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES users(id),
  
  UNIQUE(team_id, name)
);

-- ===========================================
-- STEP 2: CREATE PROJECT MEMBERS TABLE
-- ===========================================

CREATE TABLE IF NOT EXISTS project_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(50) NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'editor', 'viewer')),
  permissions JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(project_id, user_id)
);

-- ===========================================
-- STEP 3: ADD PROJECT_ID TO FRAGMENTS
-- ===========================================

-- Add project_id column to fragments table
ALTER TABLE fragments 
ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES projects(id) ON DELETE SET NULL;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_fragments_project ON fragments(project_id);
CREATE INDEX IF NOT EXISTS idx_projects_team ON projects(team_id);
CREATE INDEX IF NOT EXISTS idx_projects_visibility ON projects(visibility);
CREATE INDEX IF NOT EXISTS idx_project_members_project ON project_members(project_id);
CREATE INDEX IF NOT EXISTS idx_project_members_user ON project_members(user_id);
CREATE INDEX IF NOT EXISTS idx_project_members_role ON project_members(role);

-- ===========================================
-- STEP 4: CREATE HELPER FUNCTIONS
-- ===========================================

-- Function to get internal user ID from auth
CREATE OR REPLACE FUNCTION get_internal_user_id()
RETURNS UUID AS $$
DECLARE
    internal_id UUID;
BEGIN
    SELECT id INTO internal_id 
    FROM users 
    WHERE external_id::uuid = auth.uid() OR id = auth.uid();
    RETURN internal_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get project role
CREATE OR REPLACE FUNCTION get_project_role(project_uuid UUID)
RETURNS VARCHAR AS $$
DECLARE
  user_role VARCHAR;
BEGIN
  SELECT role INTO user_role
  FROM project_members pm
  WHERE pm.project_id = project_uuid
  AND pm.user_id = get_internal_user_id();
  
  -- If no project role, check team role
  IF user_role IS NULL THEN
    SELECT ut.role INTO user_role
    FROM users_teams ut
    WHERE ut.team_id = (SELECT team_id FROM projects WHERE id = project_uuid)
    AND ut.user_id = get_internal_user_id();
    
    -- Convert team roles to project roles
    IF user_role = 'owner' THEN
      user_role := 'owner';
    ELSIF user_role = 'admin' THEN
      user_role := 'admin';
    ELSIF user_role = 'member' THEN
      user_role := 'editor';
    END IF;
  END IF;
  
  RETURN user_role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user has specific project permission
CREATE OR REPLACE FUNCTION has_project_permission(project_uuid UUID, permission TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  user_role VARCHAR;
  user_permissions JSONB;
BEGIN
  -- Get user role for this project
  user_role := get_project_role(project_uuid);
  
  -- If no role, no permissions
  IF user_role IS NULL THEN
    RETURN false;
  END IF;
  
  -- Check if permission is in user's specific permissions
  SELECT permissions INTO user_permissions
  FROM project_members pm
  WHERE pm.project_id = project_uuid
  AND pm.user_id = get_internal_user_id();
  
  -- Check specific permissions
  IF user_permissions IS NOT NULL AND permission = ANY(SELECT jsonb_array_elements_text(user_permissions)) THEN
    RETURN true;
  END IF;
  
  -- Check role-based permissions
  CASE user_role
    WHEN 'owner' THEN
      RETURN permission IN (
        'delete_project', 'update_project', 'manage_project_members', 'read_project_members',
        'create_fragments', 'read_fragments', 'update_fragments', 'delete_fragments',
        'create_api_keys', 'read_api_keys', 'update_api_keys', 'delete_api_keys', 'use_api_keys',
        'create_sessions', 'read_sessions', 'update_sessions', 'delete_sessions',
        'create_executions', 'read_executions', 'create_audit_logs', 'read_audit_logs',
        'manage_project_settings', 'change_project_visibility', 'manage_billing',
        'view_analytics', 'export_data', 'import_data', 'manage_integrations',
        'manage_webhooks', 'read_webhooks', 'manage_templates', 'use_templates',
        'manage_environments', 'use_environments'
      );
    WHEN 'admin' THEN
      RETURN permission IN (
        'update_project', 'manage_project_members', 'read_project_members',
        'create_fragments', 'read_fragments', 'update_fragments', 'delete_fragments',
        'create_api_keys', 'read_api_keys', 'update_api_keys', 'use_api_keys',
        'create_sessions', 'read_sessions', 'update_sessions', 'delete_sessions',
        'create_executions', 'read_executions', 'create_audit_logs', 'read_audit_logs',
        'manage_project_settings', 'change_project_visibility', 'view_analytics',
        'export_data', 'import_data', 'manage_integrations', 'manage_webhooks',
        'read_webhooks', 'manage_templates', 'use_templates', 'manage_environments', 'use_environments'
      );
    WHEN 'editor' THEN
      RETURN permission IN (
        'create_fragments', 'read_fragments', 'update_fragments', 'delete_fragments',
        'create_api_keys', 'read_api_keys', 'use_api_keys', 'create_sessions',
        'read_sessions', 'create_executions', 'read_executions', 'read_audit_logs',
        'use_templates', 'use_environments'
      );
    WHEN 'viewer' THEN
      RETURN permission IN (
        'read_fragments', 'read_sessions', 'read_executions', 'read_audit_logs',
        'use_templates', 'use_environments'
      );
    ELSE
      RETURN false;
  END CASE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===========================================
-- STEP 5: ENABLE RLS ON NEW TABLES
-- ===========================================

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;

-- ===========================================
-- STEP 6: CREATE RLS POLICIES
-- ===========================================

-- Project policies
CREATE POLICY "anonymous no project access" ON projects
  FOR ALL TO anon USING (false);

CREATE POLICY "authenticated view accessible projects" ON projects
  FOR SELECT TO authenticated
  USING (
    visibility = 'public' OR
    get_project_role(id) IS NOT NULL OR
    EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = projects.team_id 
      AND ut.user_id = get_internal_user_id()
    )
  );

CREATE POLICY "authenticated create projects" ON projects
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = projects.team_id 
      AND ut.user_id = get_internal_user_id()
    ) AND
    created_by = get_internal_user_id()
  );

CREATE POLICY "authenticated update own projects" ON projects
  FOR UPDATE TO authenticated
  USING (
    has_project_permission(id, 'update_project') OR
    get_project_role(id) IN ('owner', 'admin')
  );

CREATE POLICY "authenticated delete own projects" ON projects
  FOR DELETE TO authenticated
  USING (
    has_project_permission(id, 'delete_project') OR
    get_project_role(id) = 'owner'
  );

-- Project member policies
CREATE POLICY "authenticated view project members" ON project_members
  FOR SELECT TO authenticated
  USING (
    project_id IN (
      SELECT id FROM projects 
      WHERE visibility = 'public' OR 
            get_project_role(id) IS NOT NULL OR
            EXISTS (
              SELECT 1 FROM users_teams ut 
              WHERE ut.team_id = projects.team_id 
              AND ut.user_id = get_internal_user_id()
            )
    )
  );

CREATE POLICY "authenticated manage project members" ON project_members
  FOR ALL TO authenticated
  USING (
    has_project_permission(project_id, 'manage_project_members') OR
    get_project_role(project_id) IN ('owner', 'admin')
  );

-- Enhanced fragment policies with project permissions
CREATE POLICY "authenticated create project fragments" ON fragments
  FOR INSERT TO authenticated
  WITH CHECK (
    (project_id IS NULL AND EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = fragments.team_id 
      AND ut.user_id = get_internal_user_id()
    )) OR
    (project_id IS NOT NULL AND has_project_permission(project_id, 'create_fragments'))
  );

CREATE POLICY "authenticated view project fragments" ON fragments
  FOR SELECT TO authenticated
  USING (
    project_id IS NULL OR
    has_project_permission(project_id, 'read_fragments') OR
    (
      SELECT visibility FROM projects WHERE id = project_id
    ) = 'public'
  );

CREATE POLICY "authenticated update project fragments" ON fragments
  FOR UPDATE TO authenticated
  USING (
    (project_id IS NULL AND (user_id = get_internal_user_id() OR EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = fragments.team_id 
      AND ut.role IN ('owner', 'admin')
      AND ut.user_id = get_internal_user_id()
    ))) OR
    (project_id IS NOT NULL AND has_project_permission(project_id, 'update_fragments'))
  );

CREATE POLICY "authenticated delete project fragments" ON fragments
  FOR DELETE TO authenticated
  USING (
    (project_id IS NULL AND (user_id = get_internal_user_id() OR EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = fragments.team_id 
      AND ut.role IN ('owner', 'admin')
      AND ut.user_id = get_internal_user_id()
    ))) OR
    (project_id IS NOT NULL AND has_project_permission(project_id, 'delete_fragments'))
  );

-- ===========================================
-- STEP 7: CREATE DEFAULT PROJECTS FOR EXISTING TEAMS
-- ===========================================

-- Function to create default projects for existing teams
CREATE OR REPLACE FUNCTION create_default_projects_for_teams()
RETURNS VOID AS $$
DECLARE
  team_record RECORD;
  project_id UUID;
  creator_id UUID;
BEGIN
  -- Loop through all existing teams
  FOR team_record IN SELECT * FROM teams LOOP
    -- Get the team creator (first owner)
    SELECT ut.user_id INTO creator_id
    FROM users_teams ut
    WHERE ut.team_id = team_record.id AND ut.role = 'owner'
    ORDER BY ut.created_at ASC
    LIMIT 1;
    
    IF creator_id IS NOT NULL THEN
      -- Create default project
      INSERT INTO projects (team_id, name, description, created_by)
      VALUES (
        team_record.id,
        'default_project',
        'Default project for team ' || team_record.name,
        creator_id
      )
      RETURNING id INTO project_id;
      
      -- Add team creator as project owner
      INSERT INTO project_members (project_id, user_id, role)
      VALUES (project_id, creator_id, 'owner');
      
      -- Migrate existing fragments to default project
      UPDATE fragments 
      SET project_id = project_id 
      WHERE team_id = team_record.id AND project_id IS NULL;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===========================================
-- STEP 8: FORCE RLS ON ALL TABLES
-- ===========================================

ALTER TABLE projects FORCE ROW LEVEL SECURITY;
ALTER TABLE project_members FORCE ROW LEVEL SECURITY;

-- ===========================================
-- STEP 9: TEST THE SETUP
-- ===========================================

-- Test queries (run these after applying the script)
-- SELECT * FROM projects LIMIT 5;
-- SELECT * FROM project_members LIMIT 5;
-- SELECT has_project_permission('project_uuid', 'create_fragments');

-- ===========================================
-- USAGE INSTRUCTIONS
-- ===========================================
-- 1. Run this entire script in your NEON database
-- 2. Execute: SELECT create_default_projects_for_teams();
-- 3. Verify with: SELECT * FROM projects ORDER BY created_at DESC;
-- 4. Test permissions with: SELECT has_project_permission('project_uuid', 'read_fragments');

-- ===========================================
-- PERMISSION MAPPING FOR STACK AUTH INTEGRATION
-- ===========================================

-- This maps to your Stack Auth team permissions:
-- Team Creator Default Permissions → Project Owner Role
-- Team Member Default Permissions → Project Editor Role
-- Custom permissions can be added to project_members.permissions JSONB array

-- Example usage:
-- INSERT INTO project_members (project_id, user_id, role, permissions)
-- VALUES ('project_uuid', 'user_uuid', 'editor', '["create_fragments", "read_fragments", "update_fragments"]');