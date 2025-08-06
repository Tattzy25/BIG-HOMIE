import { useAuth as useClerkAuth, useUser } from '@clerk/nextjs'
import { db } from './database'
import { sql } from 'drizzle-orm'
import { ViewType } from '@/components/clerk-auth'
import { usePostHog } from 'posthog-js/react'
import { useState, useEffect } from 'react'

export interface UserSession {
  user_id: string
  external_id?: string
  email: string
  email_verified: boolean
  first_name?: string
  last_name?: string
  full_name?: string
  username?: string
  avatar_url?: string
  has_image?: boolean
  provider: string
  primary_email_address?: string
  primary_phone_number?: string
  primary_web3_wallet?: string
  phone_number_verified?: boolean
  two_factor_enabled: boolean
  public_metadata?: any
  unsafe_metadata?: any
  access_token: string
  metadata?: any
  roles?: string[]
  session_id: string
  session_status: string
  last_active_at?: string
  created_at: string
  last_sign_in_at?: string
  updated_at?: string
  // Legacy user object for backward compatibility
  user: {
    id: string
    external_id?: string
    email: string
    emailVerified: boolean
    firstName?: string
    lastName?: string
    fullName?: string
    username?: string
    avatarUrl?: string
    hasImage?: boolean
    provider: string
    primaryEmailAddress?: string
    primaryPhoneNumber?: string
    primaryWeb3Wallet?: string
    phoneNumberVerified?: boolean
    twoFactorEnabled?: boolean
    publicMetadata?: any
    unsafeMetadata?: any
    metadata?: any
    lastSignInAt?: string
    createdAt?: string
    updatedAt?: string
  }
}

type UserTeam = {
  email: string
  id: string
  name: string
  tier: string
}

export async function getUserTeam(
  session: UserSession,
): Promise<UserTeam | undefined> {
  if (!session?.user_id && !session?.user?.id) return undefined
  if (!db) return undefined // Guard against null db
  
  const userId = session.user_id || session.user?.id
  
  const results = await db.execute(sql`
    SELECT t.id, t.name, t.email, t.tier
    FROM teams t
    JOIN users_teams ut ON t.id = ut.team_id
    WHERE ut.user_id = ${userId} AND ut.is_default = true
  `)
  
  return results.length > 0 ? {
    id: results[0].id,
    name: results[0].name,
    email: results[0].email,
    tier: results[0].tier
  } : undefined
}

export function useAuth(
  setAuthDialog: (value: boolean) => void,
  setAuthView: (value: ViewType) => void,
) {
  const [session, setSession] = useState<UserSession | null>(null)
  const [userTeam, setUserTeam] = useState<UserTeam | undefined>(undefined)
  const [recovery, setRecovery] = useState(false)
  const posthog = usePostHog()

  useEffect(() => {
    // Check for existing session
    const checkSession = async () => {
      try {
        // For client-side, we'll use a different approach
        // This is a simplified version - in production, you'd use proper session management
        const response = await fetch('/api/auth/session')
        if (response.ok) {
          const data = await response.json()
          if (data.session) {
            setSession(data.session)
            const team = await getUserTeam(data.session)
            setUserTeam(team)
            
            posthog.identify(data.session.user_id || data.session.user?.id, {
              email: data.session.email || data.session.user?.email,
              user_id: data.session.user_id || data.session.user?.id,
            })
            posthog.capture('sign_in')
          }
        }
      } catch (error) {
        console.error('Failed to check session:', error)
      }
    }

    checkSession()

    // Listen for auth events (simplified for demo)
    const handleAuthChange = (event: string, data?: any) => {
      if (event === 'SIGNED_IN') {
        setSession(data.session)
        getUserTeam(data.session).then(setUserTeam)
        setAuthDialog(false)
        posthog.identify(data.session.user_id || data.session.user?.id, {
          email: data.session.email || data.session.user?.email,
          user_id: data.session.user_id || data.session.user?.id,
        })
        posthog.capture('sign_in')
      } else if (event === 'SIGNED_OUT') {
        setSession(null)
        setUserTeam(undefined)
        setAuthView('sign_in')
        posthog.capture('sign_out')
        posthog.reset()
      }
    }

    // Add event listener for auth changes
    const handleAuthChangeEvent = (e: CustomEvent) => {
      handleAuthChange(e.detail.event, e.detail.data)
    }
    
    window.addEventListener('auth:change', handleAuthChangeEvent as EventListener)

    return () => {
      window.removeEventListener('auth:change', handleAuthChangeEvent as EventListener)
    }
  }, [setAuthDialog, setAuthView, posthog])

  return {
    session,
    userTeam,
  }
}

// Server-side auth utilities
export async function getCurrentUser(): Promise<UserSession | null> {
  // This will be replaced with Clerk's server-side auth
  // For now, return null - Clerk will handle this
  return null
}

export async function logout(): Promise<void> {
  // Use Clerk's signOut method from useClerkAuth hook
  if (typeof window !== 'undefined') {
    // This should be called from a component that has access to useClerkAuth
    // For now, we'll just dispatch the event
    window.dispatchEvent(new CustomEvent('auth:change', {
      detail: { event: 'SIGNED_OUT' }
    }))
  }
}
