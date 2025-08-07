# Simplified Project Permissions Deployment Guide

## Quick Start

You're absolutely right! The codebase only has **two roles** implemented: `owner` and `member`. This guide helps you deploy the simplified two-role system that matches your existing codebase.

## Files Created

1. **SIMPLIFIED-PROJECT-PERMISSIONS.sql** - Database schema with two roles
2. **types/simplified-project-permissions.ts** - TypeScript types
3. **SIMPLIFIED-PERMISSIONS-REFERENCE.md** - Documentation
4. **SIMPLIFIED-DEPLOYMENT-GUIDE.md** - This file

## Deployment Options

### Option 1: Neon Console (Recommended)

1. **Open Neon Console**
   - Go to [https://console.neon.tech](https://console.neon.tech)
   - Select your project

2. **Run SQL Script**
   - Navigate to SQL Editor
   - Copy contents of `SIMPLIFIED-PROJECT-PERMISSIONS.sql`
   - Paste and execute

### Option 2: Direct Database Connection

```bash
# Using psql (if available)
psql "postgresql://username:password@host:port/database" -f SIMPLIFIED-PROJECT-PERMISSIONS.sql

# Using connection string
psql $DATABASE_URL -f SIMPLIFIED-PROJECT-PERMISSIONS.sql
```

### Option 3: Node.js Script

Create `deploy-simplified-permissions.js`:

```javascript
const { Pool } = require('pg');
const fs = require('fs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function deployPermissions() {
  try {
    const sql = fs.readFileSync('./SIMPLIFIED-PROJECT-PERMISSIONS.sql', 'utf8');
    await pool.query(sql);
    console.log('✅ Simplified project permissions deployed successfully!');
  } catch (error) {
    console.error('❌ Deployment failed:', error);
  } finally {
    await pool.end();
  }
}

deployPermissions();
```

Run with:
```bash
node deploy-simplified-permissions.js
```

## Verification Steps

### 1. Check Tables Created
```sql
-- Verify tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_name IN ('projects', 'project_members');

-- Verify functions exist
SELECT routine_name FROM information_schema.routines 
WHERE routine_name IN ('get_project_role', 'has_project_permission');
```

### 2. Test Basic Functionality
```sql
-- Create test project (as team owner)
INSERT INTO projects (team_id, name, description)
SELECT id, 'Test Project', 'Testing permissions'
FROM teams LIMIT 1;

-- Add yourself as project owner
INSERT INTO project_members (project_id, user_id, role)
SELECT p.id, u.id, 'owner'
FROM projects p, users u
WHERE p.name = 'Test Project'
LIMIT 1;

-- Test permission check
SELECT has_project_permission(
    (SELECT id FROM projects WHERE name = 'Test Project'),
    'create_fragments'
);
```

### 3. Verify Migration
```sql
-- Check default projects created
SELECT p.name, p.team_id, t.name as team_name
FROM projects p
JOIN teams t ON p.team_id = t.id;

-- Check project members
SELECT pm.role, u.email, p.name as project_name
FROM project_members pm
JOIN users u ON pm.user_id = u.id
JOIN projects p ON pm.project_id = p.id;
```

## Role Mapping

Your existing roles map directly:

| Team Role | Project Role | Permissions |
|-----------|--------------|-------------|
| `owner` | `owner` | Full project access |
| `member` | `member` | Limited project access |

## Quick Integration Examples

### Frontend Usage
```typescript
import { hasPermission, ProjectRole } from '@/types/simplified-project-permissions';

// Check if user can create fragments
const canCreate = hasPermission(userRole, 'create_fragments');

// Check if user can manage project
const canManage = hasPermission(userRole, 'manage_project');
```

### API Route Example
```typescript
// Check project permission in API
const hasAccess = await sql`
  SELECT has_project_permission(${projectId}, 'view_project')
`;
```

## Troubleshooting

### Common Issues

1. **"Function does not exist"**
   - Ensure you ran the full SQL script
   - Check function names are lowercase

2. **"Permission denied"**
   - Verify RLS policies are enabled
   - Check user is authenticated with Stack Auth

3. **"Role not found"**
   - Ensure team membership exists
   - Check team_id matches between projects and users_teams

### Debug Queries
```sql
-- Check current user
SELECT * FROM auth.users LIMIT 1;

-- Check team membership
SELECT * FROM users_teams 
WHERE user_id = get_internal_user_id();

-- Check project access
SELECT * FROM project_members pm
JOIN projects p ON pm.project_id = p.id
WHERE pm.user_id = get_internal_user_id();
```

## Rollback (If Needed)

```sql
-- Remove project permissions
DROP TABLE IF EXISTS project_members;
DROP TABLE IF EXISTS projects;
DROP FUNCTION IF EXISTS get_project_role(UUID);
DROP FUNCTION IF EXISTS has_project_permission(UUID, VARCHAR);
DROP FUNCTION IF EXISTS create_default_project_for_team(UUID);
DROP FUNCTION IF EXISTS migrate_teams_to_projects();
```

## Next Steps

1. **Update Frontend**: Use simplified types and roles
2. **Test Thoroughly**: Verify all permissions work correctly
3. **Update Documentation**: Replace old permission docs
4. **Monitor Usage**: Check logs for any permission issues

## Support

If you encounter issues:
1. Check the troubleshooting section above
2. Verify your Neon database connection
3. Ensure Stack Auth is properly configured
4. Test with the debug queries provided

The simplified system maintains full compatibility with your existing two-role codebase while adding project-level organization capabilities.