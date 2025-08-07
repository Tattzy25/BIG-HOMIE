-- LEGENDARY PROJECT PERMISSIONS SYSTEM
-- Complete RLS implementation for project-level permissions
-- Ready for NEON database deployment

-- =============================================================================
-- 1. CREATE PROJECTS TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    visibility VARCHAR(20) NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'team', 'public')),
    metadata JSONB DEFAULT '{}',
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(team_id, name)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_projects_team_id ON projects(team_id);
CREATE INDEX IF NOT EXISTS idx_projects_created_by ON projects(created_by);
CREATE INDEX IF NOT EXISTS idx_projects_visibility ON projects(visibility);
CREATE INDEX IF NOT EXISTS idx_projects_updated_at ON projects(updated_at DESC);

-- =============================================================================
-- 2. CREATE PROJECT MEMBERS TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS project_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL DEFAULT 'viewer' CHECK (role IN ('owner', 'admin', 'editor', 'viewer')),
    permissions JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(project_id, user_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_project_members_project_id ON project_members(project_id);
CREATE INDEX IF NOT EXISTS idx_project_members_user_id ON project_members(user_id);
CREATE INDEX IF NOT EXISTS idx_project_members_role ON project_members(role);

-- =============================================================================
-- 3. HELPER FUNCTIONS
-- =============================================================================

-- Get internal user ID from Stack Auth user ID
CREATE OR REPLACE FUNCTION get_internal_user_id()
RETURNS UUID AS $$
BEGIN
    RETURN (
        SELECT id FROM users 
        WHERE stack_user_id = current_setting('app.current_user_id', true)::text
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get user's role in a project
CREATE OR REPLACE FUNCTION get_project_role(project_uuid UUID)
RETURNS VARCHAR(20) AS $$
DECLARE
    user_role VARCHAR(20);
BEGIN
    SELECT role INTO user_role
    FROM project_members
    WHERE project_id = project_uuid 
    AND user_id = get_internal_user_id();
    
    RETURN COALESCE(user_role, 'none');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check if user has specific project permission
CREATE OR REPLACE FUNCTION has_project_permission(
    project_uuid UUID, 
    permission_name TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
    user_role VARCHAR(20);
    user_permissions JSONB;
BEGIN
    -- Get user's role and permissions
    SELECT role, permissions INTO user_role, user_permissions
    FROM project_members
    WHERE project_id = project_uuid 
    AND user_id = get_internal_user_id();
    
    IF user_role IS NULL THEN
        RETURN FALSE;
    END IF;
    
    -- Owner has all permissions
    IF user_role = 'owner' THEN
        RETURN TRUE;
    END IF;
    
    -- Check specific permissions array
    IF user_permissions IS NOT NULL AND jsonb_array_length(user_permissions) > 0 THEN
        RETURN permission_name = ANY(SELECT jsonb_array_elements_text(user_permissions));
    END IF;
    
    -- Default role-based permissions
    RETURN CASE 
        WHEN user_role = 'admin' THEN permission_name IN (
            'update_project', 'manage_project_members', 'read_project_members',
            'create_fragments', 'read_fragments', 'update_fragments', 'delete_fragments',
            'create_api_keys', 'read_api_keys', 'update_api_keys', 'use_api_keys',
            'create_sessions', 'read_sessions', 'update_sessions', 'delete_sessions',
            'create_executions', 'read_executions', 'create_audit_logs', 'read_audit_logs',
            'manage_project_settings', 'change_project_visibility', 'view_analytics',
            'export_data', 'import_data', 'manage_integrations', 'manage_webhooks',
            'read_webhooks', 'manage_templates', 'use_templates', 'manage_environments',
            'use_environments'
        )
        WHEN user_role = 'editor' THEN permission_name IN (
            'read_project_members', 'create_fragments', 'read_fragments', 'update_fragments',
            'delete_fragments', 'create_api_keys', 'read_api_keys', 'update_api_keys',
            'use_api_keys', 'create_sessions', 'read_sessions', 'update_sessions',
            'delete_sessions', 'create_executions', 'read_executions', 'create_audit_logs',
            'read_audit_logs', 'view_analytics', 'export_data', 'import_data',
            'manage_webhooks', 'read_webhooks', 'manage_templates', 'use_templates',
            'manage_environments', 'use_environments'
        )
        WHEN user_role = 'viewer' THEN permission_name IN (
            'read_project_members', 'read_fragments', 'read_api_keys', 'read_sessions',
            'read_executions', 'read_audit_logs', 'read_webhooks', 'use_templates',
            'use_environments'
        )
        ELSE FALSE
    END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- 4. ENABLE RLS ON TABLES
-- =============================================================================

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- 5. RLS POLICIES FOR PROJECTS TABLE
-- =============================================================================

-- SELECT: Users can see projects they have access to
CREATE POLICY "projects_select_policy" ON projects
    FOR SELECT
    USING (
        -- Public projects
        visibility = 'public' OR
        -- Team projects for team members
        (visibility = 'team' AND EXISTS (
            SELECT 1 FROM users_teams 
            WHERE users_teams.team_id = projects.team_id 
            AND users_teams.user_id = get_internal_user_id()
        )) OR
        -- Private projects for project members
        EXISTS (
            SELECT 1 FROM project_members
            WHERE project_members.project_id = projects.id
            AND project_members.user_id = get_internal_user_id()
        ) OR
        -- Team admins can see all team projects
        EXISTS (
            SELECT 1 FROM users_teams
            WHERE users_teams.team_id = projects.team_id
            AND users_teams.user_id = get_internal_user_id()
            AND users_teams.role IN ('admin', 'owner')
        )
    );

-- INSERT: Only team members can create projects
CREATE POLICY "projects_insert_policy" ON projects
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users_teams
            WHERE users_teams.team_id = projects.team_id
            AND users_teams.user_id = get_internal_user_id()
        )
    );

-- UPDATE: Project owners/admins can update projects
CREATE POLICY "projects_update_policy" ON projects
    FOR UPDATE
    USING (
        has_project_permission(id, 'update_project')
    );

-- DELETE: Only project owners can delete projects
CREATE POLICY "projects_delete_policy" ON projects
    FOR DELETE
    USING (
        has_project_permission(id, 'delete_project')
    );

-- =============================================================================
-- 6. RLS POLICIES FOR PROJECT MEMBERS TABLE
-- =============================================================================

-- SELECT: Users can see project members for projects they can access
CREATE POLICY "project_members_select_policy" ON project_members
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM projects
            WHERE projects.id = project_members.project_id
            AND (
                -- Public projects
                projects.visibility = 'public' OR
                -- Team projects for team members
                (projects.visibility = 'team' AND EXISTS (
                    SELECT 1 FROM users_teams 
                    WHERE users_teams.team_id = projects.team_id 
                    AND users_teams.user_id = get_internal_user_id()
                )) OR
                -- Private projects for project members
                EXISTS (
                    SELECT 1 FROM project_members pm2
                    WHERE pm2.project_id = project_members.project_id
                    AND pm2.user_id = get_internal_user_id()
                )
            )
        )
    );

