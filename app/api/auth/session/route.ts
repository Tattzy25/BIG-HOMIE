import { auth, currentUser } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { syncUserWithDatabase, getUserByExternalId } from '@/lib/user-sync'
import { userQueries } from '@/lib/db-queries'

export async function GET() {
  try {
    const { userId, sessionId, sessionClaims } = await auth()
    
    if (!userId || !sessionId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get full user data from Clerk
    const clerkUser = await currentUser()
    
    if (!clerkUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Sync user with database
    const dbUser = await syncUserWithDatabase(clerkUser)

    // Get user with teams
    const userWithTeams = await userQueries.getWithTeams(clerkUser.id)

    // Build comprehensive session object
    const session = {
      // Session identifiers
      session_id: sessionId,
      user_id: dbUser.id,
      external_id: clerkUser.id,
      
      // Primary identifiers
      email: clerkUser.primaryEmailAddress?.emailAddress || clerkUser.emailAddresses[0]?.emailAddress || '',
      email_verified: clerkUser.primaryEmailAddress?.verification?.status === 'verified',
      
      // Name fields
      first_name: clerkUser.firstName || '',
      last_name: clerkUser.lastName || '',
      full_name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || null,
      username: clerkUser.username || null,
      
      // Contact information
      primary_email_address: clerkUser.primaryEmailAddress?.emailAddress || null,
      primary_phone_number: clerkUser.primaryPhoneNumber?.phoneNumber || null,
      primary_web3_wallet: clerkUser.primaryWeb3Wallet?.web3Wallet || null,
      
      // Verification status
      phone_number_verified: clerkUser.primaryPhoneNumber?.verification?.status === 'verified',
      
      // Profile information
      avatar_url: clerkUser.imageUrl || null,
      has_image: clerkUser.hasImage,
      
      // Security and authentication
      two_factor_enabled: clerkUser.twoFactorEnabled,
      
      // Metadata
      public_metadata: clerkUser.publicMetadata || {},
      unsafe_metadata: clerkUser.unsafeMetadata || {},
      
      // Session information
      session_claims: sessionClaims,
      
      // Timestamps
      created_at: clerkUser.createdAt ? new Date(clerkUser.createdAt).toISOString() : null,
      updated_at: clerkUser.updatedAt ? new Date(clerkUser.updatedAt).toISOString() : null,
      last_sign_in_at: clerkUser.lastSignInAt ? new Date(clerkUser.lastSignInAt).toISOString() : null,
      
      // Teams
      teams: userWithTeams?.teams || [],
      
      // Legacy user object for backward compatibility
      user: {
        user_id: dbUser.id,
        email: clerkUser.primaryEmailAddress?.emailAddress || clerkUser.emailAddresses[0]?.emailAddress || '',
        full_name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || null,
        avatar_url: clerkUser.imageUrl || null,
        provider: 'clerk',
        external_id: clerkUser.id,
        first_name: clerkUser.firstName || '',
        last_name: clerkUser.lastName || '',
        username: clerkUser.username || null,
        has_image: clerkUser.hasImage,
        primary_email_address: clerkUser.primaryEmailAddress?.emailAddress || null,
        primary_phone_number: clerkUser.primaryPhoneNumber?.phoneNumber || null,
        primary_web3_wallet: clerkUser.primaryWeb3Wallet?.web3Wallet || null,
        email_verified: clerkUser.primaryEmailAddress?.verification?.status === 'verified',
        phone_number_verified: clerkUser.primaryPhoneNumber?.verification?.status === 'verified',
        two_factor_enabled: clerkUser.twoFactorEnabled,
        public_metadata: clerkUser.publicMetadata || {},
        unsafe_metadata: clerkUser.unsafeMetadata || {},
        created_at: clerkUser.createdAt ? new Date(clerkUser.createdAt).toISOString() : null,
        updated_at: clerkUser.updatedAt ? new Date(clerkUser.updatedAt).toISOString() : null,
        last_sign_in_at: clerkUser.lastSignInAt ? new Date(clerkUser.lastSignInAt).toISOString() : null,
      }
    }

    return NextResponse.json(session)
  } catch (error) {
    console.error('Session API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}