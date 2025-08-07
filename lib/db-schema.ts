import { pgTable, uuid, varchar, text, timestamp, boolean, jsonb, integer, inet, index, uniqueIndex, pgPolicy } from 'drizzle-orm/pg-core'
import { relations, sql } from 'drizzle-orm'

// Users table with all Stack Auth fields
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  external_id: varchar('external_id', { length: 255 }).unique(), // Stack Auth user ID
  email: varchar('email', { length: 255 }).unique().notNull(),
  email_verified: boolean('email_verified').default(false),
  first_name: varchar('first_name', { length: 255 }),
  last_name: varchar('last_name', { length: 255 }),
  full_name: varchar('full_name', { length: 255 }),
  username: varchar('username', { length: 255 }).unique(),
  avatar_url: text('avatar_url'),
  has_image: boolean('has_image').default(false),
  primary_email_address: varchar('primary_email_address', { length: 255 }),
  primary_phone_number: varchar('primary_phone_number', { length: 50 }),
  primary_web3_wallet: varchar('primary_web3_wallet', { length: 255 }),
  phone_number_verified: boolean('phone_number_verified').default(false),
  two_factor_enabled: boolean('two_factor_enabled').default(false),
  public_metadata: jsonb('public_metadata').default({}),
  unsafe_metadata: jsonb('unsafe_metadata').default({}),
  provider: varchar('provider', { length: 50 }).default('stack'),
  provider_id: varchar('provider_id', { length: 255 }),
  last_sign_in_at: timestamp('last_sign_in_at', { withTimezone: true }),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  externalIdIdx: uniqueIndex('idx_users_external_id').on(table.external_id),
  usernameIdx: uniqueIndex('idx_users_username').on(table.username),
  emailIdx: uniqueIndex('idx_users_email').on(table.email),
  
  // RLS Policies for users
  viewOwnProfile: pgPolicy("view own profile", {
    for: "select",
    to: "authenticated",
    using: sql`(auth.uid() = id OR auth.uid() = external_id::uuid)`,
  }),
  
  updateOwnProfile: pgPolicy("update own profile", {
    for: "update", 
    to: "authenticated",
    using: sql`(auth.uid() = id OR auth.uid() = external_id::uuid)`,
  }),
}))

// Teams table
export const teams = pgTable('teams', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).unique().notNull(),
  avatar_url: text('avatar_url'),
  billing_email: varchar('billing_email', { length: 255 }),
  stripe_customer_id: varchar('stripe_customer_id', { length: 255 }),
  stripe_subscription_id: varchar('stripe_subscription_id', { length: 255 }),
  subscription_status: varchar('subscription_status', { length: 50 }).default('inactive'),
  metadata: jsonb('metadata').default({}),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  // RLS Policies for teams
  viewTeamMembers: pgPolicy("view team members", {
    for: "select",
    to: "authenticated",
    using: sql`EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = id 
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    )`,
  }),
  
  updateTeamOwners: pgPolicy("update team owners", {
    for: "update",
    to: "authenticated", 
    using: sql`EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = id 
      AND ut.role IN ('owner', 'admin')
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    )`,
  }),
}))

// User-Team relationships
export const users_teams = pgTable('users_teams', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  team_id: uuid('team_id').references(() => teams.id, { onDelete: 'cascade' }).notNull(),
  role: varchar('role', { length: 50 }).default('member'),
  is_default: boolean('is_default').default(false),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  userTeamIdx: uniqueIndex('idx_users_teams_user_team').on(table.user_id, table.team_id),
  
  // RLS Policies for user-team relationships
  viewOwnMemberships: pgPolicy("view own memberships", {
    for: "select",
    to: "authenticated",
    using: sql`(user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = user_id 
      AND u.external_id::uuid = auth.uid()
    ))`,
  }),
  
  manageTeamMemberships: pgPolicy("manage team memberships", {
    for: "all",
    to: "authenticated",
    using: sql`EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = team_id 
      AND ut.role IN ('owner', 'admin')
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    )`,
  }),
}))

// Sessions table
export const sessions = pgTable('sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  session_token: varchar('session_token', { length: 255 }).unique().notNull(),
  expires_at: timestamp('expires_at', { withTimezone: true }).notNull(),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  sessionTokenIdx: uniqueIndex('idx_sessions_token').on(table.session_token),
  
  // RLS Policies for sessions
  viewOwnSessions: pgPolicy("view own sessions", {
    for: "select",
    to: "authenticated",
    using: sql`(user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = user_id 
      AND u.external_id::uuid = auth.uid()
    ))`,
  }),
  
  manageOwnSessions: pgPolicy("manage own sessions", {
    for: "all",
    to: "authenticated",
    using: sql`(user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = user_id 
      AND u.external_id::uuid = auth.uid()
    ))`,
  }),
}))

