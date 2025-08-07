-- LEGENDARY PROJECT PERMISSIONS SCHEMA
-- Comprehensive project-level permissions integrated with team-based access control
-- Compatible with NEON database and existing RLS policies

-- ===========================================
-- PROJECTS TABLE
-- ===========================================

-- Create projects table with team association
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

-- Create project_members table for granular permissions
CREATE TABLE IF NOT EXISTS project_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(50) NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'editor', 'viewer')),
  permissions JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(project_id, user_id)
);

-- ===========================================
-- PROJECT PERMISSIONS ENUM
-- ===========================================

-- Create enum for project permissions (lowercase, numbers, :, _ only)
CREATE TYPE project_permission AS ENUM (
  'delete_project',
  'update_project',
  'manage_project_members',
  'read_project_members',
  'create_fragments',
  'read_fragments',
  'update_fragments',
  'delete_fragments',
  'create_api_keys',
  'read_api_keys',
  'update_api_keys',
  'delete_api_keys',
  'use_api_keys',
  'create_sessions',
  'read_sessions',
  'update_sessions',
  'delete_sessions',
  'create_executions',
  'read_executions',
  'create_audit_logs',
  'read_audit_logs',
  'manage_project_settings',
  'change_project_visibility',
  'manage_billing',
  'view_analytics',
  'export_data',
  'import_data',
  'manage_integrations',
  'manage_webhooks',
  'read_webhooks',
  'manage_templates',
  'use_templates',
  'manage_environments',
  'use_environments'
);

-- ===========================================
-- HELPER FUNCTIONS
-- ===========================================

-- Function to get project member role
CREATE OR REPLACE FUNCTION get_project_role(project_uuid UUID)
RETURNS VARCHAR AS $$
DECLARE
  user_role VARCHAR;
BEGIN
  SELECT role INTO user_role
  FROM project_members pm
  WHERE pm.project_id = project_uuid
  AND (
    pm.user_id = get_internal_user_id()
    OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = pm.user_id 
      AND u.external_id::uuid = get_user_id_from_auth()
    )
  );
  
  -- If no project role, check team role
  IF user_role IS NULL THEN
    SELECT ut.role INTO user_role
    FROM users_teams ut
    WHERE ut.team_id = (SELECT team_id FROM projects WHERE id = project_uuid)
    AND (
      ut.user_id = get_internal_user_id()
      OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = get_user_id_from_auth()
      )
    );
    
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
  AND (
    pm.user_id = get_internal_user_id()
    OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = pm.user_id 
      AND u.external_id::uuid = get_user_id_from_auth()
    )
  );
  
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
-- RLS POLICIES FOR PROJECTS
-- ===========================================

-- Enable RLS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;

-- Anonymous policies (no access)
CREATE POLICY "anonymous no project access" ON projects
  FOR ALL TO anon USING (false);

CREATE POLICY "anonymous no project member access" ON project_members
  FOR ALL TO anon USING (false);

-- Project policies for authenticated users
CREATE POLICY "authenticated view accessible projects" ON projects
  FOR SELECT TO authenticated
  USING (
    visibility = 'public' OR
    get_project_role(id) IS NOT NULL OR
    is_team_member(team_id)
  );

CREATE POLICY "authenticated create projects" ON projects
  FOR INSERT TO authenticated
  WITH CHECK (
    is_team_member(team_id) AND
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
            is_team_member(team_id)
    )
  );

CREATE POLICY "authenticated manage project members" ON project_members
  FOR ALL TO authenticated
  USING (
    has_project_permission(project_id, 'manage_project_members') OR
    get_project_role(project_id) IN ('owner', 'admin')
  );

-- ===========================================
-- PROJECT-LEVEL FRAGMENT POLICIES
-- ===========================================

-- Add project_id to fragments table
ALTER TABLE fragments 
ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES projects(id) ON DELETE SET NULL;

-- Create index for project_id
CREATE INDEX IF NOT EXISTS idx_fragments_project ON fragments(project_id);

-- Enhanced fragment policies with project permissions
CREATE POLICY "authenticated create project fragments" ON fragments
  FOR INSERT TO authenticated
  WITH CHECK (
    (project_id IS NULL AND is_team_member(team_id)) OR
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
    (project_id IS NULL AND (user_id = get_internal_user_id() OR is_team_admin(team_id))) OR
    (project_id IS NOT NULL AND has_project_permission(project_id, 'update_fragments'))
  );

CREATE POLICY "authenticated delete project fragments" ON fragments
  FOR DELETE TO authenticated
  USING (
    (project_id IS NULL AND (user_id = get_internal_user_id() OR is_team_admin(team_id))) OR
    (project_id IS NOT NULL AND has_project_permission(project_id, 'delete_fragments'))
  );

-- ===========================================
-- DEFAULT PROJECT PERMISSIONS
-- ===========================================

-- Function to create default project permissions for team creator
CREATE OR REPLACE FUNCTION create_default_project_permissions()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert project creator as owner with all permissions
  INSERT INTO project_members (project_id, user_id, role, permissions)
  VALUES (
    NEW.id,
    NEW.created_by,
    'owner',
    '[]'::jsonb
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-create project creator permissions
CREATE TRIGGER trigger_create_project_creator_permissions
  AFTER INSERT ON projects
  FOR EACH ROW
  EXECUTE FUNCTION create_default_project_permissions();

-- ===========================================
-- MIGRATION SCRIPTS
-- ===========================================

-- Function to migrate existing fragments to projects
CREATE OR REPLACE FUNCTION migrate_fragments_to_projects()
RETURNS VOID AS $$
DECLARE
  team_record RECORD;
  project_id UUID;
BEGIN
  -- Create default projects for each team
  FOR team_record IN SELECT * FROM teams LOOP
    INSERT INTO projects (team_id, name, description, created_by)
    VALUES (
      team_record.id,
      'Default Project',
      'Default project for team ' || team_record.name,
      (SELECT id FROM users WHERE external_id::uuid = get_user_id_from_auth() LIMIT 1)
    )
    RETURNING id INTO project_id;
    
    -- Migrate existing fragments to default project
    UPDATE fragments 
    SET project_id = project_id 
    WHERE team_id = team_record.id AND project_id IS NULL;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===========================================
-- INDEXES AND OPTIMIZATIONS
-- ===========================================

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_projects_team ON projects(team_id);
CREATE INDEX IF NOT EXISTS idx_projects_visibility ON projects(visibility);
CREATE INDEX IF NOT EXISTS idx_project_members_project ON project_members(project_id);
CREATE INDEX IF NOT EXISTS idx_project_members_user ON project_members(user_id);
CREATE INDEX IF NOT EXISTS idx_project_members_role ON project_members(role);
CREATE INDEX IF NOT EXISTS idx_fragments_project_team ON fragments(project_id, team_id);

-- ===========================================
-- FORCE RLS ON NEW TABLES
-- ===========================================

ALTER TABLE projects FORCE ROW LEVEL SECURITY;
ALTER TABLE project_members FORCE ROW LEVEL SECURITY;

-- ===========================================
-- TEST QUERIES
-- ===========================================

-- Test project creation
-- INSERT INTO projects (team_id, name, description, created_by) 
-- SELECT team_id, 'Test Project', 'Test project', id FROM users LIMIT 1;

-- Test project permissions
-- SELECT has_project_permission('project_uuid', 'create_fragments');

-- Test project member management
-- SELECT * FROM project_members WHERE project_id = 'project_uuid';