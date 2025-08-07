-- Simplified Project Permissions for Two-Role System
-- This matches the existing codebase with only 'owner' and 'member' roles

-- Create projects table (simplified version)
CREATE TABLE IF NOT EXISTS projects (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    visibility VARCHAR(20) DEFAULT 'private' CHECK (visibility IN ('private', 'public')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create project_members table (simplified for two roles)
CREATE TABLE IF NOT EXISTS project_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('owner', 'member')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(project_id, user_id)
);

-- Helper function to get internal user ID
CREATE OR REPLACE FUNCTION get_internal_user_id()
RETURNS UUID AS $$
BEGIN
    RETURN (SELECT id FROM users WHERE external_id::uuid = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to get project role
CREATE OR REPLACE FUNCTION get_project_role(project_uuid UUID)
RETURNS VARCHAR(20) AS $$
DECLARE
    user_role VARCHAR(20);
BEGIN
    -- First check direct project membership
    SELECT pm.role INTO user_role
    FROM project_members pm
    WHERE pm.project_id = project_uuid
    AND pm.user_id = get_internal_user_id();
    
    -- If no direct membership, check team role
    IF user_role IS NULL THEN
        SELECT ut.role INTO user_role
        FROM users_teams ut
        WHERE ut.team_id = (SELECT team_id FROM projects WHERE id = project_uuid)
        AND ut.user_id = get_internal_user_id();
    END IF;
    
    RETURN user_role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check project permission
CREATE OR REPLACE FUNCTION has_project_permission(project_uuid UUID, permission VARCHAR(50))
RETURNS BOOLEAN AS $$
DECLARE
    user_role VARCHAR(20);
BEGIN
    user_role := get_project_role(project_uuid);
    
    IF user_role IS NULL THEN
        RETURN false;
    END IF;
    
    -- Owner has all permissions
    IF user_role = 'owner' THEN
        RETURN true;
    END IF;
    
    -- Member permissions (simplified)
    IF user_role = 'member' THEN
        CASE permission
            WHEN 'view_project' THEN RETURN true;
            WHEN 'create_fragments' THEN RETURN true;
            WHEN 'view_fragments' THEN RETURN true;
            WHEN 'update_own_fragments' THEN RETURN true;
            WHEN 'delete_own_fragments' THEN RETURN true;
            WHEN 'use_api_keys' THEN RETURN true;
            ELSE RETURN false;
        END CASE;
    END IF;
    
    RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enable RLS on tables
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;

-- RLS Policies for projects
CREATE POLICY "view own projects" ON projects
    FOR SELECT TO authenticated
    USING (has_project_permission(id, 'view_project'));

CREATE POLICY "create projects" ON projects
    FOR INSERT TO authenticated
    WITH CHECK (EXISTS (
        SELECT 1 FROM users_teams ut
        WHERE ut.team_id = team_id
        AND ut.role = 'owner'
        AND ut.user_id = get_internal_user_id()
    ));

CREATE POLICY "update own projects" ON projects
    FOR UPDATE TO authenticated
    USING (has_project_permission(id, 'manage_project'));

CREATE POLICY "delete own projects" ON projects
    FOR DELETE TO authenticated
    USING (has_project_permission(id, 'delete_project'));

-- RLS Policies for project_members
CREATE POLICY "view project members" ON project_members
    FOR SELECT TO authenticated
    USING (has_project_permission(project_id, 'view_project'));

CREATE POLICY "manage project members" ON project_members
    FOR ALL TO authenticated
    USING (has_project_permission(project_id, 'manage_members'));

-- Enhanced fragments RLS policies with project permissions
CREATE POLICY "create fragments with project" ON fragments
    FOR INSERT TO authenticated
    WITH CHECK (
        -- Allow if user has team access
        EXISTS (
            SELECT 1 FROM users_teams ut
            WHERE ut.team_id = team_id
            AND ut.user_id = get_internal_user_id()
        )
        OR
        -- Allow if user has project access
        EXISTS (
            SELECT 1 FROM projects p
            JOIN project_members pm ON p.id = pm.project_id
            WHERE p.team_id = team_id
            AND pm.user_id = get_internal_user_id()
        )
    );

-- Create default project for each team
CREATE OR REPLACE FUNCTION create_default_project_for_team(team_uuid UUID)
RETURNS UUID AS $$
DECLARE
    project_id UUID;
    team_owner UUID;
BEGIN
    -- Create default project
    INSERT INTO projects (team_id, name, description)
    VALUES (team_uuid, 'Default Project', 'Default project for the team')
    RETURNING id INTO project_id;
    
    -- Add team owner as project owner
    SELECT user_id INTO team_owner
    FROM users_teams
    WHERE team_id = team_uuid
    AND role = 'owner'
    LIMIT 1;
    
    IF team_owner IS NOT NULL THEN
        INSERT INTO project_members (project_id, user_id, role)
        VALUES (project_id, team_owner, 'owner');
    END IF;
    
    RETURN project_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for auto-updating updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_project_members_updated_at BEFORE UPDATE ON project_members
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Migration function for existing teams
CREATE OR REPLACE FUNCTION migrate_teams_to_projects()
RETURNS VOID AS $$
DECLARE
    team_record RECORD;
BEGIN
    FOR team_record IN SELECT id FROM teams LOOP
        PERFORM create_default_project_for_team(team_record.id);
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_projects_team ON projects(team_id);
CREATE INDEX IF NOT EXISTS idx_projects_visibility ON projects(visibility);
CREATE INDEX IF NOT EXISTS idx_project_members_project ON project_members(project_id);
CREATE INDEX IF NOT EXISTS idx_project_members_user ON project_members(user_id);
CREATE INDEX IF NOT EXISTS idx_project_members_role ON project_members(role);

-- Insert sample permissions reference
INSERT INTO project_members (project_id, user_id, role)
SELECT p.id, ut.user_id, ut.role
FROM projects p
JOIN users_teams ut ON p.team_id = ut.team_id
WHERE NOT EXISTS (
    SELECT 1 FROM project_members pm 
    WHERE pm.project_id = p.id AND pm.user_id = ut.user_id
);

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON projects TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON project_members TO authenticated;
GRANT USAGE ON SEQUENCE projects_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE project_members_id_seq TO authenticated;

-- Run migration
SELECT migrate_teams_to_projects();