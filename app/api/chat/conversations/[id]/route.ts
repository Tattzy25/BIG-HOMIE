import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth-server'
import { conversationQueries, auditLogQueries } from '@/lib/db-queries'
import ratelimit from '@/lib/ratelimit'
import { Duration } from '@/lib/duration'

export const maxDuration = 30

const rateLimitMaxRequests = process.env.RATE_LIMIT_MAX_REQUESTS
  ? parseInt(process.env.RATE_LIMIT_MAX_REQUESTS)
  : 100
const ratelimitWindow = process.env.RATE_LIMIT_WINDOW
  ? (process.env.RATE_LIMIT_WINDOW as Duration)
  : '1h'

// GET /api/chat/conversations/[id] - Get conversation by ID
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const conversationId = params.id

    // Get conversation
    const conversation = await conversationQueries.getById(conversationId)
    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      )
    }

    // Check permissions - user must own the conversation or be a team member
    if (conversation.user_id !== user.user_id) {
      // TODO: Add team permission check when team functionality is implemented
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Get messages
    const { searchParams } = new URL(req.url)
    const messageLimit = Math.min(parseInt(searchParams.get('limit') || '50'), 100)
    const messageOffset = parseInt(searchParams.get('offset') || '0')

    const messages = await conversationQueries.getMessages(
      conversationId,
      messageLimit,
      messageOffset
    )

    // Audit log
    await auditLogQueries.create({
      user_id: user.user_id,
      team_id: conversation.team_id || undefined,
      action: 'conversation.view',
      resource_type: 'conversation',
      resource_id: conversationId,
      metadata: { messageCount: messages.length },
      ip_address: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
      user_agent: req.headers.get('user-agent') || undefined,
    })

    return NextResponse.json({
      conversation,
      messages,
      pagination: {
        limit: messageLimit,
        offset: messageOffset,
        hasMore: messages.length === messageLimit,
      },
    })
  } catch (error) {
    console.error('Error fetching conversation:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/chat/conversations/[id] - Update conversation
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const conversationId = params.id

    // Get existing conversation
    const existingConversation = await conversationQueries.getById(conversationId)
    if (!existingConversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      )
    }

    // Check permissions
    if (existingConversation.user_id !== user.user_id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Parse request body
    const body = await req.json()
    const { title, metadata } = body

    // Validate updates
    const updates: any = {}
    
    if (title !== undefined) {
      if (typeof title !== 'string' || title.trim().length === 0) {
        return NextResponse.json(
          { error: 'Title must be a non-empty string' },
          { status: 400 }
        )
      }
      if (title.length > 255) {
        return NextResponse.json(
          { error: 'Title must be less than 255 characters' },
          { status: 400 }
        )
      }
      updates.title = title.trim()
    }

    if (metadata !== undefined) {
      if (typeof metadata !== 'object' || metadata === null) {
        return NextResponse.json(
          { error: 'Metadata must be an object' },
          { status: 400 }
        )
      }
      updates.metadata = metadata
    }

    // Update conversation
    const updatedConversation = await conversationQueries.update(conversationId, updates)

    // Audit log
    await auditLogQueries.create({
      user_id: user.user_id,
      team_id: existingConversation.team_id || undefined,
      action: 'conversation.update',
      resource_type: 'conversation',
      resource_id: conversationId,
      metadata: { updates },
      ip_address: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
      user_agent: req.headers.get('user-agent') || undefined,
    })

    return NextResponse.json(updatedConversation)
  } catch (error) {
    console.error('Error updating conversation:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE /api/chat/conversations/[id] - Delete conversation
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const conversationId = params.id

    // Get existing conversation
    const existingConversation = await conversationQueries.getById(conversationId)
    if (!existingConversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      )
    }

    // Check permissions
    if (existingConversation.user_id !== user.user_id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Delete conversation (cascade will delete messages)
    await conversationQueries.delete(conversationId)

    // Audit log
    await auditLogQueries.create({
      user_id: user.user_id,
      team_id: existingConversation.team_id || undefined,
      action: 'conversation.delete',
      resource_type: 'conversation',
      resource_id: conversationId,
      metadata: { title: existingConversation.title },
      ip_address: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
      user_agent: req.headers.get('user-agent') || undefined,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting conversation:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