-- INSERT: Project owners/admins can add members
CREATE POLICY "project_members_insert_policy" ON project_members
    FOR INSERT
    WITH CHECK (
        has_project_permission(project_id, 'manage_project_members')
    );

-- UPDATE: Project owners/admins can update member roles/permissions
CREATE POLICY "project_members_update_policy" ON project_members
    FOR UPDATE
    USING (
        has_project_permission(project_id, 'manage_project_members')
    );

-- DELETE: Project owners/admins can remove members
CREATE POLICY "project_members_delete_policy" ON project_members
    FOR DELETE
    USING (
        has_project_permission(project_id, 'manage_project_members')
    );

-- =============================================================================
-- 7. ENHANCED RLS POLICIES FOR EXISTING TABLES
-- =============================================================================

-- FRAGMENTS: Add project-level permissions
-- First, add project_id column to fragments
ALTER TABLE fragments 
ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES projects(id) ON DELETE CASCADE;

-- Create index for project_id
CREATE INDEX IF NOT EXISTS idx_fragments_project_id ON fragments(project_id);

-- Enhanced fragments RLS policies
CREATE OR REPLACE POLICY "fragments_select_policy" ON fragments
    FOR SELECT
    USING (
        -- Original team-based permissions
        (
            visibility = 'public' OR
            (visibility = 'team' AND EXISTS (
                SELECT 1 FROM users_teams 
                WHERE users_teams.team_id = fragments.team_id 
                AND users_teams.user_id = get_internal_user_id()
            )) OR
            created_by = get_internal_user_id() OR
            EXISTS (
                SELECT 1 FROM users_teams 
                WHERE users_teams.team_id = fragments.team_id 
                AND users_teams.user_id = get_internal_user_id()
                AND users_teams.role IN ('admin', 'owner')
            )
        )
        OR
        -- Project-based permissions
        (
            project_id IS NOT NULL AND
            has_project_permission(project_id, 'read_fragments')
        )
    );

CREATE OR REPLACE POLICY "fragments_insert_policy" ON fragments
    FOR INSERT
    WITH CHECK (
        created_by = get_internal_user_id() AND
        (
            -- Original team membership check
            EXISTS (
                SELECT 1 FROM users_teams 
                WHERE users_teams.team_id = fragments.team_id 
                AND users_teams.user_id = get_internal_user_id()
            )
            OR
            -- Project-level permission check
            (
                project_id IS NOT NULL AND
                has_project_permission(project_id, 'create_fragments')
            )
        )
    );

CREATE OR REPLACE POLICY "fragments_update_policy" ON fragments
    FOR UPDATE
    USING (
        created_by = get_internal_user_id() OR
        EXISTS (
            SELECT 1 FROM users_teams 
            WHERE users_teams.team_id = fragments.team_id 
            AND users_teams.user_id = get_internal_user_id()
            AND users_teams.role IN ('admin', 'owner')
        ) OR
        (
            project_id IS NOT NULL AND
            has_project_permission(project_id, 'update_fragments')
        )
    );

