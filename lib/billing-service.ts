import { db } from './database'
import { subscriptions, usageRecords, usageSummaries, subscriptionPlans } from './billing-schema'
import { BILLING_PLANS, ResourceType, calculateOverageCharges, getPlanById } from './billing-plans'
import { eq, and, gte, lte, sum, desc } from 'drizzle-orm'

export class BillingService {
  // Track usage for a user
  static async recordUsage(
    userId: string,
    teamId: string | null,
    resourceType: ResourceType,
    quantity: number,
    metadata?: any
  ) {
    const billingPeriod = new Date().toISOString().slice(0, 7) // YYYY-MM
    
    // Get user's current subscription
    const subscription = await this.getCurrentSubscription(userId, teamId)
    
    // Record the usage
    if (!db) throw new Error('Database connection not available')
    
    await db.insert(usageRecords).values({
      user_id: userId,
      team_id: teamId,
      subscription_id: subscription?.id,
      resource_type: resourceType,
      quantity,
      billing_period: billingPeriod,
      metadata,
      recorded_at: new Date()
    })
    
    // Update usage summary
    await this.updateUsageSummary(userId, teamId, subscription?.id, billingPeriod)
  }
  
  // Get current subscription for user/team
  static async getCurrentSubscription(userId: string, teamId?: string | null) {
    if (!db) throw new Error('Database connection not available')
    
    const query = teamId 
      ? eq(subscriptions.team_id, teamId)
      : eq(subscriptions.user_id, userId)
    
    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(and(
        query,
        eq(subscriptions.status, 'active')
      ))
      .orderBy(desc(subscriptions.created_at))
      .limit(1)
    
    return subscription
  }
  
