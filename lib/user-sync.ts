import { db, schema } from './database'
import { eq, and } from 'drizzle-orm'
import { User, UserJSON } from '@clerk/nextjs/server'

// Sync Clerk user data with local database
export async function syncUserWithDatabase(clerkUser: User | UserJSON) {
  try {
    const userData = {
      external_id: clerkUser.id,
      email: clerkUser.primaryEmailAddress?.emailAddress || clerkUser.emailAddresses[0]?.emailAddress || '',
      email_verified: clerkUser.primaryEmailAddress?.verification?.status === 'verified',
      first_name: clerkUser.firstName || '',
      last_name: clerkUser.lastName || '',
      full_name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || null,
      username: clerkUser.username || null,
      avatar_url: clerkUser.imageUrl || null,
      has_image: clerkUser.hasImage,
      primary_email_address: clerkUser.primaryEmailAddress?.emailAddress || null,
      primary_phone_number: clerkUser.primaryPhoneNumber?.phoneNumber || null,
      primary_web3_wallet: clerkUser.primaryWeb3Wallet?.web3Wallet || null,
      phone_number_verified: clerkUser.primaryPhoneNumber?.verification?.status === 'verified',
      two_factor_enabled: clerkUser.twoFactorEnabled,
      public_metadata: clerkUser.publicMetadata || {},
      unsafe_metadata: clerkUser.unsafeMetadata || {},
      provider: 'clerk',
      provider_id: clerkUser.id,
      last_sign_in_at: clerkUser.lastSignInAt ? new Date(clerkUser.lastSignInAt) : null,
      updated_at: new Date(),
    }

    // Check if user exists
    const existingUser = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.external_id, clerkUser.id))
      .limit(1)

    if (existingUser.length > 0) {
      // Update existing user
      const [updatedUser] = await db
        .update(schema.users)
        .set(userData)
        .where(eq(schema.users.external_id, clerkUser.id))
        .returning()

      return updatedUser
    } else {
      // Create new user
      const [newUser] = await db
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
    // Create default team
    const [team] = await db
      .insert(schema.teams)
      .values({
        name: `${email}'s Team`,
        email: email,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning()

    // Add user to team as owner
    await db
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

// Get user by external ID (Clerk ID)
export async function getUserByExternalId(externalId: string) {
  try {
    const [user] = await db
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
    const result = await db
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
    const updateData: any = {
      updated_at: new Date(),
    }

    if (publicMetadata !== undefined) {
      updateData.public_metadata = publicMetadata
    }

    if (unsafeMetadata !== undefined) {
      updateData.unsafe_metadata = unsafeMetadata
    }

    const [updatedUser] = await db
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
    const [auditLog] = await db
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