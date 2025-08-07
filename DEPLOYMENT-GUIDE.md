# LEGENDARY PROJECT PERMISSIONS DEPLOYMENT GUIDE

## 🚀 Quick Deployment to NEON Database

### Method 1: Using Neon Console (Recommended)

1. **Navigate to your Neon Console**
   - Go to https://console.neon.tech
   - Select your project
   - Go to SQL Editor

2. **Copy and paste the SQL**
   - Open `LEGENDARY-PROJECT-PERMISSIONS.sql`
   - Copy the entire content
   - Paste into Neon SQL Editor
   - Click "Run"

3. **Execute the migration**
   ```sql
   SELECT create_default_projects_for_teams();
   ```

### Method 2: Using Database Connection String

1. **Get your connection string**
   - From Neon Console → Project → Connect → Connection string
   - Format: `postgresql://username:password@host:port/database`

2. **Using a SQL client**
   - Use DBeaver, pgAdmin, or any PostgreSQL client
   - Connect using your connection string
   - Run the SQL file

### Method 3: Using Node.js (Programmatic)

Create a `deploy-permissions.js` file:

```javascript
import { readFileSync } from 'fs';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'your-neon-connection-string'
});

async function deployPermissions() {
  try {
    const sql = readFileSync('./LEGENDARY-PROJECT-PERMISSIONS.sql', 'utf8');
    
    console.log('🚀 Deploying project permissions...');
    await pool.query(sql);
    
    console.log('🔧 Running migration...');
    await pool.query('SELECT create_default_projects_for_teams();');
    
    console.log('✅ Deployment complete!');
    
    // Verify
    const result = await pool.query('SELECT COUNT(*) FROM projects');
    console.log(`📊 Created ${result.rows[0].count} projects`);
    
  } catch (error) {
    console.error('❌ Deployment failed:', error);
  } finally {
    await pool.end();
  }
}

deployPermissions();
```

## 🔍 Verification Steps

After deployment, run these queries to verify:

```sql
-- Check if tables were created
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('projects', 'project_members');

-- Check if functions exist
SELECT proname FROM pg_proc 
WHERE proname IN ('has_project_permission', 'get_project_role');

-- Check if RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename IN ('projects', 'project_members');

-- Test the system
SELECT * FROM projects ORDER BY created_at DESC LIMIT 5;
SELECT * FROM project_members ORDER BY created_at DESC LIMIT 5;
```

## 🎯 Manual Permission Assignment

### Grant Specific Permissions to Users

```sql
-- Add a user as project admin
INSERT INTO project_members (project_id, user_id, role)
SELECT 'your-project-uuid', 'user-uuid', 'admin';

-- Add user with custom permissions
INSERT INTO project_members (project_id, user_id, role, permissions)
VALUES (
    'your-project-uuid', 
    'user-uuid', 
    'custom', 
    '["create_fragments", "read_fragments", "update_fragments"]'::jsonb
);

-- Update user role
UPDATE project_members 
SET role = 'editor' 
WHERE project_id = 'your-project-uuid' 
AND user_id = 'user-uuid';
```

### Create New Projects

```sql
-- Create a new project
INSERT INTO projects (team_id, name, description, created_by, visibility)
SELECT 
    teams.id, 
    'new-awesome-project', 
    'A new project for development', 
    teams.created_by, 
    'team'
FROM teams 
WHERE teams.id = 'your-team-uuid';
```

## 🚨 Troubleshooting

### Common Issues

1. **"relation does not exist"**
   - Ensure you're connected to the correct database
   - Check table names are lowercase

2. **"permission denied"**
   - Ensure your database user has CREATE, SELECT, INSERT, UPDATE, DELETE permissions

3. **RLS not working**
   - Verify RLS is enabled: `SHOW row_security;`
   - Check policies are created: `SELECT * FROM pg_policies;`

### Debug Commands

```sql
-- Check current user
SELECT current_user;

-- Check database
SELECT current_database();

-- List all policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename IN ('projects', 'project_members', 'fragments');

-- Test RLS manually
SET app.current_user_id = 'your-stack-user-id';
SELECT * FROM projects;
```

## 📋 Deployment Checklist

- [ ] Download `LEGENDARY-PROJECT-PERMISSIONS.sql`
- [ ] Connect to NEON database
- [ ] Run the SQL file
- [ ] Execute migration: `SELECT create_default_projects_for_teams();`
- [ ] Verify with test queries
- [ ] Test permission functions
- [ ] Update application code to use new permissions

## 🔄 Rollback Plan

If you need to rollback:

```sql
-- Drop tables (cascades to project_members)
DROP TABLE IF EXISTS project_members CASCADE;
DROP TABLE IF EXISTS projects CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS has_project_permission(UUID, TEXT);
DROP FUNCTION IF EXISTS get_project_role(UUID);
DROP FUNCTION IF EXISTS create_default_projects_for_teams();
DROP FUNCTION IF EXISTS validate_project_permission(TEXT);

-- Drop views
DROP VIEW IF EXISTS user_projects;
DROP VIEW IF EXISTS project_members_with_users;
```

## 📞 Support

If you encounter issues:
1. Check Neon documentation: https://neon.tech/docs
2. PostgreSQL RLS documentation: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
3. Create an issue in your repository with error details