  // Update usage summary for billing period
  static async updateUsageSummary(
    userId: string,
    teamId: string | null,
    subscriptionId: string | null,
    billingPeriod: string
  ) {
    if (!db) throw new Error('Database connection not available')
    
    // Get current usage for the period
    const usageQuery = await db
      .select({
        resource_type: usageRecords.resource_type,
        total_quantity: sum(usageRecords.quantity)
      })
      .from(usageRecords)
      .where(and(
        eq(usageRecords.user_id, userId),
        eq(usageRecords.billing_period, billingPeriod)
      ))
      .groupBy(usageRecords.resource_type)

    const usage = usageQuery.reduce((acc, row) => {
      acc[row.resource_type] = parseInt((row.total_quantity || 0).toString())
      return acc
    }, {} as Record<string, number>)

    // Get subscription limits
    const subscription = subscriptionId 
      ? await db.select().from(subscriptions).where(eq(subscriptions.id, subscriptionId)).limit(1)
      : null

    const plan = subscription?.[0] 
      ? await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.id, subscription[0].plan_id)).limit(1)
      : null

    const planLimits = plan?.[0]?.limits as any || BILLING_PLANS[0].limits

    // Calculate overage charges
    const overageCharges = 
      calculateOverageCharges(usage.executions || 0, planLimits.executions, 0.10) +
      calculateOverageCharges(usage.storage || 0, planLimits.storage, 0.05) +
      calculateOverageCharges(usage.ai_tokens || 0, planLimits.aiTokens, 0.002)

    // Upsert usage summary
    await db.insert(usageSummaries).values({
      user_id: userId,
      team_id: teamId,
      subscription_id: subscriptionId,
      billing_period: billingPeriod,
      executions_used: usage.executions || 0,
      executions_limit: planLimits.executions,
      storage_used_mb: usage.storage || 0,
      storage_limit_mb: planLimits.storage,
      ai_tokens_used: usage.ai_tokens || 0,
      ai_tokens_limit: planLimits.aiTokens,
      overage_charges: overageCharges.toString(),
      updated_at: new Date()
    }).onConflictDoUpdate({
      target: [usageSummaries.user_id, usageSummaries.billing_period],
      set: {
        executions_used: usage.executions || 0,
        storage_used_mb: usage.storage || 0,
        ai_tokens_used: usage.ai_tokens || 0,
        overage_charges: overageCharges.toString(),
        updated_at: new Date()
      }
    })
  }
  
  // Check if user can perform action (has quota)
  static async canPerformAction(
    userId: string,
    teamId: string | null,
    resourceType: ResourceType,
    quantity: number = 1
  ): Promise<{ allowed: boolean; reason?: string }> {
    if (!db) throw new Error('Database connection not available')
    
    const billingPeriod = new Date().toISOString().slice(0, 7)
    
    // Get current usage summary
    const [summary] = await db
      .select()
      .from(usageSummaries)
      .where(and(
        eq(usageSummaries.user_id, userId),
        eq(usageSummaries.billing_period, billingPeriod)
      ))
      .limit(1)
    
    if (!summary) {
      // No usage yet, allow action
      return { allowed: true }
    }
    
    // Check limits based on resource type
    let currentUsage: number
    let limit: number
    
    switch (resourceType) {
      case 'executions':
        currentUsage = summary.executions_used || 0
        limit = summary.executions_limit || 0
        break
      case 'storage':
        currentUsage = summary.storage_used_mb || 0
        limit = summary.storage_limit_mb || 0
        break
      case 'ai_tokens':
        currentUsage = summary.ai_tokens_used || 0
        limit = summary.ai_tokens_limit || 0
        break
      default:
        return { allowed: true }
    }
    
    // Unlimited plan
    if (limit === -1) {
      return { allowed: true }
    }
    
    // Check if adding quantity would exceed limit
    if (currentUsage + quantity > limit) {
      return {
        allowed: false,
        reason: `${resourceType} limit exceeded. Current: ${currentUsage}/${limit}`
      }
    }
    
    return { allowed: true }
  }
  
  // Get usage statistics for user
  static async getUserUsage(userId: string, teamId?: string | null) {
    if (!db) throw new Error('Database connection not available')
    
    const billingPeriod = new Date().toISOString().slice(0, 7)
    
    const [summary] = await db
      .select()
      .from(usageSummaries)
      .where(and(
        eq(usageSummaries.user_id, userId),
        eq(usageSummaries.billing_period, billingPeriod)
      ))
      .limit(1)
    
    if (!summary) {
      // Return default usage for free plan
      const freePlan = BILLING_PLANS[0]
      return {
        executions: { used: 0, limit: freePlan.limits.executions },
        storage: { used: 0, limit: freePlan.limits.storage },
        aiTokens: { used: 0, limit: freePlan.limits.aiTokens },
        overageCharges: 0
      }
    }
    
    return {
      executions: { used: summary.executions_used, limit: summary.executions_limit },
      storage: { used: summary.storage_used_mb, limit: summary.storage_limit_mb },
      aiTokens: { used: summary.ai_tokens_used, limit: summary.ai_tokens_limit },
      overageCharges: parseFloat(summary.overage_charges || '0')
    }
  }
  
  // Create subscription
  static async createSubscription(
    userId: string,
    teamId: string | null,
    planId: string,
    stripeSubscriptionId?: string
  ) {
    if (!db) throw new Error('Database connection not available')
    
    const plan = getPlanById(planId)
    if (!plan) {
      throw new Error('Invalid plan ID')
    }
    
    const now = new Date()
    const periodEnd = new Date(now)
    periodEnd.setMonth(periodEnd.getMonth() + 1)
    
    return await db.insert(subscriptions).values({
      user_id: userId,
      team_id: teamId,
      plan_id: planId,
      stripe_subscription_id: stripeSubscriptionId,
      status: 'active',
      current_period_start: now,
      current_period_end: periodEnd,
      cancel_at_period_end: false
    }).returning()
  }
  
  // Cancel subscription
  static async cancelSubscription(subscriptionId: string, cancelAtPeriodEnd: boolean = true) {
    if (!db) throw new Error('Database connection not available')
    
    return await db
      .update(subscriptions)
      .set({
        cancel_at_period_end: cancelAtPeriodEnd,
        status: cancelAtPeriodEnd ? 'active' : 'canceled',
        updated_at: new Date()
      })
      .where(eq(subscriptions.id, subscriptionId))
      .returning()
  }
}
