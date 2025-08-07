import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth-server'
import { conversationQueries, auditLogQueries } from '@/lib/db-queries'
import ratelimit from '@/lib/ratelimit'
import { Duration } from '@/lib/duration'

export const maxDuration = 30

const rateLimitMaxRequests = process.env.RATE_LIMIT_MAX_REQUESTS
  ? parseInt(process.env.RATE_LIMIT_MAX_REQUESTS)
  : 200
const ratelimitWindow = process.env.RATE_LIMIT_WINDOW
  ? (process.env.RATE_LIMIT_WINDOW as Duration)
  : '1h'

// GET /api/chat/conversations/[id]/messages - Get messages for a conversation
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

    // Get conversation and check permissions
    const conversation = await conversationQueries.getById(conversationId)
    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      )
    }

    // Check permissions
    if (conversation.user_id !== user.user_id) {
      // TODO: Add team permission check
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Get query parameters
    const { searchParams } = new URL(req.url)
    const limit_param = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Validate limit
    const validLimit = Math.min(Math.max(limit_param, 1), 100)

    // Get messages
    const messages = await conversationQueries.getMessages(
      conversationId,
      validLimit,
      offset
    )

    // Audit log
    await auditLogQueries.create({
      user_id: user.user_id,
      team_id: conversation.team_id || undefined,
      action: 'conversation.messages.list',
      resource_type: 'conversation',
      resource_id: conversationId,
      metadata: { messageCount: messages.length, limit: validLimit, offset },
      ip_address: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
      user_agent: req.headers.get('user-agent') || undefined,
    })

    return NextResponse.json({
      messages,
      pagination: {
        limit: validLimit,
        offset,
        hasMore: messages.length === validLimit,
      },
    })
  } catch (error) {
    console.error('Error fetching messages:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/chat/conversations/[id]/messages - Add message to conversation
export async function POST(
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

    // Get conversation and check permissions
    const conversation = await conversationQueries.getById(conversationId)
    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      )
    }

    // Check permissions
    if (conversation.user_id !== user.user_id) {
      // TODO: Add team permission check
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Parse request body
    const body = await req.json()
    const { role, content, metadata } = body

    // Validate required fields
    if (!role || !['user', 'assistant'].includes(role)) {
      return NextResponse.json(
        { error: 'Role must be either "user" or "assistant"' },
        { status: 400 }
      )
    }

    if (!content || !Array.isArray(content)) {
      return NextResponse.json(
        { error: 'Content must be an array of message content objects' },
        { status: 400 }
      )
    }

    // Validate content structure
    for (const item of content) {
      if (!item.type || typeof item.type !== 'string') {
        return NextResponse.json(
          { error: 'Each content item must have a type' },
          { status: 400 }
        )
      }
      
      if (item.type === 'text' && (!item.text || typeof item.text !== 'string')) {
        return NextResponse.json(
          { error: 'Text content items must have a text property' },
          { status: 400 }
        )
      }
      
      if (item.type === 'image' && (!item.image || typeof item.image !== 'string')) {
        return NextResponse.json(
          { error: 'Image content items must have an image property' },
          { status: 400 }
        )
      }
    }

    // Add message to conversation
    const message = await conversationQueries.addMessage({
      conversation_id: conversationId,
      role: role as 'user' | 'assistant',
      content,
      metadata: metadata || {},
    })

    // Audit log
    await auditLogQueries.create({
      user_id: user.user_id,
      team_id: conversation.team_id || undefined,
      action: 'conversation.message.create',
      resource_type: 'conversation_message',
      resource_id: message.id,
      metadata: { 
        conversationId, 
        role, 
        contentLength: JSON.stringify(content).length 
      },
      ip_address: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
      user_agent: req.headers.get('user-agent') || undefined,
    })

    return NextResponse.json(message, { status: 201 })
  } catch (error) {
    console.error('Error creating message:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
