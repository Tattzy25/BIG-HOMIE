import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser, getUserTeam } from '@/lib/auth-server'

export async function POST(req: NextRequest) {
  try {
    // Get current user for authentication
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user team
    const userTeam = await getUserTeam(user)
    
    if (!userTeam) {
      return NextResponse.json({ error: 'No team found' }, { status: 404 })
    }

    return NextResponse.json(userTeam)
  } catch (error) {
    console.error('Error fetching user team:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
