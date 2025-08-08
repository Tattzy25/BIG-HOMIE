/**
 * Model Access Control System
 * Implements tiered access to AI models based on subscription plans
 */

export enum SubscriptionTier {
  FREE = 'free',
  PRO = 'pro',
  ENTERPRISE = 'enterprise'
}

export enum ModelProvider {
  OPENAI = 'openai',
  ANTHROPIC = 'anthropic',
  GOOGLE = 'google',
  GROQ = 'groq',
  MISTRAL = 'mistral',
  DEEPSEEK = 'deepseek',
  OLLAMA = 'ollama'
}

export interface ModelConfig {
  id: string
  name: string
  provider: ModelProvider
  tier: SubscriptionTier
  tokensPerCall: number
  costPerToken: number
  maxContextLength: number
  capabilities: string[]
  description: string
}

/**
 * Model definitions with tier-based access control
 */
export const AVAILABLE_MODELS: ModelConfig[] = [
  // FREE TIER MODELS - Basic functionality
  {
    id: 'gemini-1.5-flash',
    name: 'Gemini 1.5 Flash',
    provider: ModelProvider.GOOGLE,
    tier: SubscriptionTier.FREE,
    tokensPerCall: 1000,
    costPerToken: 0.0001,
    maxContextLength: 32000,
    capabilities: ['text', 'code'],
    description: 'Fast and efficient model for basic tasks'
  },
  {
    id: 'groq-llama-3.1-8b',
    name: 'Llama 3.1 8B (Groq)',
    provider: ModelProvider.GROQ,
    tier: SubscriptionTier.FREE,
    tokensPerCall: 800,
    costPerToken: 0.00005,
    maxContextLength: 8000,
    capabilities: ['text', 'code'],
    description: 'Open-source model with good performance'
  },
  {
    id: 'ollama-llama3.2',
    name: 'Llama 3.2 (Local)',
    provider: ModelProvider.OLLAMA,
    tier: SubscriptionTier.FREE,
    tokensPerCall: 500,
    costPerToken: 0,
    maxContextLength: 4000,
    capabilities: ['text'],
    description: 'Local model for privacy-focused users'
  },

  // PRO TIER MODELS - Enhanced capabilities
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o Mini',
    provider: ModelProvider.OPENAI,
    tier: SubscriptionTier.PRO,
    tokensPerCall: 2000,
    costPerToken: 0.0002,
    maxContextLength: 128000,
    capabilities: ['text', 'code', 'vision', 'function-calling'],
    description: 'Efficient GPT-4 variant with multimodal capabilities'
  },
  {
    id: 'claude-3-haiku',
    name: 'Claude 3 Haiku',
    provider: ModelProvider.ANTHROPIC,
    tier: SubscriptionTier.PRO,
    tokensPerCall: 1500,
    costPerToken: 0.00015,
    maxContextLength: 200000,
    capabilities: ['text', 'code', 'analysis'],
    description: 'Fast Claude model for complex reasoning'
  },
  {
    id: 'mistral-large',
    name: 'Mistral Large',
    provider: ModelProvider.MISTRAL,
    tier: SubscriptionTier.PRO,
    tokensPerCall: 1800,
    costPerToken: 0.0003,
    maxContextLength: 32000,
    capabilities: ['text', 'code', 'multilingual'],
    description: 'High-performance European model'
  },
  {
    id: 'deepseek-coder-v2',
    name: 'DeepSeek Coder V2',
    provider: ModelProvider.DEEPSEEK,
    tier: SubscriptionTier.PRO,
    tokensPerCall: 2500,
    costPerToken: 0.0001,
    maxContextLength: 64000,
    capabilities: ['code', 'debugging', 'refactoring'],
    description: 'Specialized coding model with excellent performance'
  },

  // ENTERPRISE TIER MODELS - Premium features
  {
    id: 'gpt-4o',
    name: 'GPT-4o',
    provider: ModelProvider.OPENAI,
    tier: SubscriptionTier.ENTERPRISE,
    tokensPerCall: 4000,
    costPerToken: 0.0005,
    maxContextLength: 128000,
    capabilities: ['text', 'code', 'vision', 'function-calling', 'advanced-reasoning'],
    description: 'Most capable GPT-4 model with multimodal abilities'
  },
  {
    id: 'claude-3-opus',
    name: 'Claude 3 Opus',
    provider: ModelProvider.ANTHROPIC,
    tier: SubscriptionTier.ENTERPRISE,
    tokensPerCall: 5000,
    costPerToken: 0.0008,
    maxContextLength: 200000,
    capabilities: ['text', 'code', 'analysis', 'creative-writing', 'advanced-reasoning'],
    description: 'Most powerful Claude model for complex tasks'
  },
  {
    id: 'gemini-1.5-pro',
    name: 'Gemini 1.5 Pro',
    provider: ModelProvider.GOOGLE,
    tier: SubscriptionTier.ENTERPRISE,
    tokensPerCall: 3500,
    costPerToken: 0.0004,
    maxContextLength: 1000000,
    capabilities: ['text', 'code', 'vision', 'long-context'],
    description: 'Google\'s most advanced model with massive context window'
  }
]

