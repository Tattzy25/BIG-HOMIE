import { Duration } from '@/lib/duration'
import { getModelClient } from '@/lib/models'
import { LLMModel, LLMModelConfig } from '@/lib/models'
import { toPrompt } from '@/lib/prompt'
import ratelimit from '@/lib/ratelimit'
import { fragmentSchema as schema } from '@/lib/schema'
import { Templates } from '@/lib/templates'
import { streamObject, CoreMessage } from 'ai'
import type { LanguageModel } from 'ai'

export const maxDuration = 60

const rateLimitMaxRequests = process.env.RATE_LIMIT_MAX_REQUESTS
  ? parseInt(process.env.RATE_LIMIT_MAX_REQUESTS)
  : 10
const ratelimitWindow = process.env.RATE_LIMIT_WINDOW
  ? (process.env.RATE_LIMIT_WINDOW as Duration)
  : '1d'

export async function POST(req: Request) {
  try {
    // Simplified version without database dependencies for now
    let user = null
    try {
      const { getCurrentUser } = await import('@/lib/auth-server')
      user = await getCurrentUser()
    } catch (error) {
      console.warn('Could not get current user, proceeding without authentication:', error)
    }
    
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

    const { model: modelNameString, apiKey: modelApiKey, ...modelParams } = config
    const modelClient = getModelClient(model, config)

    const stream = await streamObject({
      model: modelClient as LanguageModel,
      schema,
      system: toPrompt(template),
      messages,
      maxRetries: 0, // do not retry on errors
      ...modelParams,
    })

    return stream.toTextStreamResponse()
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

    // Log the error for debugging purposes
    console.error('Error in /api/chat:', error)

    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred'

    return new Response(
      JSON.stringify({
        error: 'An unexpected error has occurred.',
        details: errorMessage,
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      },
    )
  }
}
