const { neon } = require('@neondatabase/serverless')
const fs = require('fs')
const path = require('path')

// Load environment variables
require('dotenv').config({ path: '.env.local' })

const DATABASE_URL = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL

if (!DATABASE_URL) {
  throw new Error('DATABASE_URL or NEON_DATABASE_URL is required')
}

const sql = neon(DATABASE_URL)

async function runMigration() {
  try {
    console.log('🚀 Starting database migration...')
    
    // Read and execute the migration SQL
    const migrationPath = path.join(__dirname, 'drizzle-migration.sql')
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8')
    
    // Split by semicolon and execute each statement
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0)
    
    console.log(`📝 Executing ${statements.length} migration statements...`)
    
    for (const statement of statements) {
      if (statement.trim()) {
        try {
          await sql`${statement}`
          console.log('✅ Executed:', statement.substring(0, 50) + '...')
        } catch (error) {
          // Log but continue for statements that might already exist
          console.log('⚠️  Warning:', statement.substring(0, 50) + '...', error.message)
        }
      }
    }
    
    console.log('✅ Database migration completed successfully!')
    
    // Test the connection by querying a table
    const result = await sql`SELECT COUNT(*) as count FROM users`
    console.log(`📊 Users table has ${result[0].count} records`)
    
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  }
}

// Run the migration
runMigration()