/**
 * Subscription plan definitions
 */
export interface SubscriptionPlan {
  id: SubscriptionTier
  name: string
  price: number // USD per month
  callsPerMonth: number
  tokensIncluded: number
  features: string[]
  modelAccess: ModelProvider[]
  rateLimit: {
    requestsPerMinute: number
    requestsPerHour: number
  }
  support: string
  analytics: boolean
  teamFeatures: boolean
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: SubscriptionTier.FREE,
    name: 'Free',
    price: 0,
    callsPerMonth: 15,
    tokensIncluded: 10000,
    features: [
      'Basic AI models',
      'Community support',
      'Standard rate limits',
      'Basic analytics'
    ],
    modelAccess: [ModelProvider.GOOGLE, ModelProvider.GROQ, ModelProvider.OLLAMA],
    rateLimit: {
      requestsPerMinute: 3,
      requestsPerHour: 15
    },
    support: 'Community',
    analytics: false,
    teamFeatures: false
  },
  {
    id: SubscriptionTier.PRO,
    name: 'Pro',
    price: 10,
    callsPerMonth: 35,
    tokensIncluded: 50000,
    features: [
      'All basic models + premium models',
      'Priority support',
      'Higher rate limits',
      'Advanced analytics',
      'API access'
    ],
    modelAccess: [
      ModelProvider.GOOGLE,
      ModelProvider.GROQ,
      ModelProvider.OLLAMA,
      ModelProvider.OPENAI,
      ModelProvider.ANTHROPIC,
      ModelProvider.MISTRAL,
      ModelProvider.DEEPSEEK
    ],
    rateLimit: {
      requestsPerMinute: 10,
      requestsPerHour: 100
    },
    support: 'Email',
    analytics: true,
    teamFeatures: false
  },
  {
    id: SubscriptionTier.ENTERPRISE,
    name: 'Enterprise',
    price: 20,
    callsPerMonth: 100,
    tokensIncluded: 200000,
    features: [
      'All models including enterprise-grade',
      '24/7 priority support',
      'Custom rate limits',
      'Advanced analytics & reporting',
      'Team management',
      'API access',
      'Custom integrations'
    ],
    modelAccess: [
      ModelProvider.GOOGLE,
      ModelProvider.GROQ,
      ModelProvider.OLLAMA,
      ModelProvider.OPENAI,
      ModelProvider.ANTHROPIC,
      ModelProvider.MISTRAL,
      ModelProvider.DEEPSEEK
    ],
    rateLimit: {
      requestsPerMinute: 30,
      requestsPerHour: 500
    },
    support: '24/7 Priority',
    analytics: true,
    teamFeatures: true
  }
]

/**
 * Token pricing for additional purchases
 */
export interface TokenPackage {
  tokens: number
  price: number
  bonus?: number // bonus tokens
  popular?: boolean
}

