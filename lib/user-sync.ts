import { db, schema } from './database'
import { eq, and } from 'drizzle-orm'
import { User } from '@stackframe/stack'

// Helper function to get database connection
function getDb() {
  if (!db) {
    throw new Error('Database connection not available')
  }
  return db
}

// Sync Stack Auth user data with local database
export async function syncUserWithDatabase(stackUser: User) {
  try {
    const userData = {
      external_id: stackUser.id,
      email: stackUser.primaryEmail || '',
      email_verified: stackUser.primaryEmailVerified || false,
      first_name: stackUser.displayName?.split(' ')[0] || '',
      last_name: stackUser.displayName?.split(' ').slice(1).join(' ') || '',
      full_name: stackUser.displayName || null,
      username: stackUser.primaryEmail?.split('@')[0] || null,
      avatar_url: stackUser.profileImageUrl || null,
      has_image: !!stackUser.profileImageUrl,
      primary_email_address: stackUser.primaryEmail || null,
      primary_phone_number: null,
      primary_web3_wallet: null,
      phone_number_verified: false,
      two_factor_enabled: false,
      public_metadata: stackUser.clientMetadata || {},
      unsafe_metadata: {},
      provider: 'stack',
      provider_id: stackUser.id,
      last_sign_in_at: null,
      updated_at: new Date(),
    }

    const database = getDb()

    // Check if user exists
    const existingUser = await database
      .select()
      .from(schema.users)
      .where(eq(schema.users.external_id, stackUser.id))
      .limit(1)

    if (existingUser.length > 0) {
      // Update existing user
      const [updatedUser] = await database
        .update(schema.users)
        .set(userData)
        .where(eq(schema.users.external_id, stackUser.id))
        .returning()

      return updatedUser
    } else {
      // Create new user
      const [newUser] = await database
        .insert(schema.users)
        .values({
          ...userData,
          created_at: new Date(),
        })
        .returning()

      // Create default team for new user
      await createDefaultTeamForUser(newUser.id, userData.email)

      return newUser
    }
  } catch (error) {
    console.error('Error syncing user with database:', error)
    throw error
  }
}

// Create a default team for a new user
export async function createDefaultTeamForUser(userId: string, email: string) {
  try {
    const database = getDb()

    // Create default team
    const [team] = await database
      .insert(schema.teams)
      .values({
        name: `${email}'s Team`,
        email: email,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning()

    // Add user to team as owner
    await database
      .insert(schema.users_teams)
      .values({
        user_id: userId,
        team_id: team.id,
        role: 'owner',
        is_default: true,
        created_at: new Date(),
        updated_at: new Date(),
      })

    return team
  } catch (error) {
    console.error('Error creating default team:', error)
    throw error
  }
}

// Get user by external ID (Stack Auth ID)
export async function getUserByExternalId(externalId: string) {
  try {
    if (!db) {
      return null
    }

    const database = getDb()
    const [user] = await database
      .select()
      .from(schema.users)
      .where(eq(schema.users.external_id, externalId))
      .limit(1)

    return user || null
  } catch (error) {
    console.error('Error getting user by external ID:', error)
    return null
  }
}

// Get user's default team
export async function getUserDefaultTeam(userId: string) {
  try {
    if (!db) {
      return null
    }

    const database = getDb()
    const result = await database
      .select({
        team: schema.teams,
        userTeam: schema.users_teams,
      })
      .from(schema.users_teams)
      .innerJoin(schema.teams, eq(schema.users_teams.team_id, schema.teams.id))
      .where(
        and(
          eq(schema.users_teams.user_id, userId),
          eq(schema.users_teams.is_default, true)
        )
      )
      .limit(1)

    return result[0]?.team || null
  } catch (error) {
    console.error('Error getting user default team:', error)
    return null
  }
}

// Update user metadata
export async function updateUserMetadata(
  externalId: string,
  publicMetadata?: Record<string, any>,
  unsafeMetadata?: Record<string, any>
) {
  try {
    const database = getDb()

    const updateData: any = {
      updated_at: new Date(),
    }

    if (publicMetadata !== undefined) {
      updateData.public_metadata = publicMetadata
    }

    if (unsafeMetadata !== undefined) {
      updateData.unsafe_metadata = unsafeMetadata
    }

    const [updatedUser] = await database
      .update(schema.users)
      .set(updateData)
      .where(eq(schema.users.external_id, externalId))
      .returning()

    return updatedUser
  } catch (error) {
    console.error('Error updating user metadata:', error)
    throw error
  }
}

// Create audit log entry
export async function createAuditLog(
  userId: string,
  teamId: string | null,
  action: string,
  resourceType?: string,
  resourceId?: string,
  metadata?: Record<string, any>,
  ipAddress?: string,
  userAgent?: string
) {
  try {
    const database = getDb()

    const [auditLog] = await database
      .insert(schema.audit_logs)
      .values({
        user_id: userId,
        team_id: teamId,
        action,
        resource_type: resourceType,
        resource_id: resourceId,
        metadata: metadata || {},
        ip_address: ipAddress,
        user_agent: userAgent,
        created_at: new Date(),
      })
      .returning()

    return auditLog
  } catch (error) {
    console.error('Error creating audit log:', error)
    throw error
  }
}