// Password reset tokens
export const password_reset_tokens = pgTable('password_reset_tokens', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  token_hash: varchar('token_hash', { length: 255 }).unique().notNull(),
  expires_at: timestamp('expires_at', { withTimezone: true }).notNull(),
  used: boolean('used').default(false),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

// Email verification tokens
export const email_verification_tokens = pgTable('email_verification_tokens', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  token_hash: varchar('token_hash', { length: 255 }).unique().notNull(),
  expires_at: timestamp('expires_at', { withTimezone: true }).notNull(),
  used: boolean('used').default(false),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

// Magic link tokens
export const magic_link_tokens = pgTable('magic_link_tokens', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  token_hash: varchar('token_hash', { length: 255 }).unique().notNull(),
  expires_at: timestamp('expires_at', { withTimezone: true }).notNull(),
  used: boolean('used').default(false),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

// OAuth providers
export const oauth_providers = pgTable('oauth_providers', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  provider: varchar('provider', { length: 50 }).notNull(),
  provider_user_id: varchar('provider_user_id', { length: 255 }).notNull(),
  access_token: text('access_token'),
  refresh_token: text('refresh_token'),
  expires_at: timestamp('expires_at', { withTimezone: true }),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  providerUserIdx: uniqueIndex('idx_oauth_provider_user').on(table.provider, table.provider_user_id),
}))

// Fragments table
export const fragments = pgTable('fragments', {
  id: uuid('id').primaryKey().defaultRandom(),
  team_id: uuid('team_id').references(() => teams.id, { onDelete: 'cascade' }).notNull(),
  user_id: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  code: text('code').notNull(),
  template: varchar('template', { length: 100 }),
  port: integer('port'),
  file_path: varchar('file_path', { length: 500 }),
  additional_dependencies: jsonb('additional_dependencies').default([]),
  install_command: text('install_command'),
  metadata: jsonb('metadata').default({}),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  teamIdx: index('idx_fragments_team').on(table.team_id),
  userIdx: index('idx_fragments_user').on(table.user_id),
  
  // RLS Policies for fragments
  createFragments: pgPolicy("create fragments", {
    for: "insert",
    to: "authenticated",
    withCheck: sql`(user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = user_id 
      AND u.external_id::uuid = auth.uid()
    )) AND EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = team_id 
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    )`,
  }),
  
  viewTeamFragments: pgPolicy("view team fragments", {
    for: "select",
    to: "authenticated",
    using: sql`EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = team_id 
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    )`,
  }),
  
  updateOwnFragments: pgPolicy("update own fragments", {
    for: "update",
    to: "authenticated",
    using: sql`(user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = user_id 
      AND u.external_id::uuid = auth.uid()
    )) OR EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = team_id 
      AND ut.role IN ('owner', 'admin')
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    )`,
  }),
  
  deleteOwnFragments: pgPolicy("delete own fragments", {
    for: "delete",
    to: "authenticated",
    using: sql`(user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = user_id 
      AND u.external_id::uuid = auth.uid()
    )) OR EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = team_id 
      AND ut.role IN ('owner', 'admin')
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    )`,
  }),
}))

// Fragment executions
export const fragment_executions = pgTable('fragment_executions', {
  id: uuid('id').primaryKey().defaultRandom(),
  fragment_id: uuid('fragment_id').references(() => fragments.id, { onDelete: 'cascade' }).notNull(),
  execution_id: varchar('execution_id', { length: 255 }).notNull(),
  status: varchar('status', { length: 50 }).default('pending'),
  output: text('output'),
  error: text('error'),
  duration_ms: integer('duration_ms'),
  started_at: timestamp('started_at', { withTimezone: true }),
  completed_at: timestamp('completed_at', { withTimezone: true }),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  fragmentIdx: index('idx_fragment_executions_fragment').on(table.fragment_id),
  executionIdx: index('idx_fragment_executions_execution').on(table.execution_id),
  
  // RLS Policies for fragment executions
  viewFragmentExecutions: pgPolicy("view fragment executions", {
    for: "select",
    to: "authenticated",
    using: sql`EXISTS (
      SELECT 1 FROM fragments f
      JOIN users_teams ut ON f.team_id = ut.team_id
      WHERE f.id = fragment_id 
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    )`,
  }),
  
  createFragmentExecutions: pgPolicy("create fragment executions", {
    for: "insert",
    to: "authenticated",
    withCheck: sql`EXISTS (
      SELECT 1 FROM fragments f
      JOIN users_teams ut ON f.team_id = ut.team_id
      WHERE f.id = fragment_id 
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    )`,
  }),
}))

