import { useUser } from '@stackframe/stack'
import { db } from './database'
import { sql } from 'drizzle-orm'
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
  setAuthView: (value: string) => void,
) {
  const [session, setSession] = useState<UserSession | null>(null)
  const [userTeam, setUserTeam] = useState<UserTeam | undefined>(undefined)
  const [recovery, setRecovery] = useState(false)
  const posthog = usePostHog()

  useEffect(() => {
    // Check for existing session using Stack Auth client
    const checkSession = async () => {
      try {
        const { stackClientApp } = await import('@/stack-client')
        const user = await stackClientApp.getUser()
        
        if (user) {
          // Map Stack Auth user to our session format
          const session: UserSession = {
            user_id: user.id,
            external_id: user.id,
            email: user.primaryEmail || '',
            email_verified: user.primaryEmailVerified || false,
            first_name: user.displayName?.split(' ')[0] || '',
            last_name: user.displayName?.split(' ').slice(1).join(' ') || '',
            full_name: user.displayName || '',
            username: user.username || '',
            avatar_url: user.profileImageUrl || '',
            has_image: !!user.profileImageUrl,
            provider: 'stack',
            primary_email_address: user.primaryEmail || '',
            primary_phone_number: user.primaryPhoneNumber || '',
            primary_web3_wallet: user.primaryWeb3Wallet || '',
            phone_number_verified: user.primaryPhoneNumberVerified || false,
            two_factor_enabled: false,
            public_metadata: user.clientMetadata || {},
            unsafe_metadata: user.serverMetadata || {},
            access_token: '',
            session_id: '',
            session_status: 'active',
            created_at: user.createdAt?.toISOString() || new Date().toISOString(),
            last_sign_in_at: user.lastActiveAt?.toISOString() || new Date().toISOString(),
            updated_at: new Date().toISOString(),
            user: {
              id: user.id,
              external_id: user.id,
              email: user.primaryEmail || '',
              emailVerified: user.primaryEmailVerified || false,
              firstName: user.displayName?.split(' ')[0] || '',
              lastName: user.displayName?.split(' ').slice(1).join(' ') || '',
              fullName: user.displayName || '',
              username: user.username || '',
              avatarUrl: user.profileImageUrl || '',
              hasImage: !!user.profileImageUrl,
              provider: 'stack',
              primaryEmailAddress: user.primaryEmail || '',
              primaryPhoneNumber: user.primaryPhoneNumber || '',
              primaryWeb3Wallet: user.primaryWeb3Wallet || '',
              phoneNumberVerified: user.primaryPhoneNumberVerified || false,
              twoFactorEnabled: false,
              publicMetadata: user.clientMetadata || {},
              unsafeMetadata: user.serverMetadata || {},
              lastSignInAt: user.lastActiveAt?.toISOString() || new Date().toISOString(),
              createdAt: user.createdAt?.toISOString() || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
          }
          
          setSession(session)
          const team = await getUserTeam(session)
          setUserTeam(team)
          
          posthog.identify(user.id, {
            email: user.primaryEmail,
            user_id: user.id,
          })
          posthog.capture('sign_in')
        }
      } catch (error) {
        console.error('Failed to check session:', error)
      }
    }

    checkSession()

    // Listen for Stack Auth auth changes
    const unsubscribe = stackClientApp.subscribeToAuthStateChange((user) => {
      if (user) {
        // User signed in
        const session: UserSession = {
          user_id: user.id,
          external_id: user.id,
          email: user.primaryEmail || '',
          email_verified: user.primaryEmailVerified || false,
          first_name: user.displayName?.split(' ')[0] || '',
          last_name: user.displayName?.split(' ').slice(1).join(' ') || '',
          full_name: user.displayName || '',
          username: user.username || '',
          avatar_url: user.profileImageUrl || '',
          has_image: !!user.profileImageUrl,
          provider: 'stack',
          primary_email_address: user.primaryEmail || '',
          primary_phone_number: user.primaryPhoneNumber || '',
          primary_web3_wallet: user.primaryWeb3Wallet || '',
          phone_number_verified: user.primaryPhoneNumberVerified || false,
          two_factor_enabled: false,
          public_metadata: user.clientMetadata || {},
          unsafe_metadata: user.serverMetadata || {},
          access_token: '',
          session_id: '',
          session_status: 'active',
          created_at: user.createdAt?.toISOString() || new Date().toISOString(),
          last_sign_in_at: user.lastActiveAt?.toISOString() || new Date().toISOString(),
          updated_at: new Date().toISOString(),
          user: {
            id: user.id,
            external_id: user.id,
            email: user.primaryEmail || '',
            emailVerified: user.primaryEmailVerified || false,
            firstName: user.displayName?.split(' ')[0] || '',
            lastName: user.displayName?.split(' ').slice(1).join(' ') || '',
            fullName: user.displayName || '',
            username: user.username || '',
            avatarUrl: user.profileImageUrl || '',
            hasImage: !!user.profileImageUrl,
            provider: 'stack',
            primaryEmailAddress: user.primaryEmail || '',
            primaryPhoneNumber: user.primaryPhoneNumber || '',
            primaryWeb3Wallet: user.primaryWeb3Wallet || '',
            phoneNumberVerified: user.primaryPhoneNumberVerified || false,
            twoFactorEnabled: false,
            publicMetadata: user.clientMetadata || {},
            unsafeMetadata: user.serverMetadata || {},
            lastSignInAt: user.lastActiveAt?.toISOString() || new Date().toISOString(),
            createdAt: user.createdAt?.toISOString() || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
        }
        
        setSession(session)
        getUserTeam(session).then(setUserTeam)
        setAuthDialog(false)
        posthog.identify(user.id, {
          email: user.primaryEmail,
          user_id: user.id,
        })
        posthog.capture('sign_in')
      } else {
        // User signed out
        setSession(null)
        setUserTeam(undefined)
        setAuthView('sign_in')
        posthog.capture('sign_out')
        posthog.reset()
      }
    })

    return () => {
      unsubscribe()
    }
  }, [setAuthDialog, setAuthView, posthog])

  return {
    session,
    userTeam,
  }
}

// Server-side auth utilities
export async function getCurrentUser(): Promise<UserSession | null> {
  try {
    // Import Stack Auth server-side utilities
    const { stackServerApp } = await import('@/stack')
    
    // Get the current user from Stack Auth
    const user = await stackServerApp.getUser()
    if (!user) return null
    
    // Sync user with database
    const { syncUserWithDatabase } = await import('./user-sync')
    const dbUser = await syncUserWithDatabase(user)
    
    if (!dbUser) return null
    
    // Map Stack Auth user to our UserSession format
    return {
      user_id: dbUser.id,
      external_id: user.id,
      email: user.primaryEmail || '',
      email_verified: user.primaryEmailVerified || false,
      first_name: user.displayName?.split(' ')[0] || '',
      last_name: user.displayName?.split(' ').slice(1).join(' ') || '',
      full_name: user.displayName || '',
      username: user.username || '',
      avatar_url: user.profileImageUrl || '',
      has_image: !!user.profileImageUrl,
      provider: 'stack',
      primary_email_address: user.primaryEmail || '',
      primary_phone_number: user.primaryPhoneNumber || '',
      primary_web3_wallet: user.primaryWeb3Wallet || '',
      phone_number_verified: user.primaryPhoneNumberVerified || false,
      two_factor_enabled: false,
      public_metadata: user.clientMetadata || {},
      unsafe_metadata: user.serverMetadata || {},
      access_token: '', // Will be handled by Stack Auth
      session_id: '', // Will be handled by Stack Auth
      session_status: 'active',
      created_at: user.createdAt?.toISOString() || new Date().toISOString(),
      last_sign_in_at: user.lastActiveAt?.toISOString() || new Date().toISOString(),
      updated_at: new Date().toISOString(),
      user: {
        id: dbUser.id,
        external_id: user.id,
        email: user.primaryEmail || '',
        emailVerified: user.primaryEmailVerified || false,
        firstName: user.displayName?.split(' ')[0] || '',
        lastName: user.displayName?.split(' ').slice(1).join(' ') || '',
        fullName: user.displayName || '',
        username: user.username || '',
        avatarUrl: user.profileImageUrl || '',
        hasImage: !!user.profileImageUrl,
        provider: 'stack',
        primaryEmailAddress: user.primaryEmail || '',
        primaryPhoneNumber: user.primaryPhoneNumber || '',
        primaryWeb3Wallet: user.primaryWeb3Wallet || '',
        phoneNumberVerified: user.primaryPhoneNumberVerified || false,
        twoFactorEnabled: false,
        publicMetadata: user.clientMetadata || {},
        unsafeMetadata: user.serverMetadata || {},
        lastSignInAt: user.lastActiveAt?.toISOString() || new Date().toISOString(),
        createdAt: user.createdAt?.toISOString() || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
    }
  } catch (error) {
    console.error('Error getting current user:', error)
    return null
  }
}

export async function logout(): Promise<void> {
  try {
    if (typeof window !== 'undefined') {
      // Client-side logout
      const { stackClientApp } = await import('@/stack')
      await stackClientApp.signOut()
      
      // Dispatch auth change event
      window.dispatchEvent(new CustomEvent('auth:change', {
        detail: { event: 'SIGNED_OUT' }
      }))
    } else {
      // Server-side logout - handled by Stack Auth redirect
      const { stackServerApp } = await import('@/stack')
      await stackServerApp.signOut()
    }
  } catch (error) {
    console.error('Error during logout:', error)
  }
}
