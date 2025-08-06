import { pgTable, uuid, varchar, integer, decimal, timestamp, boolean, jsonb, index } from 'drizzle-orm/pg-core'
import { users, teams } from './db-schema'

// Subscription plans
export const subscriptionPlans = pgTable('subscription_plans', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull(),
  description: varchar('description', { length: 500 }),
  price_monthly: decimal('price_monthly', { precision: 10, scale: 2 }).notNull(),
  price_yearly: decimal('price_yearly', { precision: 10, scale: 2 }),
  features: jsonb('features').notNull(), // JSON object with plan features
  limits: jsonb('limits').notNull(), // Execution limits, storage, etc.
  is_active: boolean('is_active').default(true),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
})

// User/Team subscriptions
export const subscriptions = pgTable('subscriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: uuid('user_id').references(() => users.id),
  team_id: uuid('team_id').references(() => teams.id),
  plan_id: uuid('plan_id').references(() => subscriptionPlans.id).notNull(),
  stripe_subscription_id: varchar('stripe_subscription_id', { length: 255 }),
  status: varchar('status', { length: 50 }).notNull(), // active, canceled, past_due, etc.
  current_period_start: timestamp('current_period_start').notNull(),
  current_period_end: timestamp('current_period_end').notNull(),
  cancel_at_period_end: boolean('cancel_at_period_end').default(false),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
}, (table) => ({
  userIdx: index('subscriptions_user_idx').on(table.user_id),
  teamIdx: index('subscriptions_team_idx').on(table.team_id),
  stripeIdx: index('subscriptions_stripe_idx').on(table.stripe_subscription_id),
}))

// Usage tracking
export const usageRecords = pgTable('usage_records', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: uuid('user_id').references(() => users.id).notNull(),
  team_id: uuid('team_id').references(() => teams.id),
  subscription_id: uuid('subscription_id').references(() => subscriptions.id),
  resource_type: varchar('resource_type', { length: 50 }).notNull(), // executions, storage, ai_tokens
  quantity: integer('quantity').notNull(),
  unit_price: decimal('unit_price', { precision: 10, scale: 6 }),
  total_cost: decimal('total_cost', { precision: 10, scale: 2 }),
  metadata: jsonb('metadata'), // Additional context
  recorded_at: timestamp('recorded_at').defaultNow(),
  billing_period: varchar('billing_period', { length: 20 }).notNull(), // YYYY-MM format
}, (table) => ({
  userIdx: index('usage_records_user_idx').on(table.user_id),
  periodIdx: index('usage_records_period_idx').on(table.billing_period),
  typeIdx: index('usage_records_type_idx').on(table.resource_type),
}))

// Monthly usage summaries
export const usageSummaries = pgTable('usage_summaries', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: uuid('user_id').references(() => users.id).notNull(),
  team_id: uuid('team_id').references(() => teams.id),
  subscription_id: uuid('subscription_id').references(() => subscriptions.id),
  billing_period: varchar('billing_period', { length: 20 }).notNull(),
  executions_used: integer('executions_used').default(0),
  executions_limit: integer('executions_limit').notNull(),
  storage_used_mb: integer('storage_used_mb').default(0),
  storage_limit_mb: integer('storage_limit_mb').notNull(),
  ai_tokens_used: integer('ai_tokens_used').default(0),
  ai_tokens_limit: integer('ai_tokens_limit').notNull(),
  overage_charges: decimal('overage_charges', { precision: 10, scale: 2 }).default('0'),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
}, (table) => ({
  userPeriodIdx: index('usage_summaries_user_period_idx').on(table.user_id, table.billing_period),
}))

// Payment history
export const payments = pgTable('payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  subscription_id: uuid('subscription_id').references(() => subscriptions.id).notNull(),
  stripe_payment_intent_id: varchar('stripe_payment_intent_id', { length: 255 }),
  amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
  currency: varchar('currency', { length: 3 }).default('USD'),
  status: varchar('status', { length: 50 }).notNull(),
  description: varchar('description', { length: 500 }),
  paid_at: timestamp('paid_at'),
  created_at: timestamp('created_at').defaultNow(),
}, (table) => ({
  subscriptionIdx: index('payments_subscription_idx').on(table.subscription_id),
  stripeIdx: index('payments_stripe_idx').on(table.stripe_payment_intent_id),
}))