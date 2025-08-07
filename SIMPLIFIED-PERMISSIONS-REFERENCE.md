# Simplified Project Permissions Reference

## Overview
This document describes the simplified project-level permissions system that matches the existing codebase structure with only **two roles**: `owner` and `member`.

## Database Schema

### Projects Table
```sql
CREATE TABLE projects (
    id UUID PRIMARY KEY,
    team_id UUID REFERENCES teams(id),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    visibility VARCHAR(20) DEFAULT 'private',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Project Members Table
```sql
CREATE TABLE project_members (
    id UUID PRIMARY KEY,
    project_id UUID REFERENCES projects(id),
    user_id UUID REFERENCES users(id),
    role VARCHAR(20) CHECK (role IN ('owner', 'member')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

## Role-Based Permissions

### Owner Role
Owners have **full access** to all project resources:
- ✅ View project details
- ✅ Create fragments
- ✅ View all fragments
- ✅ Update any fragment
- ✅ Delete any fragment
- ✅ Manage project settings
- ✅ Delete project
- ✅ Manage project members
- ✅ Manage API keys
- ✅ View audit logs

### Member Role
Members have **limited access** to project resources:
- ✅ View project details
- ✅ Create fragments
- ✅ View fragments
- ✅ Update their own fragments
- ✅ Delete their own fragments
- ✅ Use API keys
- ❌ Cannot update/delete others' fragments
- ❌ Cannot manage project settings
- ❌ Cannot manage members
- ❌ Cannot manage API keys

## Permission Matrix

| Permission | Owner | Member |
|------------|--------|---------|
| view_project | ✅ | ✅ |
| create_fragments | ✅ | ✅ |
| view_fragments | ✅ | ✅ |
| update_own_fragments | ✅ | ✅ |
| delete_own_fragments | ✅ | ✅ |
| update_all_fragments | ✅ | ❌ |
| delete_all_fragments | ✅ | ❌ |
| manage_project | ✅ | ❌ |
| delete_project | ✅ | ❌ |
| manage_members | ✅ | ❌ |
| manage_api_keys | ✅ | ❌ |
| view_audit_logs | ✅ | ❌ |

## Integration with Stack Auth

The system integrates with Stack Auth through:
1. **Team-based access**: Users must be members of the team that owns the project
2. **Role inheritance**: Team roles automatically map to project roles
3. **RLS policies**: PostgreSQL Row Level Security enforces permissions at the database level

## SQL Functions

### Check Project Role
```sql
SELECT get_project_role('project-uuid-here');
```

### Check Specific Permission
```sql
SELECT has_project_permission('project-uuid-here', 'create_fragments');
```

## Usage Examples

### Creating a New Project
```sql
-- Create project (must be team owner)
INSERT INTO projects (team_id, name, description)
VALUES ('team-uuid', 'My New Project', 'Project description');

-- Add owner as project member
INSERT INTO project_members (project_id, user_id, role)
VALUES ('new-project-id', 'user-id', 'owner');
```

### Adding a Team Member to Project
```sql
-- Add existing team member as project member
INSERT INTO project_members (project_id, user_id, role)
VALUES ('project-uuid', 'user-id', 'member');
```

### Querying User's Projects
```sql
-- Get all projects for current user
SELECT p.*, pm.role
FROM projects p
JOIN project_members pm ON p.id = pm.project_id
WHERE pm.user_id = get_internal_user_id();
```

## Migration from Team-Only System

The migration will:
1. Create a default project for each existing team
2. Map existing team members to project members
3. Preserve existing team roles (owner → owner, member → member)
4. Maintain backward compatibility

## Deployment Steps

1. **Apply Schema**: Run `SIMPLIFIED-PROJECT-PERMISSIONS.sql`
2. **Migrate Data**: Execute migration function
3. **Update Frontend**: Use simplified role system
4. **Test Permissions**: Verify all RLS policies work correctly

## Security Features

- **Row Level Security**: All queries filtered by user permissions
- **Role-based Access**: No direct user ID checks in application code
- **Team Isolation**: Projects isolated by team membership
- **Audit Trail**: All changes tracked in audit logs

## TypeScript Integration

Use the simplified types in `types/simplified-project-permissions.ts`:

```typescript
import { ProjectRole, hasPermission } from '@/types/simplified-project-permissions';

// Check if user has permission
const canCreate = hasPermission(userRole, 'create_fragments');
```

## Rollback Plan

If needed, rollback by:
1. Dropping new tables: `DROP TABLE IF EXISTS project_members, projects;`
2. Removing RLS policies: `DROP POLICY IF EXISTS ...`
3. Restoring original team-only permissions

This simplified system maintains the core functionality while matching the existing codebase's two-role structure.