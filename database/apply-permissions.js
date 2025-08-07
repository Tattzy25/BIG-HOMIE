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
    
    // Split into individual statements (basic splitting by semicolon)
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--') && stmt !== '')
      .filter(stmt => !stmt.match(/^(SELECT|USAGE INSTRUCTIONS|PERMISSION MAPPING)/i));
    
    console.log(`📝 Executing ${statements.length} SQL statements...`);
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        try {
          console.log(`⚡ Executing statement ${i + 1}/${statements.length}...`);
          await sql.query(statement);
        } catch (error) {
          if (error.message.includes('already exists') || error.message.includes('does not exist')) {
            console.log(`⚠️  Warning: ${error.message}`);
          } else {
            console.error(`❌ Error in statement ${i + 1}:`, error.message);
            console.error('Statement:', statement.substring(0, 100) + '...');
          }
        }
      }
    }
    
    console.log('✅ Project permissions setup completed!');
    
    // Test the setup
    console.log('🧪 Testing setup...');
    const projectsCount = await sql`SELECT COUNT(*) as count FROM projects`;
    console.log(`📊 Projects table has ${projectsCount[0].count} records`);
    
    const membersCount = await sql`SELECT COUNT(*) as count FROM project_members`;
    console.log(`📊 Project members table has ${membersCount[0].count} records`);
    
  } catch (error) {
    console.error('❌ Error applying project permissions:', error);
    process.exit(1);
  }
}

// Run the migration
applyProjectPermissions();