// API keys
export const api_keys = pgTable('api_keys', {
  id: uuid('id').primaryKey().defaultRandom(),
  team_id: uuid('team_id').references(() => teams.id, { onDelete: 'cascade' }).notNull(),
  user_id: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  key_hash: varchar('key_hash', { length: 255 }).unique().notNull(),
  key_prefix: varchar('key_prefix', { length: 20 }).notNull(),
  permissions: jsonb('permissions').default([]),
  last_used_at: timestamp('last_used_at', { withTimezone: true }),
  expires_at: timestamp('expires_at', { withTimezone: true }),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  keyHashIdx: uniqueIndex('idx_api_keys_hash').on(table.key_hash),
  
  // RLS Policies for API keys
  viewTeamApiKeys: pgPolicy("view team api keys", {
    for: "select",
    to: "authenticated",
    using: sql`EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = team_id 
      AND ut.role IN ('owner', 'admin')
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    )`,
  }),
  
  manageTeamApiKeys: pgPolicy("manage team api keys", {
    for: "all",
    to: "authenticated",
    using: sql`EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = team_id 
      AND ut.role IN ('owner', 'admin')
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    )`,
  }),
}))

// Rate limits
export const rate_limits = pgTable('rate_limits', {
  id: uuid('id').primaryKey().defaultRandom(),
  identifier: varchar('identifier', { length: 255 }).notNull(),
  type: varchar('type', { length: 50 }).notNull(),
  count: integer('count').default(0),
  window_start: timestamp('window_start', { withTimezone: true }).notNull(),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  identifierTypeIdx: uniqueIndex('idx_rate_limits_identifier_type').on(table.identifier, table.type),
  
  // RLS Policies for rate limits
  viewOwnRateLimits: pgPolicy("view own rate limits", {
    for: "select",
    to: "authenticated",
    using: sql`identifier = auth.uid()::text OR identifier = (
      SELECT u.external_id::text FROM users u WHERE u.id = auth.uid()
    )`,
  }),
  
  manageOwnRateLimits: pgPolicy("manage own rate limits", {
    for: "all",
    to: "authenticated",
    using: sql`identifier = auth.uid()::text OR identifier = (
      SELECT u.external_id::text FROM users u WHERE u.id = auth.uid()
    )`,
  }),
}))

// Conversations table
export const conversations = pgTable('conversations', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  team_id: uuid('team_id').references(() => teams.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  template: varchar('template', { length: 100 }).default('nextjs-developer'),
  metadata: jsonb('metadata').default({}),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  userIdx: index('idx_conversations_user').on(table.user_id),
  teamIdx: index('idx_conversations_team').on(table.team_id),
  
  // RLS Policies for conversations
  createConversations: pgPolicy("create conversations", {
    for: "insert",
    to: "authenticated",
    withCheck: sql`(user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = user_id 
      AND u.external_id::uuid = auth.uid()
    )) AND (team_id IS NULL OR EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = team_id 
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    ))`,
  }),
  
  viewOwnConversations: pgPolicy("view own conversations", {
    for: "select",
    to: "authenticated",
    using: sql`(user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = user_id 
      AND u.external_id::uuid = auth.uid()
    )) OR (team_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = team_id 
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    ))`,
  }),
  
  updateOwnConversations: pgPolicy("update own conversations", {
    for: "update",
    to: "authenticated",
    using: sql`(user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = user_id 
      AND u.external_id::uuid = auth.uid()
    )) OR (team_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = team_id 
      AND ut.role IN ('owner', 'admin')
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    ))`,
  }),
  
  deleteOwnConversations: pgPolicy("delete own conversations", {
    for: "delete",
    to: "authenticated",
    using: sql`(user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = user_id 
      AND u.external_id::uuid = auth.uid()
    )) OR (team_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = team_id 
      AND ut.role IN ('owner', 'admin')
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    ))`,
  }),
}))

