# LEGENDARY PROJECT PERMISSIONS SYSTEM

## Overview
This is a comprehensive project-level permissions system that integrates with your existing team-based access control. It provides granular permissions at the project level while maintaining team-level security.

## Database Schema

### New Tables

#### `projects`
- **id**: UUID primary key
- **team_id**: Foreign key to teams table
- **name**: Project name (unique per team)
- **description**: Project description
- **visibility**: 'private', 'team', or 'public'
- **metadata**: JSONB for custom properties
- **created_by**: User who created the project

#### `project_members`
- **id**: UUID primary key
- **project_id**: Foreign key to projects table
- **user_id**: Foreign key to users table
- **role**: 'owner', 'admin', 'editor', 'viewer'
- **permissions**: JSONB array of specific permissions

### Permission Types

All permissions use lowercase letters, numbers, `:` and `_` only:

#### Project Management
- `delete_project` - Delete the entire project
- `update_project` - Update project settings and metadata
- `manage_project_members` - Add/remove project members and change roles
- `read_project_members` - View project member list

#### Fragment Management
- `create_fragments` - Create new fragments within the project
- `read_fragments` - View fragments in the project
- `update_fragments` - Edit existing fragments
- `delete_fragments` - Remove fragments from the project

#### API Key Management
- `create_api_keys` - Generate new API keys for the project
- `read_api_keys` - View API keys
- `update_api_keys` - Modify API key settings
- `delete_api_keys` - Revoke API keys
- `use_api_keys` - Use API keys for project operations

#### Session Management
- `create_sessions` - Create new development sessions
- `read_sessions` - View active sessions
- `update_sessions` - Modify session settings
- `delete_sessions` - End sessions

#### Execution & Monitoring
- `create_executions` - Run fragments and create executions
- `read_executions` - View execution history and logs
- `create_audit_logs` - Log project activities
- `read_audit_logs` - View audit trails

#### Advanced Features
- `manage_project_settings` - Configure project-level settings
- `change_project_visibility` - Change project visibility (private/team/public)
- `manage_billing` - Handle project billing and subscriptions
- `view_analytics` - Access project analytics and metrics
- `export_data` - Export project data and fragments
- `import_data` - Import data and fragments into the project
- `manage_integrations` - Configure third-party integrations
- `manage_webhooks` - Set up and manage webhooks
- `read_webhooks` - View webhook configurations
- `manage_templates` - Create and manage fragment templates
- `use_templates` - Use existing templates
- `manage_environments` - Configure deployment environments
- `use_environments` - Deploy to configured environments

## Role-Based Permission Matrix

| Permission | Owner | Admin | Editor | Viewer |
|------------|--------|--------|--------|--------|
| `delete_project` | ✅ | ❌ | ❌ | ❌ |
| `update_project` | ✅ | ✅ | ❌ | ❌ |
| `manage_project_members` | ✅ | ✅ | ❌ | ❌ |
| `read_project_members` | ✅ | ✅ | ✅ | ✅ |
| `create_fragments` | ✅ | ✅ | ✅ | ❌ |
| `read_fragments` | ✅ | ✅ | ✅ | ✅ |
| `update_fragments` | ✅ | ✅ | ✅ | ❌ |
| `delete_fragments` | ✅ | ✅ | ✅ | ❌ |
| `create_api_keys` | ✅ | ✅ | ✅ | ❌ |
| `read_api_keys` | ✅ | ✅ | ✅ | ❌ |
| `update_api_keys` | ✅ | ✅ | ✅ | ❌ |
| `delete_api_keys` | ✅ | ✅ | ❌ | ❌ |
| `use_api_keys` | ✅ | ✅ | ✅ | ❌ |
| `create_sessions` | ✅ | ✅ | ✅ | ❌ |
| `read_sessions` | ✅ | ✅ | ✅ | ✅ |
| `update_sessions` | ✅ | ✅ | ✅ | ❌ |
| `delete_sessions` | ✅ | ✅ | ✅ | ❌ |
| `create_executions` | ✅ | ✅ | ✅ | ❌ |
| `read_executions` | ✅ | ✅ | ✅ | ✅ |
| `create_audit_logs` | ✅ | ✅ | ✅ | ❌ |
| `read_audit_logs` | ✅ | ✅ | ✅ | ✅ |
| `manage_project_settings` | ✅ | ✅ | ❌ | ❌ |
| `change_project_visibility` | ✅ | ✅ | ❌ | ❌ |
| `manage_billing` | ✅ | ✅ | ❌ | ❌ |
| `view_analytics` | ✅ | ✅ | ✅ | ❌ |
| `export_data` | ✅ | ✅ | ✅ | ❌ |
| `import_data` | ✅ | ✅ | ✅ | ❌ |
| `manage_integrations` | ✅ | ✅ | ✅ | ❌ |
| `manage_webhooks` | ✅ | ✅ | ✅ | ❌ |
| `read_webhooks` | ✅ | ✅ | ✅ | ✅ |
| `manage_templates` | ✅ | ✅ | ✅ | ❌ |
| `use_templates` | ✅ | ✅ | ✅ | ✅ |
| `manage_environments` | ✅ | ✅ | ✅ | ❌ |
| `use_environments` | ✅ | ✅ | ✅ | ✅ |

