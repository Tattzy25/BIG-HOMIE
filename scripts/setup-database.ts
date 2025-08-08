import { drizzle } from 'drizzle-orm/neon-http'
import { neon } from '@neondatabase/serverless'
import * as schema from '../lib/db-schema'
import { eq } from 'drizzle-orm'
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

async function setupDatabase() {
  try {
    // Database setup logging only in development
    if (process.env.NODE_ENV === 'development') {
      console.log('🚀 Starting database setup...')
      console.log('📝 Running database migration...')
    }
    const migrationPath = path.join(__dirname, '../database/drizzle-migration.sql')
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8')
    
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0)
    
    for (const statement of statements) {
      if (statement.trim()) {
        try {
          await sql`${statement}`
        } catch (error) {
          // Log but continue for statements that might already exist
          if (process.env.NODE_ENV === 'development') {
            console.log('⚠️  Warning:', error instanceof Error ? error.message : String(error))
          }
        }
      }
    }
    
    if (process.env.NODE_ENV === 'development') {
      console.log('✅ Migration completed!')
      console.log('👤 Checking for admin user...')
    }
    const existingAdmin = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, 'admin@codehomie.chat'))
      .limit(1)
    
    if (existingAdmin.length === 0) {
      if (process.env.NODE_ENV === 'development') {
        console.log('👤 Creating admin user...')
      }
      
      // Create admin user
      const [adminUser] = await db
        .insert(schema.users)
        .values({
          external_id: 'admin_user_001',
          email: 'admin@codehomie.chat',
          first_name: 'Admin',
          last_name: 'User',
          full_name: 'Admin User',
          username: 'admin',
          avatar_url: null,
          has_image: false,
          primary_email_address: 'admin@codehomie.chat',
          email_verified: true,
          provider: 'stack',
          two_factor_enabled: false,
          public_metadata: { role: 'admin' },
          unsafe_metadata: {},
        })
        .returning()
      
      // Create admin team
      const [adminTeam] = await db
        .insert(schema.teams)
        .values({
          name: 'Admin Team',
          email: 'admin@codehomie.chat',
        })
        .returning()
      
      // Add admin to team
      await db
        .insert(schema.users_teams)
        .values({
          user_id: adminUser.id,
          team_id: adminTeam.id,
          role: 'owner',
        })
      
      if (process.env.NODE_ENV === 'development') {
        console.log('✅ Admin user and team created!')
      }
    } else {
      if (process.env.NODE_ENV === 'development') {
        console.log('✅ Admin user already exists!')
      }
    }
    
    if (process.env.NODE_ENV === 'development') {
      console.log('🔍 Verifying database structure...')
    }
    
    const tableChecks = [
      { name: 'users', query: 'SELECT COUNT(*) as count FROM users' },
      { name: 'teams', query: 'SELECT COUNT(*) as count FROM teams' },
      { name: 'users_teams', query: 'SELECT COUNT(*) as count FROM users_teams' },
      { name: 'sessions', query: 'SELECT COUNT(*) as count FROM sessions' },
      { name: 'fragments', query: 'SELECT COUNT(*) as count FROM fragments' },
      { name: 'fragment_executions', query: 'SELECT COUNT(*) as count FROM fragment_executions' },
      { name: 'api_keys', query: 'SELECT COUNT(*) as count FROM api_keys' },
      { name: 'rate_limits', query: 'SELECT COUNT(*) as count FROM rate_limits' },
      { name: 'audit_logs', query: 'SELECT COUNT(*) as count FROM audit_logs' },
    ]
    
    for (const check of tableChecks) {
      try {
        const result = await sql`${check.query}`
        if (process.env.NODE_ENV === 'development') {
          console.log(`📊 ${check.name}: ${result[0].count} records`)
        }
      } catch (error) {
        console.error(`❌ Error checking ${check.name}:`, error instanceof Error ? error.message : String(error))
      }
    }
    
    if (process.env.NODE_ENV === 'development') {
      console.log('🎉 Database setup completed successfully!')
    }
    
  } catch (error) {
    console.error('❌ Database setup failed:', error)
    process.exit(1)
  }
}

// Run the setup
setupDatabase()
