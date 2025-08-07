import { drizzle } from 'drizzle-orm/neon-http'
import { neon } from '@neondatabase/serverless'
import { migrate } from 'drizzle-orm/neon-http/migrator'
import * as schema from '../lib/db-schema'
import fs from 'fs'
import path from 'path'

// Load environment variables
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })

const DATABASE_URL = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL

if (!DATABASE_URL) {
  throw new Error('DATABASE_URL or NEON_DATABASE_URL is required')
}

const sql = neon(DATABASE_URL)
const db = drizzle(sql, { schema })

async function runMigration() {
  try {
    if (process.env.NODE_ENV === 'development') {
  console.log('🚀 Starting database migration...')
}
    
    // Read and execute the migration SQL
    const migrationPath = path.join(__dirname, 'drizzle-migration.sql')
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8')
    
    // Split by semicolon and execute each statement
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0)
    
    if (process.env.NODE_ENV === 'development') {
    console.log(`📝 Executing ${statements.length} migration statements...`)
  }
    
    for (const statement of statements) {
      if (statement.trim()) {
        try {
          await sql`${statement}`
          if (process.env.NODE_ENV === 'development') {
        console.log('✅ Executed:', statement.substring(0, 50) + '...')
      }
        } catch (error: any) {
          // Log but continue for statements that might already exist
          if (process.env.NODE_ENV === 'development') {
        console.log('⚠️  Warning:', statement.substring(0, 50) + '...', error.message)
      }
        }
      }
    }
    
    if (process.env.NODE_ENV === 'development') {
    console.log('✅ Database migration completed successfully!')
  }
    
    // Test the connection by querying a table
    const result = await sql`SELECT COUNT(*) as count FROM users`
    if (process.env.NODE_ENV === 'development') {
    console.log(`📊 Users table has ${result[0].count} records`)
  }
    
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  }
}

// Run the migration
runMigration()