CREATE OR REPLACE POLICY "fragments_delete_policy" ON fragments
    FOR DELETE
    USING (
        created_by = get_internal_user_id() OR
        EXISTS (
            SELECT 1 FROM users_teams 
            WHERE users_teams.team_id = fragments.team_id 
            AND users_teams.user_id = get_internal_user_id()
            AND users_teams.role IN ('admin', 'owner')
        ) OR
        (
            project_id IS NOT NULL AND
            has_project_permission(project_id, 'delete_fragments')
        )
    );

-- =============================================================================
-- 8. TRIGGERS FOR UPDATED_AT
-- =============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_projects_updated_at 
    BEFORE UPDATE ON projects 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_project_members_updated_at 
    BEFORE UPDATE ON project_members 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- 9. MIGRATION FUNCTION FOR EXISTING DATA
-- =============================================================================

CREATE OR REPLACE FUNCTION create_default_projects_for_teams()
RETURNS VOID AS $$
DECLARE
    team_record RECORD;
    project_uuid UUID;
    user_uuid UUID;
BEGIN
    -- Loop through all teams
    FOR team_record IN SELECT * FROM teams LOOP
        -- Create default project for each team
        INSERT INTO projects (team_id, name, description, created_by, visibility)
        VALUES (
            team_record.id,
            'default_project',
            'Default project for team ' || team_record.name,
            team_record.created_by,
            'team'
        )
        RETURNING id INTO project_uuid;
        
        -- Add all team members to the default project
        INSERT INTO project_members (project_id, user_id, role)
        SELECT project_uuid, user_id, 
               CASE 
                   WHEN role IN ('owner', 'admin') THEN 'admin'
                   ELSE 'editor'
               END
        FROM users_teams
        WHERE team_id = team_record.id;
        
        -- Migrate existing fragments to the default project
        UPDATE fragments 
        SET project_id = project_uuid
        WHERE team_id = team_record.id AND project_id IS NULL;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- 10. UTILITY VIEWS
-- =============================================================================

-- View for projects with user permissions
CREATE OR REPLACE VIEW user_projects AS
SELECT 
    p.*,
    pm.role AS user_role,
    pm.permissions AS user_permissions,
    t.name AS team_name
FROM projects p
JOIN teams t ON p.team_id = t.id
LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = get_internal_user_id()
WHERE (
    p.visibility = 'public' OR
    (p.visibility = 'team' AND EXISTS (
        SELECT 1 FROM users_teams ut 
        WHERE ut.team_id = p.team_id AND ut.user_id = get_internal_user_id()
    )) OR
    pm.user_id IS NOT NULL OR
    EXISTS (
        SELECT 1 FROM users_teams ut
        WHERE ut.team_id = p.team_id
        AND ut.user_id = get_internal_user_id()
        AND ut.role IN ('admin', 'owner')
    )
);

-- View for project members with user details
CREATE OR REPLACE VIEW project_members_with_users AS
SELECT 
    pm.*,
    u.email,
    u.name,
    u.avatar_url,
    p.name AS project_name,
    t.name AS team_name
FROM project_members pm
JOIN users u ON pm.user_id = u.id
JOIN projects p ON pm.project_id = p.id
JOIN teams t ON p.team_id = t.id;

-- =============================================================================
-- 11. PERMISSION VALIDATION FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION validate_project_permission(
    permission_name TEXT
)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN permission_name IN (
        'delete_project', 'update_project', 'manage_project_members', 'read_project_members',
        'create_fragments', 'read_fragments', 'update_fragments', 'delete_fragments',
        'create_api_keys', 'read_api_keys', 'update_api_keys', 'delete_api_keys', 'use_api_keys',
        'create_sessions', 'read_sessions', 'update_sessions', 'delete_sessions',
        'create_executions', 'read_executions', 'create_audit_logs', 'read_audit_logs',
        'manage_project_settings', 'change_project_visibility', 'manage_billing', 'view_analytics',
        'export_data', 'import_data', 'manage_integrations', 'manage_webhooks', 'read_webhooks',
        'manage_templates', 'use_templates', 'manage_environments', 'use_environments'
    );
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- =============================================================================
-- 12. DEPLOYMENT INSTRUCTIONS
-- =============================================================================

-- To deploy this to your NEON database:
-- 1. Connect to your database
-- 2. Run this entire SQL file
-- 3. Execute the migration function: SELECT create_default_projects_for_teams();
-- 4. Verify with: SELECT * FROM user_projects ORDER BY updated_at DESC;

-- =============================================================================
-- 13. TEST QUERIES
-- =============================================================================

-- Test project creation
-- INSERT INTO projects (team_id, name, description, created_by, visibility)
-- SELECT teams.id, 'test_project', 'Test project', teams.created_by, 'team'
-- FROM teams LIMIT 1;

-- Test permission checking
-- SELECT has_project_permission('project_uuid', 'create_fragments');

-- Test user projects view
-- SELECT * FROM user_projects ORDER BY updated_at DESC LIMIT 10;