export const TOKEN_PACKAGES: TokenPackage[] = [
  {
    tokens: 10000,
    price: 5,
    bonus: 0
  },
  {
    tokens: 50000,
    price: 20,
    bonus: 5000,
    popular: true
  },
  {
    tokens: 100000,
    price: 35,
    bonus: 15000
  },
  {
    tokens: 500000,
    price: 150,
    bonus: 100000
  }
]

/**
 * Model Access Control Service
 */
export class ModelAccessControl {
  /**
   * Check if user has access to a specific model
   */
  static hasModelAccess(userTier: SubscriptionTier, modelId: string): boolean {
    const model = AVAILABLE_MODELS.find(m => m.id === modelId)
    if (!model) return false

    const userPlan = SUBSCRIPTION_PLANS.find(p => p.id === userTier)
    if (!userPlan) return false

    // Check if user's tier includes the model's provider
    return userPlan.modelAccess.includes(model.provider)
  }

  /**
   * Get available models for a user's subscription tier
   */
  static getAvailableModels(userTier: SubscriptionTier): ModelConfig[] {
    const userPlan = SUBSCRIPTION_PLANS.find(p => p.id === userTier)
    if (!userPlan) return []

    return AVAILABLE_MODELS.filter(model => 
      userPlan.modelAccess.includes(model.provider)
    )
  }

  /**
   * Get models by tier
   */
  static getModelsByTier(tier: SubscriptionTier): ModelConfig[] {
    return AVAILABLE_MODELS.filter(model => model.tier === tier)
  }

  /**
   * Calculate token cost for a model
   */
  static calculateTokenCost(modelId: string, tokens: number): number {
    const model = AVAILABLE_MODELS.find(m => m.id === modelId)
    if (!model) return 0

    return tokens * model.costPerToken
  }

  /**
   * Check if user can make a request based on rate limits
   */
  static canMakeRequest(
    userTier: SubscriptionTier,
    requestsInLastMinute: number,
    requestsInLastHour: number
  ): boolean {
    const userPlan = SUBSCRIPTION_PLANS.find(p => p.id === userTier)
    if (!userPlan) return false

    return (
      requestsInLastMinute < userPlan.rateLimit.requestsPerMinute &&
      requestsInLastHour < userPlan.rateLimit.requestsPerHour
    )
  }

  /**
   * Get upgrade suggestions for accessing a model
   */
  static getUpgradeSuggestion(currentTier: SubscriptionTier, modelId: string): SubscriptionPlan | null {
    const model = AVAILABLE_MODELS.find(m => m.id === modelId)
    if (!model) return null

    // If user already has access, no upgrade needed
    if (this.hasModelAccess(currentTier, modelId)) return null

    // Find the minimum tier that provides access to this model
    const requiredPlans = SUBSCRIPTION_PLANS.filter(plan => 
      plan.modelAccess.includes(model.provider)
    ).sort((a, b) => a.price - b.price)

    // Return the cheapest plan that provides access
    return requiredPlans[0] || null
  }

  /**
   * Get usage statistics for a user
   */
  static calculateUsageStats(
    userTier: SubscriptionTier,
    callsThisMonth: number,
    tokensUsed: number
  ): {
    callsRemaining: number
    tokensRemaining: number
    usagePercentage: number
    needsUpgrade: boolean
  } {
    const userPlan = SUBSCRIPTION_PLANS.find(p => p.id === userTier)
    if (!userPlan) {
      return {
        callsRemaining: 0,
        tokensRemaining: 0,
        usagePercentage: 100,
        needsUpgrade: true
      }
    }

    const callsRemaining = Math.max(0, userPlan.callsPerMonth - callsThisMonth)
    const tokensRemaining = Math.max(0, userPlan.tokensIncluded - tokensUsed)
    const usagePercentage = Math.min(100, (callsThisMonth / userPlan.callsPerMonth) * 100)
    const needsUpgrade = callsRemaining === 0 || tokensRemaining < 1000

    return {
      callsRemaining,
      tokensRemaining,
      usagePercentage,
      needsUpgrade
    }
  }
}

// Export singleton for easy access
export const modelAccessControl = ModelAccessControl
