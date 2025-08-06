# Database Setup Guide

This guide explains how to set up and manage the Neon database for the Code Homie application.

## Overview

The application uses:
- **Neon Database**: PostgreSQL-compatible serverless database
- **Drizzle ORM**: Type-safe database toolkit
- **Clerk Authentication**: User management and authentication

## Database Schema

The database includes the following tables:

### Core Tables
- `users` - User profiles with Clerk integration
- `teams` - Team/organization management
- `users_teams` - Many-to-many relationship between users and teams
- `sessions` - User session management

### Application Tables
- `fragments` - Code fragments/snippets
- `fragment_executions` - Execution history and results
- `api_keys` - API key management
- `rate_limits` - Rate limiting data
- `audit_logs` - System audit trail

### Authentication Tables
- `password_reset_tokens` - Password reset functionality
- `email_verification_tokens` - Email verification
- `magic_link_tokens` - Magic link authentication
- `oauth_providers` - OAuth provider configurations

## Setup Instructions

### 1. Environment Configuration

Ensure your `.env.local` file contains:

```env
# Neon Database
DATABASE_URL=your_neon_database_url
NEON_DATABASE_URL=your_neon_database_url

# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
NEXT_PUBLIC_CLERK_SIGN_IN_URL=https://codehomie.chat/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=https://codehomie.chat/sign-up
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Run Database Setup

```bash
# Complete database setup (recommended for first-time setup)
npm run db:setup

# Or run migration only
npm run db:migrate
```

### 4. Verify Setup

The setup script will:
- Create all database tables
- Set up indexes and constraints
- Create an admin user and team
- Verify table structure

## Database Operations

### User Synchronization

The application automatically syncs Clerk users with the local database:

```typescript
import { syncUserWithDatabase } from '@/lib/user-sync'

// Sync user data from Clerk to local database
const dbUser = await syncUserWithDatabase(clerkUser)
```

### Database Queries

Use the centralized query functions:

```typescript
import { userQueries, teamQueries, fragmentQueries } from '@/lib/db-queries'

// Get user with teams
const user = await userQueries.getWithTeams(externalId)

// Create a new fragment
const fragment = await fragmentQueries.create({
  title: 'My Fragment',
  code: 'console.log("Hello World")',
  team_id: teamId,
  created_by: userId
})
```

## Schema Updates

When updating the database schema:

1. Update `lib/db-schema.ts` with new table definitions
2. Create a new migration SQL file in `database/`
3. Update the migration runner script if needed
4. Run `npm run db:migrate`

## Troubleshooting

### Connection Issues
- Verify `DATABASE_URL` is correct
- Check Neon database is active
- Ensure IP allowlist includes your deployment environment

### Migration Errors
- Check SQL syntax in migration files
- Verify table dependencies and foreign keys
- Review Neon database logs

### Authentication Issues
- Verify Clerk configuration
- Check user sync process in `lib/user-sync.ts`
- Review session API in `app/api/auth/session/route.ts`

## File Structure

```
database/
├── drizzle-migration.sql      # Main migration SQL
├── migration-update-users.sql # User table updates
├── run-migration.ts           # Migration runner
└── schema.sql                 # Legacy schema reference

lib/
├── db-schema.ts              # Drizzle table definitions
├── db-queries.ts             # Centralized query functions
├── database.ts               # Database connection
├── user-sync.ts              # User synchronization
└── auth.ts                   # Authentication utilities

scripts/
└── setup-database.ts         # Complete database setup
```

## Best Practices

1. **Always use transactions** for multi-table operations
2. **Use type-safe queries** with Drizzle ORM
3. **Sync users automatically** on authentication
4. **Log important operations** to audit_logs table
5. **Handle errors gracefully** with proper error messages
6. **Use indexes** for frequently queried columns
7. **Keep migrations idempotent** to allow re-running

## Support

For database-related issues:
1. Check the application logs
2. Review Neon database metrics
3. Verify environment variables
4. Test database connectivity
5. Check Clerk webhook configuration