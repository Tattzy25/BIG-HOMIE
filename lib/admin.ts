import { UserSession } from './auth'

/**
 * Check if a user is an admin based on their email
 */
export function isAdmin(session: UserSession | null): boolean {
  if (!session?.email) return false
  
  const adminEmail = process.env.ADMIN_EMAIL || process.env.NEXT_PUBLIC_ADMIN_EMAIL
  if (!adminEmail) return false
  
  return session.email.toLowerCase() === adminEmail.toLowerCase()
}

/**
 * Admin-only middleware for API routes
 */
export function requireAdmin(session: UserSession | null) {
  if (!isAdmin(session)) {
    throw new Error('Admin access required')
  }
}

/**
 * Get admin dashboard stats
 */
export interface AdminStats {
  totalUsers: number
  totalSessions: number
  apiUsage: {
    openai: number
    anthropic: number
    groq: number
    xai: number
  }
  systemHealth: {
    database: 'healthy' | 'warning' | 'error'
    apis: 'healthy' | 'warning' | 'error'
    storage: 'healthy' | 'warning' | 'error'
  }
}

export async function getAdminStats(): Promise<AdminStats> {
  // Mock data for now - in production, this would query your database
  return {
    totalUsers: 1247,
    totalSessions: 3891,
    apiUsage: {
      openai: 15420,
      anthropic: 8932,
      groq: 4521,
      xai: 2103
    },
    systemHealth: {
      database: 'healthy',
      apis: 'healthy',
      storage: 'healthy'
    }
  }
}

/**
 * User management functions
 */
export interface UserManagement {
  id: string
  email: string
  name: string
  tier: string
  status: 'active' | 'suspended' | 'pending'
  createdAt: string
  lastActive: string
  apiUsage: number
}

export async function getAllUsers(): Promise<UserManagement[]> {
  // Mock data - in production, query your database
  return [
    {
      id: '1',
      email: 'user1@example.com',
      name: 'John Doe',
      tier: 'free',
      status: 'active',
      createdAt: '2024-01-15',
      lastActive: '2024-01-20',
      apiUsage: 150
    },
    {
      id: '2',
      email: 'user2@example.com',
      name: 'Jane Smith',
      tier: 'pro',
      status: 'active',
      createdAt: '2024-01-10',
      lastActive: '2024-01-19',
      apiUsage: 890
    }
  ]
}

/**
 * API key management
 */
export interface ApiKeyInfo {
  name: string
  key: string
  status: 'active' | 'inactive' | 'error'
  usage: number
  lastUsed: string
}

export async function getApiKeysStatus(): Promise<ApiKeyInfo[]> {
  const keys = [
    { name: 'OpenAI', env: 'OPENAI_API_KEY' },
    { name: 'Anthropic', env: 'ANTHROPIC_API_KEY' },
    { name: 'Groq', env: 'GROQ_API_KEY' },
    { name: 'XAI', env: 'XAI_API_KEY' },
    { name: 'Mistral', env: 'MISTRAL_API_KEY' },
    { name: 'Fireworks', env: 'FIREWORKS_API_KEY' },
    { name: 'E2B', env: 'E2B_API_KEY' }
  ]

  return keys.map(({ name, env }) => {
    const key = process.env[env]
    return {
      name,
      key: key ? `${key.substring(0, 8)}...${key.substring(key.length - 4)}` : 'Not set',
      status: key ? 'active' : 'inactive',
      usage: Math.floor(Math.random() * 1000),
      lastUsed: new Date().toISOString().split('T')[0]
    } as ApiKeyInfo
  })
}
