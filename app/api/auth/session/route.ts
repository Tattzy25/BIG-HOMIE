import { NextRequest, NextResponse } from 'next/server'
import { stackServerApp } from '@/stack'
import { syncUserWithDatabase } from '@/lib/user-sync'
import { userQueries } from '@/lib/db-queries'

export async function GET(request: NextRequest) {
  try {
    // Get the authenticated user from Stack Auth
    const user = await stackServerApp.getUser()
    
    if (!user) {
      return NextResponse.json({ user: null, isAuthenticated: false })
    }

    // Sync user data to database
    const dbUser = await syncUserWithDatabase(user)
    
    // Get user with teams
    const userWithTeams = await userQueries.getWithTeams(user.id)
    
    if (!userWithTeams) {
      return NextResponse.json({ user: null, isAuthenticated: false })
    }

    // Return user data
    return NextResponse.json({
      user: {
        id: userWithTeams.id,
        external_id: user.id,
        email: user.primaryEmail || '',
        email_verified: user.primaryEmailVerified || false,
        first_name: user.displayName?.split(' ')[0] || '',
        last_name: user.displayName?.split(' ').slice(1).join(' ') || '',
        full_name: user.displayName || null,
        username: null,
        avatar_url: user.profileImageUrl || null,
        has_image: !!user.profileImageUrl,
        primary_email_address: user.primaryEmail || null,
        primary_phone_number: null,
        primary_web3_wallet: null,
        phone_number_verified: false,
        email_address_verified: user.primaryEmailVerified || false,
        two_factor_enabled: false,
        public_metadata: user.clientMetadata || {},
        unsafe_metadata: user.serverMetadata || {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_sign_in_at: new Date().toISOString(),
        teams: userWithTeams.teams || []
      },
      isAuthenticated: true
    })
  } catch (error) {
    console.error('Error fetching user session:', error)
    return NextResponse.json({ user: null, isAuthenticated: false }, { status: 500 })
  }
}