## Integration with Stack Auth

### Team Creator Default Permissions → Project Mapping
Your existing team creator permissions map directly to project roles:

- **Team Creator** → **Project Owner** (all permissions)
- **Team Admin** → **Project Admin** (most permissions)
- **Team Member** → **Project Editor** (limited permissions)

### SQL Functions for Permission Checking

#### `has_project_permission(project_uuid, permission_name)`
Returns boolean indicating if current user has specific permission.

```sql
SELECT has_project_permission('123e4567-e89b-12d3-a456-426614174000', 'create_fragments');
```

#### `get_project_role(project_uuid)`
Returns user's role ('owner', 'admin', 'editor', 'viewer') for a project.

```sql
SELECT get_project_role('123e4567-e89b-12d3-a456-426614174000');
```

## Usage Examples

### Creating a New Project
```sql
INSERT INTO projects (team_id, name, description, created_by)
VALUES ('team_uuid', 'my_awesome_project', 'Description here', 'user_uuid');
```

### Adding Project Members
```sql
INSERT INTO project_members (project_id, user_id, role)
VALUES ('project_uuid', 'user_uuid', 'editor');

-- With specific permissions
INSERT INTO project_members (project_id, user_id, role, permissions)
VALUES ('project_uuid', 'user_uuid', 'custom', '["create_fragments", "read_fragments"]');
```

### Checking Permissions in Application Code
```sql
-- Check before allowing fragment creation
SELECT has_project_permission('project_uuid', 'create_fragments');

-- Get user's role in project
SELECT role FROM project_members 
WHERE project_id = 'project_uuid' AND user_id = 'user_uuid';
```

### Querying User's Accessible Projects
```sql
SELECT p.*, pm.role 
FROM projects p
JOIN project_members pm ON p.id = pm.project_id
WHERE pm.user_id = 'user_uuid'
ORDER BY p.updated_at DESC;
```

## Migration Instructions

### Step 1: Apply Schema Changes
Run the `apply-project-permissions.sql` file in your NEON database.

### Step 2: Create Default Projects
Execute the migration function:
```sql
SELECT create_default_projects_for_teams();
```

### Step 3: Verify Setup
```sql
-- Check projects were created
SELECT * FROM projects ORDER BY created_at DESC;

-- Check project members
SELECT * FROM project_members ORDER BY created_at DESC;

-- Test permission functions
SELECT has_project_permission('project_uuid', 'read_fragments');
```

## Security Features

- **Row Level Security (RLS)** enforced on all tables
- **Team-based isolation** - projects belong to teams
- **Role-based access control** with granular permissions
- **Audit trail** - all permission changes logged
- **Public/Private/Team visibility** levels
- **Stack Auth integration** - seamless user identity mapping

## Production Ready Features

- ✅ Comprehensive permission system
- ✅ Scalable with team growth
- ✅ Performance optimized with proper indexes
- ✅ Migration scripts for existing data
- ✅ Stack Auth integration
- ✅ Audit logging support
- ✅ Flexible permission model
- ✅ Role-based and permission-based access
- ✅ Public/Private project visibility
- ✅ Team-level security boundaries