import { db, schema } from './database'
import { eq, and, desc, asc, count, sql } from 'drizzle-orm'
import type { User } from '@stackframe/stack'

// User queries
export const userQueries = {
  // Get user by external ID (Stack Auth ID)
  async getByExternalId(externalId: string) {
    if (!db) throw new Error('Database connection not available')
    
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.external_id, externalId))
      .limit(1)
    
    return user || null
  },

  // Get user by email
  async getByEmail(email: string) {
    if (!db) throw new Error('Database connection not available')
    
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1)
    
    return user || null
  },

  // Get user by username
  async getByUsername(username: string) {
    if (!db) throw new Error('Database connection not available')
    
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.username, username))
      .limit(1)
    
    return user || null
  },

  // Create new user
  async create(userData: {
    external_id: string
    email: string
    email_verified?: boolean
    first_name?: string
    last_name?: string
    full_name?: string
    username?: string
    avatar_url?: string
    has_image?: boolean
    primary_email_address?: string
    primary_phone_number?: string
    primary_web3_wallet?: string
    phone_number_verified?: boolean
    two_factor_enabled?: boolean
    public_metadata?: Record<string, any>
    unsafe_metadata?: Record<string, any>
    provider?: string
    provider_id?: string
    last_sign_in_at?: Date
  }) {
    if (!db) throw new Error('Database connection not available')
    
    const [user] = await db
      .insert(schema.users)
      .values({
        ...userData,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning()
    
    return user
  },

  // Update user
  async update(externalId: string, updates: Partial<typeof schema.users.$inferInsert>) {
    if (!db) throw new Error('Database connection not available')
    
    const [user] = await db
      .update(schema.users)
      .set({
        ...updates,
        updated_at: new Date(),
      })
      .where(eq(schema.users.external_id, externalId))
      .returning()
    
    return user
  },

  // Delete user
  async delete(externalId: string) {
    if (!db) throw new Error('Database connection not available')
    
    await db
      .delete(schema.users)
      .where(eq(schema.users.external_id, externalId))
  },

  // Get user with teams
  async getWithTeams(externalId: string) {
    if (!db) throw new Error('Database connection not available')
    
    const result = await db
      .select({
        user: schema.users,
        team: schema.teams,
        userTeam: schema.users_teams,
      })
      .from(schema.users)
      .leftJoin(schema.users_teams, eq(schema.users.id, schema.users_teams.user_id))
      .leftJoin(schema.teams, eq(schema.users_teams.team_id, schema.teams.id))
      .where(eq(schema.users.external_id, externalId))

    if (result.length === 0) return null

    const user = result[0].user
    const teams = result
      .filter(r => r.team)
      .map(r => ({
        ...r.team!,
        role: r.userTeam!.role,
        is_default: r.userTeam!.is_default,
      }))

    return { ...user, teams }
  },
}

// Team queries
export const teamQueries = {
  // Get team by ID
  async getById(teamId: string) {
    if (!db) throw new Error('Database connection not available')
    
    const [team] = await db
      .select()
      .from(schema.teams)
      .where(eq(schema.teams.id, teamId))
      .limit(1)
    
    return team || null
  },

  // Get team by email
  async getByEmail(email: string) {
    if (!db) throw new Error('Database connection not available')
    
    const [team] = await db
      .select()
      .from(schema.teams)
      .where(eq(schema.teams.email, email))
      .limit(1)
    
    return team || null
  },

  // Create new team
  async create(teamData: {
    name: string
    email: string
    avatar_url?: string
    billing_email?: string
    metadata?: Record<string, any>
  }) {
    if (!db) throw new Error('Database connection not available')
    
    const [team] = await db
      .insert(schema.teams)
      .values({
        ...teamData,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning()
    
    return team
  },

  // Update team
  async update(teamId: string, updates: Partial<typeof schema.teams.$inferInsert>) {
    if (!db) throw new Error('Database connection not available')
    
    const [team] = await db
      .update(schema.teams)
      .set({
        ...updates,
        updated_at: new Date(),
      })
      .where(eq(schema.teams.id, teamId))
      .returning()
    
    return team
  },

  // Get team members
  async getMembers(teamId: string) {
    if (!db) throw new Error('Database connection not available')
    
    const result = await db
      .select({
        user: schema.users,
        userTeam: schema.users_teams,
      })
      .from(schema.users_teams)
      .innerJoin(schema.users, eq(schema.users_teams.user_id, schema.users.id))
      .where(eq(schema.users_teams.team_id, teamId))
      .orderBy(asc(schema.users_teams.created_at))

    return result.map(r => ({
      ...r.user,
      role: r.userTeam.role,
      is_default: r.userTeam.is_default,
      joined_at: r.userTeam.created_at,
    }))
  },

  // Add user to team
  async addMember(teamId: string, userId: string, role: string = 'member', isDefault: boolean = false) {
    if (!db) throw new Error('Database connection not available')
    
    const [userTeam] = await db
      .insert(schema.users_teams)
      .values({
        team_id: teamId,
        user_id: userId,
        role,
        is_default: isDefault,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning()
    
    return userTeam
  },

  // Remove user from team
  async removeMember(teamId: string, userId: string) {
    if (!db) throw new Error('Database connection not available')
    
    await db
      .delete(schema.users_teams)
      .where(
        and(
          eq(schema.users_teams.team_id, teamId),
          eq(schema.users_teams.user_id, userId)
        )
      )
  },

  // Update member role
  async updateMemberRole(teamId: string, userId: string, role: string) {
    if (!db) throw new Error('Database connection not available')
    
    const [userTeam] = await db
      .update(schema.users_teams)
      .set({
        role,
        updated_at: new Date(),
      })
      .where(
        and(
          eq(schema.users_teams.team_id, teamId),
          eq(schema.users_teams.user_id, userId)
        )
      )
      .returning()
    
    return userTeam
  },
}

// Fragment queries
export const fragmentQueries = {
  // Get fragment by ID
  async getById(fragmentId: string) {
    if (!db) throw new Error('Database connection not available')
    
    const [fragment] = await db
      .select()
      .from(schema.fragments)
      .where(eq(schema.fragments.id, fragmentId))
      .limit(1)
    
    return fragment || null
  },

  // Get fragments by team
  async getByTeam(teamId: string, limit: number = 50, offset: number = 0) {
    if (!db) throw new Error('Database connection not available')
    
    const fragments = await db
      .select({
        fragment: schema.fragments,
        user: {
          id: schema.users.id,
          first_name: schema.users.first_name,
          last_name: schema.users.last_name,
          full_name: schema.users.full_name,
          avatar_url: schema.users.avatar_url,
        },
      })
      .from(schema.fragments)
      .innerJoin(schema.users, eq(schema.fragments.user_id, schema.users.id))
      .where(eq(schema.fragments.team_id, teamId))
      .orderBy(desc(schema.fragments.created_at))
      .limit(limit)
      .offset(offset)

    return fragments
  },

  // Get fragments by user
  async getByUser(userId: string, limit: number = 50, offset: number = 0) {
    if (!db) throw new Error('Database connection not available')
    
    const fragments = await db
      .select()
      .from(schema.fragments)
      .where(eq(schema.fragments.user_id, userId))
      .orderBy(desc(schema.fragments.created_at))
      .limit(limit)
      .offset(offset)

    return fragments
  },

  // Create new fragment
  async create(fragmentData: {
    team_id: string
    user_id: string
    title: string
    description?: string
    code: string
    template?: string
    port?: number
    file_path?: string
    additional_dependencies?: any[]
    install_command?: string
    metadata?: Record<string, any>
  }) {
    if (!db) throw new Error('Database connection not available')
    
    const [fragment] = await db
      .insert(schema.fragments)
      .values({
        ...fragmentData,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning()
    
    return fragment
  },

  // Update fragment
  async update(fragmentId: string, updates: Partial<typeof schema.fragments.$inferInsert>) {
    if (!db) throw new Error('Database connection not available')
    
    const [fragment] = await db
      .update(schema.fragments)
      .set({
        ...updates,
        updated_at: new Date(),
      })
      .where(eq(schema.fragments.id, fragmentId))
      .returning()
    
    return fragment
  },

  // Delete fragment
  async delete(fragmentId: string) {
    if (!db) throw new Error('Database connection not available')
    
    await db
      .delete(schema.fragments)
      .where(eq(schema.fragments.id, fragmentId))
  },

  // Get fragment executions
  async getExecutions(fragmentId: string, limit: number = 20) {
    if (!db) throw new Error('Database connection not available')
    
    const executions = await db
      .select()
      .from(schema.fragment_executions)
      .where(eq(schema.fragment_executions.fragment_id, fragmentId))
      .orderBy(desc(schema.fragment_executions.created_at))
      .limit(limit)

    return executions
  },
}

// Session queries
export const sessionQueries = {
  // Get session by token
  async getByToken(sessionToken: string) {
    if (!db) throw new Error('Database connection not available')
    
    const result = await db
      .select({
        session: schema.sessions,
        user: schema.users,
      })
      .from(schema.sessions)
      .innerJoin(schema.users, eq(schema.sessions.user_id, schema.users.id))
      .where(eq(schema.sessions.session_token, sessionToken))
      .limit(1)

    return result[0] || null
  },

  // Create session
  async create(sessionData: {
    user_id: string
    session_token: string
    expires_at: Date
  }) {
    if (!db) throw new Error('Database connection not available')
    
    const [session] = await db
      .insert(schema.sessions)
      .values({
        ...sessionData,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning()
    
    return session
  },

  // Update session
  async update(sessionToken: string, updates: Partial<typeof schema.sessions.$inferInsert>) {
    if (!db) throw new Error('Database connection not available')
    
    const [session] = await db
      .update(schema.sessions)
      .set({
        ...updates,
        updated_at: new Date(),
      })
      .where(eq(schema.sessions.session_token, sessionToken))
      .returning()
    
    return session
  },

  // Delete session
  async delete(sessionToken: string) {
    if (!db) throw new Error('Database connection not available')
    
    await db
      .delete(schema.sessions)
      .where(eq(schema.sessions.session_token, sessionToken))
  },

  // Delete expired sessions
  async deleteExpired() {
    if (!db) throw new Error('Database connection not available')
    
    await db
      .delete(schema.sessions)
      .where(sql`expires_at < NOW()`)
  },
}

// Audit log queries
export const auditLogQueries = {
  // Create audit log
  async create(logData: {
    user_id?: string
    team_id?: string
    action: string
    resource_type?: string
    resource_id?: string
    metadata?: Record<string, any>
    ip_address?: string
    user_agent?: string
  }) {
    if (!db) throw new Error('Database connection not available')
    
    const [auditLog] = await db
      .insert(schema.audit_logs)
      .values({
        ...logData,
        created_at: new Date(),
      })
      .returning()
    
    return auditLog
  },

  // Get audit logs by user
  async getByUser(userId: string, limit: number = 50, offset: number = 0) {
    if (!db) throw new Error('Database connection not available')
    
    const logs = await db
      .select()
      .from(schema.audit_logs)
      .where(eq(schema.audit_logs.user_id, userId))
      .orderBy(desc(schema.audit_logs.created_at))
      .limit(limit)
      .offset(offset)

    return logs
  },

  // Get audit logs by team
  async getByTeam(teamId: string, limit: number = 50, offset: number = 0) {
    if (!db) throw new Error('Database connection not available')
    
    const logs = await db
      .select()
      .from(schema.audit_logs)
      .where(eq(schema.audit_logs.team_id, teamId))
      .orderBy(desc(schema.audit_logs.created_at))
      .limit(limit)
      .offset(offset)

    return logs
  },
}

// Conversation queries
export const conversationQueries = {
  // Get conversation by ID
  async getById(conversationId: string) {
    if (!db) throw new Error('Database connection not available')
    
    const [conversation] = await db
      .select()
      .from(schema.conversations)
      .where(eq(schema.conversations.id, conversationId))
      .limit(1)
    
    return conversation || null
  },

  // Get conversations by user
  async getByUser(userId: string, teamId?: string | null, limit: number = 20, offset: number = 0) {
    if (!db) throw new Error('Database connection not available')
    
    let whereClause = eq(schema.conversations.user_id, userId)
    if (teamId) {
      whereClause = and(whereClause, eq(schema.conversations.team_id, teamId)) || whereClause
    }
    
    const conversations = await db
      .select({
        conversation: schema.conversations,
        user: {
          id: schema.users.id,
          first_name: schema.users.first_name,
          last_name: schema.users.last_name,
          full_name: schema.users.full_name,
          avatar_url: schema.users.avatar_url,
        },
      })
      .from(schema.conversations)
      .innerJoin(schema.users, eq(schema.conversations.user_id, schema.users.id))
      .where(whereClause)
      .orderBy(desc(schema.conversations.updated_at))
      .limit(limit)
      .offset(offset)

    return conversations
  },

  // Create new conversation
  async create(conversationData: {
    user_id: string
    team_id?: string | null
    title: string
    template?: string
    metadata?: Record<string, any>
  }) {
    if (!db) throw new Error('Database connection not available')
    
    const [conversation] = await db
      .insert(schema.conversations)
      .values({
        ...conversationData,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning()
    
    return conversation
  },

  // Update conversation
  async update(conversationId: string, updates: Partial<typeof schema.conversations.$inferInsert>) {
    if (!db) throw new Error('Database connection not available')
    
    const [conversation] = await db
      .update(schema.conversations)
      .set({
        ...updates,
        updated_at: new Date(),
      })
      .where(eq(schema.conversations.id, conversationId))
      .returning()
    
    return conversation
  },

  // Delete conversation
  async delete(conversationId: string) {
    if (!db) throw new Error('Database connection not available')
    
    await db
      .delete(schema.conversations)
      .where(eq(schema.conversations.id, conversationId))
  },

  // Get conversation messages
  async getMessages(conversationId: string, limit: number = 50, offset: number = 0) {
    if (!db) throw new Error('Database connection not available')
    
    const messages = await db
      .select()
      .from(schema.conversation_messages)
      .where(eq(schema.conversation_messages.conversation_id, conversationId))
      .orderBy(asc(schema.conversation_messages.created_at))
      .limit(limit)
      .offset(offset)

    return messages
  },

  // Add message to conversation
  async addMessage(messageData: {
    conversation_id: string
    role: 'user' | 'assistant'
    content: any[]
    metadata?: Record<string, any>
  }) {
    if (!db) throw new Error('Database connection not available')
    
    const [message] = await db
      .insert(schema.conversation_messages)
      .values({
        ...messageData,
        created_at: new Date(),
      })
      .returning()
    
    // Update conversation's updated_at timestamp
    await db
      .update(schema.conversations)
      .set({ updated_at: new Date() })
      .where(eq(schema.conversations.id, messageData.conversation_id))
    
    return message
  },
}

// Statistics queries
export const statsQueries = {
  // Get user stats
  async getUserStats(userId: string) {
    if (!db) throw new Error('Database connection not available')
    
    const [fragmentCount] = await db
      .select({ count: count() })
      .from(schema.fragments)
      .where(eq(schema.fragments.user_id, userId))

    const [executionCount] = await db
      .select({ count: count() })
      .from(schema.fragment_executions)
      .innerJoin(schema.fragments, eq(schema.fragment_executions.fragment_id, schema.fragments.id))
      .where(eq(schema.fragments.user_id, userId))

    return {
      fragments: fragmentCount.count,
      executions: executionCount.count,
    }
  },

  // Get team stats
  async getTeamStats(teamId: string) {
    if (!db) throw new Error('Database connection not available')
    
    const [fragmentCount] = await db
      .select({ count: count() })
      .from(schema.fragments)
      .where(eq(schema.fragments.team_id, teamId))

    const [memberCount] = await db
      .select({ count: count() })
      .from(schema.users_teams)
      .where(eq(schema.users_teams.team_id, teamId))

    return {
      fragments: fragmentCount.count,
      members: memberCount.count,
    }
  },
}
