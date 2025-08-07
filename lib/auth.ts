'use client'

import { usePostHog } from 'posthog-js/react'
import { useState, useEffect } from 'react'
import { stackClientApp } from '@/stack-client'

export interface UserSession {
  user_id: string
  external_id?: string
  email: string
  email_verified: boolean
  first_name?: string
  last_name?: string
  full_name?: string
  avatar_url?: string
  has_image?: boolean
  provider: string
  access_token: string
  session_id: string
  session_status: string
  created_at: string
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
    avatarUrl?: string
    hasImage?: boolean
    provider: string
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

async function getUserTeam(session: UserSession): Promise<UserTeam | undefined> {
  try {
    // Make API call to get user team info
    const response = await fetch('/api/auth/user-team', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ user_id: session.user_id }),
    })
    
    if (!response.ok) {
      return undefined
    }
    
    return await response.json()
  } catch (error) {
    console.error('Error fetching user team:', error)
    return undefined
  }
}

export function useAuth(
  setAuthDialog: (value: boolean) => void,
  setAuthView: (value: string) => void,
) {
  const [session, setSession] = useState<UserSession | null>(null)
  const [userTeam, setUserTeam] = useState<UserTeam | undefined>(undefined)
  const posthog = usePostHog()

  useEffect(() => {
    // Check for existing session using Stack Auth client
    const checkSession = async () => {
      try {
        const user = await stackClientApp.getUser()
        
        if (user) {
          // Map Stack Auth user to our session format using only available properties
          const session: UserSession = {
            user_id: user.id,
            external_id: user.id,
            email: user.primaryEmail || '',
            email_verified: user.primaryEmailVerified || false,
            first_name: user.displayName?.split(' ')[0] || '',
            last_name: user.displayName?.split(' ').slice(1).join(' ') || '',
            full_name: user.displayName || '',
            avatar_url: user.profileImageUrl || '',
            has_image: !!user.profileImageUrl,
            provider: 'stack',
            access_token: '',
            session_id: '',
            session_status: 'active',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            user: {
              id: user.id,
              external_id: user.id,
              email: user.primaryEmail || '',
              emailVerified: user.primaryEmailVerified || false,
              firstName: user.displayName?.split(' ')[0] || '',
              lastName: user.displayName?.split(' ').slice(1).join(' ') || '',
              fullName: user.displayName || '',
              avatarUrl: user.profileImageUrl || '',
              hasImage: !!user.profileImageUrl,
              provider: 'stack',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
          }
          
          setSession(session)
          const team = await getUserTeam(session)
          setUserTeam(team)
          
          posthog?.identify(user.id, {
            email: user.primaryEmail,
            user_id: user.id,
          })
          posthog?.capture('sign_in')
        }
      } catch (error) {
        console.error('Failed to check session:', error)
      }
    }

    checkSession()
  }, [setAuthDialog, setAuthView, posthog])

  return {
    session,
    userTeam,
  }
}

export function logout(): void {
  try {
    // Logout is handled by Stack Auth redirects
    // No direct programmatic logout method available
    if (typeof window !== 'undefined') {
      // Dispatch auth change event
      window.dispatchEvent(new CustomEvent('auth:change', {
        detail: { event: 'SIGNED_OUT' }
      }))
      
      // Redirect to sign-in page
      window.location.href = '/sign-in'
    }
  } catch (error) {
    console.error('Error during logout:', error)
  }
}
