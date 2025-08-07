import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth-server'
import { conversationQueries } from '@/lib/db-queries'
import { BillingService } from '@/lib/billing-service'
import { auditLogQueries } from '@/lib/db-queries'
import ratelimit from '@/lib/ratelimit'
import { Duration } from '@/lib/duration'

export const maxDuration = 30

const rateLimitMaxRequests = process.env.RATE_LIMIT_MAX_REQUESTS
  ? parseInt(process.env.RATE_LIMIT_MAX_REQUESTS)
  : 50
const ratelimitWindow = process.env.RATE_LIMIT_WINDOW
  ? (process.env.RATE_LIMIT_WINDOW as Duration)
  : '1h'

// GET /api/chat/conversations - List user's conversations
export async function GET(req: NextRequest) {
  try {
    // Authentication
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Rate limiting
    const limit = await ratelimit(
      user.user_id,
      rateLimitMaxRequests,
      ratelimitWindow,
    )

    if (limit) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': limit.amount.toString(),
            'X-RateLimit-Remaining': limit.remaining.toString(),
            'X-RateLimit-Reset': limit.reset.toString(),
          },
        }
      )
    }

    // Get query parameters
    const { searchParams } = new URL(req.url)
    const limit_param = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')
    const team_id = searchParams.get('team_id')

    // Validate limit
    const validLimit = Math.min(Math.max(limit_param, 1), 100)

    // Get conversations
    const conversations = await conversationQueries.getByUser(
      user.user_id,
      team_id,
      validLimit,
      offset
    )

    // Audit log
    await auditLogQueries.create({
      user_id: user.user_id,
      team_id: team_id || undefined,
      action: 'conversations.list',
      resource_type: 'conversation',
      metadata: { limit: validLimit, offset },
      ip_address: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
      user_agent: req.headers.get('user-agent') || undefined,
    })

    return NextResponse.json({
      conversations,
      pagination: {
        limit: validLimit,
        offset,
        hasMore: conversations.length === validLimit,
      },
    })
  } catch (error) {
    console.error('Error fetching conversations:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/chat/conversations - Create new conversation
export async function POST(req: NextRequest) {
  try {
    // Authentication
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Rate limiting
    const limit = await ratelimit(
      user.user_id,
      rateLimitMaxRequests,
      ratelimitWindow,
    )

    if (limit) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': limit.amount.toString(),
            'X-RateLimit-Remaining': limit.remaining.toString(),
            'X-RateLimit-Reset': limit.reset.toString(),
          },
        }
      )
    }

    // Parse request body
    const body = await req.json()
    const { title, team_id, template, metadata } = body

    // Validate required fields
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      )
    }

    if (title.length > 255) {
      return NextResponse.json(
        { error: 'Title must be less than 255 characters' },
        { status: 400 }
      )
    }

    // Check billing limits
    const canCreate = await BillingService.canPerformAction(
      user.user_id,
      team_id,
      'conversations',
      1
    )

    if (!canCreate.allowed) {
      return NextResponse.json(
        { error: canCreate.reason || 'Conversation limit exceeded' },
        { status: 403 }
      )
    }

    // Create conversation
    const conversation = await conversationQueries.create({
      user_id: user.user_id,
      team_id: team_id,
      title: title.trim(),
      template: template || 'nextjs-developer',
      metadata: metadata || {},
    })

    // Record usage
    await BillingService.recordUsage(
      user.user_id,
      team_id,
      'conversations',
      1,
      { conversation_id: conversation.id }
    )

    // Audit log
    await auditLogQueries.create({
      user_id: user.user_id,
      team_id: team_id || undefined,
      action: 'conversation.create',
      resource_type: 'conversation',
      resource_id: conversation.id,
      metadata: { title, template },
      ip_address: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
      user_agent: req.headers.get('user-agent') || undefined,
    })

    return NextResponse.json(conversation, { status: 201 })
  } catch (error) {
    console.error('Error creating conversation:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