// Conversation messages table
export const conversation_messages = pgTable('conversation_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  conversation_id: uuid('conversation_id').references(() => conversations.id, { onDelete: 'cascade' }).notNull(),
  role: varchar('role', { length: 20 }).notNull(), // 'user' or 'assistant'
  content: jsonb('content').notNull(), // Array of message content
  metadata: jsonb('metadata').default({}),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  conversationIdx: index('idx_conversation_messages_conversation').on(table.conversation_id),
  createdAtIdx: index('idx_conversation_messages_created_at').on(table.created_at),
  
  // RLS Policies for conversation messages
  viewConversationMessages: pgPolicy("view conversation messages", {
    for: "select",
    to: "authenticated",
    using: sql`EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = conversation_id 
      AND ((c.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = c.user_id 
        AND u.external_id::uuid = auth.uid()
      )) OR (c.team_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM users_teams ut 
        WHERE ut.team_id = c.team_id 
        AND (ut.user_id = auth.uid() OR EXISTS (
          SELECT 1 FROM users u 
          WHERE u.id = ut.user_id 
          AND u.external_id::uuid = auth.uid()
        ))
      )))
    )`,
  }),
  
  createConversationMessages: pgPolicy("create conversation messages", {
    for: "insert",
    to: "authenticated",
    withCheck: sql`EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = conversation_id 
      AND ((c.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = c.user_id 
        AND u.external_id::uuid = auth.uid()
      )) OR (c.team_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM users_teams ut 
        WHERE ut.team_id = c.team_id 
        AND (ut.user_id = auth.uid() OR EXISTS (
          SELECT 1 FROM users u 
          WHERE u.id = ut.user_id 
          AND u.external_id::uuid = auth.uid()
        ))
      )))
    )`,
  }),
}))

// Audit logs
export const audit_logs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  team_id: uuid('team_id').references(() => teams.id, { onDelete: 'set null' }),
  action: varchar('action', { length: 100 }).notNull(),
  resource_type: varchar('resource_type', { length: 50 }),
  resource_id: uuid('resource_id'),
  metadata: jsonb('metadata').default({}),
  ip_address: inet('ip_address'),
  user_agent: text('user_agent'),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  userIdx: index('idx_audit_logs_user_id').on(table.user_id),
  teamIdx: index('idx_audit_logs_team_id').on(table.team_id),
  createdAtIdx: index('idx_audit_logs_created_at').on(table.created_at),
  
  // RLS Policies for audit logs
  viewTeamAuditLogs: pgPolicy("view team audit logs", {
    for: "select",
    to: "authenticated",
    using: sql`EXISTS (
      SELECT 1 FROM users_teams ut 
      WHERE ut.team_id = team_id 
      AND ut.role IN ('owner', 'admin')
      AND (ut.user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users u 
        WHERE u.id = ut.user_id 
        AND u.external_id::uuid = auth.uid()
      ))
    )`,
  }),
  
  createAuditLogs: pgPolicy("create audit logs", {
    for: "insert",
    to: "authenticated",
    withCheck: sql`user_id = auth.uid() OR user_id = (
      SELECT u.id FROM users u WHERE u.external_id::uuid = auth.uid()
    )`,
  }),
}))

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  teams: many(users_teams),
  sessions: many(sessions),
  fragments: many(fragments),
  oauthProviders: many(oauth_providers),
  apiKeys: many(api_keys),
  auditLogs: many(audit_logs),
}))

export const teamsRelations = relations(teams, ({ many }) => ({
  users: many(users_teams),
  fragments: many(fragments),
  apiKeys: many(api_keys),
  auditLogs: many(audit_logs),
}))

export const usersTeamsRelations = relations(users_teams, ({ one }) => ({
  user: one(users, {
    fields: [users_teams.user_id],
    references: [users.id],
  }),
  team: one(teams, {
    fields: [users_teams.team_id],
    references: [teams.id],
  }),
}))

export const fragmentsRelations = relations(fragments, ({ one, many }) => ({
  user: one(users, {
    fields: [fragments.user_id],
    references: [users.id],
  }),
  team: one(teams, {
    fields: [fragments.team_id],
    references: [teams.id],
  }),
  executions: many(fragment_executions),
}))

export const fragmentExecutionsRelations = relations(fragment_executions, ({ one }) => ({
  fragment: one(fragments, {
    fields: [fragment_executions.fragment_id],
    references: [fragments.id],
  }),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.user_id],
    references: [users.id],
  }),
}))

export const oauthProvidersRelations = relations(oauth_providers, ({ one }) => ({
  user: one(users, {
    fields: [oauth_providers.user_id],
    references: [users.id],
  }),
}))

export const apiKeysRelations = relations(api_keys, ({ one }) => ({
  user: one(users, {
    fields: [api_keys.user_id],
    references: [users.id],
  }),
  team: one(teams, {
    fields: [api_keys.team_id],
    references: [teams.id],
  }),
}))

export const auditLogsRelations = relations(audit_logs, ({ one }) => ({
  user: one(users, {
    fields: [audit_logs.user_id],
    references: [users.id],
  }),
  team: one(teams, {
    fields: [audit_logs.team_id],
    references: [teams.id],
  }),
}))

// Export all tables for easy access
export const schema = {
  users,
  teams,
  users_teams,
  sessions,
  password_reset_tokens,
  email_verification_tokens,
  magic_link_tokens,
  oauth_providers,
  fragments,
  fragment_executions,
  api_keys,
  rate_limits,
  conversations,
  conversation_messages,
  audit_logs,
}
