export interface BillingPlan {
  id: string
  name: string
  description: string
  priceMonthly: number
  priceYearly: number
  features: string[]
  limits: {
    executions: number // per month
    storage: number // MB
    aiTokens: number // per month (only if not using BYOK)
    teamMembers: number
    privateFragments: number
    conversations: number // per month
  }
  overageRates: {
    executions: number // per execution
    storage: number // per MB
    aiTokens: number // per token
  }
  byokSupported: boolean
  modelAccess?: string[] // Available AI models
  hackerMode?: boolean // Special Big Homie features
  popular?: boolean
}

export const BILLING_PLANS: BillingPlan[] = [
  {
    id: 'free_homie',
    name: 'Free Homie',
    description: 'Just getting started in the game',
    priceMonthly: 0,
    priceYearly: 0,
    features: [
      '10,000 tokens per month',
      '1GB storage',
      '5 private fragments',
      'CodeHomie AI (premium model access)',
      'Community support',
      '~15 AI calls per month'
    ],
    limits: {
      executions: 15,
      storage: 1000,
      aiTokens: 10000,
      teamMembers: 1,
      privateFragments: 5,
      conversations: 5
    },
    overageRates: {
      executions: 0.10,
      storage: 0.05, // per MB
      aiTokens: 0.002 // per token
    },
    byokSupported: false
  },
  {
    id: 'lil_homie',
    name: 'Lil Homie',
    description: 'Learning the ropes, building skills',
    priceMonthly: 10,
    priceYearly: 100, // ~17% discount
    features: [
      '30,000 tokens per month',
      '5GB storage',
      'Unlimited private fragments',
      'CodeHomie AI Pro (enhanced model)',
      'Priority support',
      '~30 AI calls per month'
    ],
    limits: {
      executions: 30,
      storage: 5000,
      aiTokens: 30000,
      teamMembers: 2,
      privateFragments: -1, // unlimited
      conversations: 20
    },
    overageRates: {
      executions: 0.08,
      storage: 0.04,
      aiTokens: 0.0015
    },
    byokSupported: false
  },
  {
    id: 'big_homie',
    name: 'Big Homie',
    description: 'Elite hacker with the drip - you run this block',
    priceMonthly: 20,
    priceYearly: 200, // ~17% discount
    features: [
      '150,000 tokens per month',
      '25GB storage',
      'Unlimited private fragments',
      'Model picker (GPT-4, Claude, Gemini)',
      'CodeHomie AI Max (secret sauce)',
      'Hacker mode features',
      'Priority processing',
      'Beta access',
      '~150 AI calls per month'
    ],
    limits: {
      executions: 150,
      storage: 25000,
      aiTokens: 150000,
      teamMembers: 5,
      privateFragments: -1,
      conversations: -1 // unlimited
    },
    overageRates: {
      executions: 0.06,
      storage: 0.03,
      aiTokens: 0.001
    },
    byokSupported: false
  }
]

export const RESOURCE_TYPES = {
  EXECUTIONS: 'executions',
  STORAGE: 'storage',
  AI_TOKENS: 'ai_tokens',
  CONVERSATIONS: 'conversations'
} as const

export type ResourceType = typeof RESOURCE_TYPES[keyof typeof RESOURCE_TYPES]

export interface UsageQuota {
  used: number
  limit: number
  percentage: number
  isOverLimit: boolean
}

export function calculateUsageQuota(used: number, limit: number): UsageQuota {
  const percentage = limit === -1 ? 0 : Math.min((used / limit) * 100, 100)
  const isOverLimit = limit !== -1 && used > limit
  
  return {
    used,
    limit,
    percentage,
    isOverLimit
  }
}

export function calculateOverageCharges(
  used: number,
  limit: number,
  overageRate: number
): number {
  if (limit === -1 || used <= limit) return 0
  const overage = used - limit
  return overage * overageRate
}

export function getPlanById(planId: string): BillingPlan | undefined {
  return BILLING_PLANS.find(plan => plan.id === planId)
}

export function getYearlyDiscount(plan: BillingPlan): number {
  if (plan.priceMonthly === 0) return 0
  const monthlyTotal = plan.priceMonthly * 12
  const yearlyPrice = plan.priceYearly
  return Math.round(((monthlyTotal - yearlyPrice) / monthlyTotal) * 100)
}
