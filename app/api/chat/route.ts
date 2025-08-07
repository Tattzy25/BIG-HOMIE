import { Duration } from '@/lib/duration'
import { getModelClient } from '@/lib/models'
import { LLMModel, LLMModelConfig } from '@/lib/models'
import { toPrompt } from '@/lib/prompt'
import ratelimit from '@/lib/ratelimit'
import { fragmentSchema as schema } from '@/lib/schema'
import { Templates } from '@/lib/templates'
import { streamObject, CoreMessage } from 'ai'
import type { LanguageModel } from 'ai'
import { getCurrentUser } from '@/lib/auth-server'
import { conversationQueries, auditLogQueries } from '@/lib/db-queries'
import { BillingService } from '@/lib/billing-service'

export const maxDuration = 60

const rateLimitMaxRequests = process.env.RATE_LIMIT_MAX_REQUESTS
  ? parseInt(process.env.RATE_LIMIT_MAX_REQUESTS)
  : 10
const ratelimitWindow = process.env.RATE_LIMIT_WINDOW
  ? (process.env.RATE_LIMIT_WINDOW as Duration)
  : '1d'

export async function POST(req: Request) {
  try {
    // Get current user for authentication and billing
    const user = await getCurrentUser()
    
    const {
      messages,
      userID,
      teamID,
      template,
      model,
      config,
      conversationId,
      saveToConversation = true,
    }: {
      messages: CoreMessage[]
      userID: string | undefined
      teamID: string | undefined
      template: Templates
      model: LLMModel
      config: LLMModelConfig
      conversationId?: string
      saveToConversation?: boolean
    } = await req.json()

    // Use authenticated user ID if available, fallback to provided userID
    const effectiveUserID = user?.user_id || userID
    const effectiveTeamID = teamID

    // Enhanced rate limiting - different limits for authenticated vs anonymous users
    const rateLimitKey = user?.user_id || req.headers.get('x-forwarded-for')
    const limit = !config.apiKey && rateLimitKey
      ? await ratelimit(
          rateLimitKey,
          rateLimitMaxRequests,
          ratelimitWindow,
        )
      : false

    if (limit) {
      return new Response('You have reached your request limit for the day.', {
        status: 429,
        headers: {
          'X-RateLimit-Limit': limit.amount.toString(),
          'X-RateLimit-Remaining': limit.remaining.toString(),
          'X-RateLimit-Reset': limit.reset.toString(),
        },
      })
    }

    // Check billing limits for authenticated users
    if (user && !config.apiKey) {
      const canUseAI = await BillingService.canPerformAction(
        user.user_id,
        effectiveTeamID || null,
        'ai_tokens',
        1000 // Estimate tokens for this request
      )

      if (!canUseAI.allowed) {
        return new Response(
          canUseAI.reason || 'AI token limit exceeded. Please upgrade your plan or use your own API key.',
          { status: 403 }
        )
      }
    }

    // Validate conversation access if conversationId is provided
    let conversation = null
    if (conversationId && user) {
      conversation = await conversationQueries.getById(conversationId)
      if (!conversation) {
        return new Response('Conversation not found', { status: 404 })
      }
      
      // Check if user has access to this conversation
      if (conversation.user_id !== user.user_id) {
        // TODO: Add team permission check
        return new Response('Access denied to conversation', { status: 403 })
      }
    }

    const { model: modelNameString, apiKey: modelApiKey, ...modelParams } = config
    const modelClient = getModelClient(model, config)

    // Save user message to conversation if requested
    if (saveToConversation && conversationId && user && messages.length > 0) {
      const lastMessage = messages[messages.length - 1]
      if (lastMessage.role === 'user') {
        await conversationQueries.addMessage({
          conversation_id: conversationId,
          role: 'user',
          content: Array.isArray(lastMessage.content) 
            ? lastMessage.content 
            : [{ type: 'text', text: lastMessage.content as string }],
          metadata: { model, template }
        })
      }
    }

    const stream = await streamObject({
      model: modelClient as LanguageModel,
      schema,
      system: toPrompt(template),
      messages,
      maxRetries: 0, // do not retry on errors
      ...modelParams,
    })

    // Create a transform stream to intercept the response and save it
    let assistantResponse = ''
    let fragmentObject: any = null

    const transformStream = new TransformStream({
      transform(chunk, controller) {
        // Parse the chunk to extract the response
        const chunkStr = new TextDecoder().decode(chunk)
        assistantResponse += chunkStr
        
        // Try to extract the object from the response
        try {
          const lines = chunkStr.split('\n')
          for (const line of lines) {
            if (line.startsWith('0:')) {
              const jsonStr = line.substring(2)
              const parsed = JSON.parse(jsonStr)
              if (parsed.object) {
                fragmentObject = parsed.object
              }
            }
          }
        } catch (e) {
          // Ignore parsing errors
        }
        
        controller.enqueue(chunk)
      },
      flush: async () => {
        // Save assistant response to conversation after streaming is complete
        if (saveToConversation && conversationId && user && assistantResponse) {
          try {
            await conversationQueries.addMessage({
              conversation_id: conversationId,
              role: 'assistant',
              content: [{ type: 'text', text: assistantResponse }],
              metadata: { 
                model, 
                template,
                fragment: fragmentObject,
                responseLength: assistantResponse.length
              }
            })

            // Record AI token usage for billing
            if (!config.apiKey) {
              const estimatedTokens = Math.ceil(assistantResponse.length / 4) // Rough estimate
              await BillingService.recordUsage(
                user.user_id,
                effectiveTeamID || null,
                'ai_tokens',
                estimatedTokens,
                { conversationId, model, template }
              )
            }

            // Audit log
            await auditLogQueries.create({
              user_id: user.user_id,
              team_id: effectiveTeamID || undefined,
              action: 'chat.generate',
              resource_type: 'conversation',
              resource_id: conversationId,
              metadata: { 
                model, 
                template, 
                messageCount: messages.length,
                responseLength: assistantResponse.length,
                hasFragment: !!fragmentObject
              },
              ip_address: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
              user_agent: req.headers.get('user-agent') || undefined,
            })
          } catch (error) {
            console.error('Error saving conversation message:', error)
            // Don't fail the request if saving fails
          }
        }
      }
    })

    const response = stream.toTextStreamResponse()
    
    // If we need to save to conversation, pipe through transform stream
    if (saveToConversation && conversationId && user) {
      return new Response(
        response.body?.pipeThrough(transformStream),
        {
          headers: response.headers,
          status: response.status,
        }
      )
    }

    return response
  } catch (error: any) {
    const isRateLimitError =
      error && (error.statusCode === 429 || error.message.includes('limit'))
    const isOverloadedError =
      error && (error.statusCode === 529 || error.statusCode === 503)
    const isAccessDeniedError =
      error && (error.statusCode === 403 || error.statusCode === 401)

    if (isRateLimitError) {
      return new Response(
        'The provider is currently unavailable due to request limit. Try using your own API key.',
        {
          status: 429,
        },
      )
    }

    if (isOverloadedError) {
      return new Response(
        'The provider is currently unavailable. Please try again later.',
        {
          status: 529,
        },
      )
    }

    if (isAccessDeniedError) {
      return new Response(
        'Access denied. Please make sure your API key is valid.',
        {
          status: 403,
        },
      )
    }

    // Log error for debugging in development only
    if (process.env.NODE_ENV === 'development') {
      console.error('Error:', error)
    }

    return new Response(
      'An unexpected error has occurred. Please try again later.',
      {
        status: 500,
      },
    )
  }
}
