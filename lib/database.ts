import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from './db-schema'

const connectionString = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL

// Only initialize database connection on server side
let db: ReturnType<typeof drizzle> | null = null

if (typeof window === 'undefined' && connectionString) {
  const sql = neon(connectionString)
  db = drizzle(sql, { schema })
} else if (typeof window === 'undefined' && !connectionString) {
  console.warn('Database connection string is not configured')
}

export { db, schema }