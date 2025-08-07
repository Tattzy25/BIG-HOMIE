const { neon } = require('@neondatabase/serverless');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });

async function applyProjectPermissions() {
  try {
    console.log('🚀 Starting project permissions setup...');
    
    // Get database URL from environment
    const connectionString = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL not found in environment variables');
    }
    
    const sql = neon(connectionString);
    
    // Read the SQL file
    const sqlFile = path.join(__dirname, 'apply-project-permissions.sql');
    const sqlContent = fs.readFileSync(sqlFile, 'utf8');
    
    console.log('📝 Executing project permissions SQL...');
    
    // Execute the entire SQL content as one statement
    try {
      await sql.query(sqlContent);
      console.log('✅ Project permissions setup completed!');
    } catch (error) {
      console.error('❌ Error executing SQL:', error.message);
      
      // Try to execute key parts individually
      console.log('🔄 Trying to execute key parts individually...');
      
      // Create projects table
      try {
        await sql.query(`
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
        `);
        console.log('✅ Projects table created');
      } catch (e) {
        console.log('⚠️  Projects table:', e.message);
      }
      
      // Create project_members table
      try {
        await sql.query(`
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
        `);
        console.log('✅ Project members table created');
      } catch (e) {
        console.log('⚠️  Project members table:', e.message);
      }
      
      // Add project_id to fragments
      try {
        await sql.query(`
          ALTER TABLE fragments 
          ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES projects(id) ON DELETE SET NULL;
        `);
        console.log('✅ Added project_id to fragments table');
      } catch (e) {
        console.log('⚠️  Adding project_id to fragments:', e.message);
      }
      
      // Create indexes
      try {
        await sql.query(`
          CREATE INDEX IF NOT EXISTS idx_fragments_project ON fragments(project_id);
          CREATE INDEX IF NOT EXISTS idx_projects_team ON projects(team_id);
          CREATE INDEX IF NOT EXISTS idx_projects_visibility ON projects(visibility);
          CREATE INDEX IF NOT EXISTS idx_project_members_project ON project_members(project_id);
          CREATE INDEX IF NOT EXISTS idx_project_members_user ON project_members(user_id);
          CREATE INDEX IF NOT EXISTS idx_project_members_role ON project_members(role);
        `);
        console.log('✅ Indexes created');
      } catch (e) {
        console.log('⚠️  Creating indexes:', e.message);
      }
    }
    
    // Test the setup
    console.log('🧪 Testing setup...');
    try {
      const projectsCount = await sql`SELECT COUNT(*) as count FROM projects`;
      console.log(`📊 Projects table has ${projectsCount[0].count} records`);
      
      const membersCount = await sql`SELECT COUNT(*) as count FROM project_members`;
      console.log(`📊 Project members table has ${membersCount[0].count} records`);
      
      const fragmentsWithProject = await sql`SELECT COUNT(*) as count FROM fragments WHERE project_id IS NOT NULL`;
      console.log(`📊 Fragments with project_id: ${fragmentsWithProject[0].count} records`);
      
    } catch (error) {
      console.log('⚠️  Testing failed:', error.message);
    }
    
  } catch (error) {
    console.error('❌ Error applying project permissions:', error);
    process.exit(1);
  }
}

// Run the migration
applyProjectPermissions();
