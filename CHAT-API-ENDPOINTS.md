# Chat API Endpoints Documentation

This document describes the production-ready chat API endpoints for the fragments application.

## Overview

The chat API provides comprehensive conversation management with the following features:

- **Authentication**: All endpoints require user authentication via Stack Auth
- **Rate Limiting**: Configurable rate limits per user/IP
- **Billing Integration**: Usage tracking and quota enforcement
- **Audit Logging**: Complete audit trail of all actions
- **Error Handling**: Comprehensive error responses with proper HTTP status codes
- **Validation**: Input validation and sanitization
- **Permissions**: User-based access control with team support (coming soon)

## Base URL

All endpoints are prefixed with `/api/chat`

## Authentication

All endpoints require authentication. Include the user's session token in the request headers or cookies as configured by Stack Auth.

## Rate Limiting

Rate limits are enforced per user (authenticated) or per IP (anonymous). Default limits:
- Chat generation: 10 requests per day (configurable via `RATE_LIMIT_MAX_REQUESTS`)
- Other endpoints: 50-200 requests per hour
- Window: Configurable via `RATE_LIMIT_WINDOW`

Rate limit headers are included in responses:
- `X-RateLimit-Limit`: Maximum requests allowed
- `X-RateLimit-Remaining`: Requests remaining in current window
- `X-RateLimit-Reset`: Unix timestamp when window resets

## Endpoints

### 1. Chat Generation

**POST** `/api/chat`

Generate AI responses with optional conversation persistence.

#### Request Body
```json
{
  "messages": [
    {
      "role": "user",
      "content": "Create a React component"
    }
  ],
  "template": "nextjs-developer",
  "model": "gpt-4",
  "config": {
    "temperature": 0.7,
    "apiKey": "optional-user-api-key"
  },
  "conversationId": "uuid-optional",
  "saveToConversation": true,
  "userID": "optional-fallback-user-id",
  "teamID": "optional-team-id"
}
```

#### Response
Streaming response with generated content and fragments.

#### Features
- Automatic message saving to conversations
- Billing/usage tracking
- BYOK (Bring Your Own Key) support
- Comprehensive error handling

---

### 2. List Conversations

**GET** `/api/chat/conversations`

Retrieve user's conversations with pagination.

#### Query Parameters
- `limit` (optional): Number of conversations to return (1-100, default: 20)
- `offset` (optional): Number of conversations to skip (default: 0)
- `team_id` (optional): Filter by team ID

#### Response
```json
{
  "conversations": [
    {
      "conversation": {
        "id": "uuid",
        "user_id": "uuid",
        "team_id": "uuid",
        "title": "My Chat",
        "template": "nextjs-developer",
        "metadata": {},
        "created_at": "2024-01-01T00:00:00Z",
        "updated_at": "2024-01-01T00:00:00Z"
      },
      "user": {
        "id": "uuid",
        "first_name": "John",
        "last_name": "Doe",
        "full_name": "John Doe",
        "avatar_url": "https://..."
      }
    }
  ],
  "pagination": {
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

---

### 3. Create Conversation

**POST** `/api/chat/conversations`

Create a new conversation.

#### Request Body
```json
{
  "title": "My New Chat",
  "team_id": "uuid-optional",
  "template": "nextjs-developer",
  "metadata": {}
}
```

#### Response
```json
{
  "id": "uuid",
  "user_id": "uuid",
  "team_id": "uuid",
  "title": "My New Chat",
  "template": "nextjs-developer",
  "metadata": {},
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:00:00Z"
}
```

#### Validation
- Title: Required, 1-255 characters
- Template: Optional, defaults to "nextjs-developer"
- Billing limits enforced

---

### 4. Get Conversation

**GET** `/api/chat/conversations/{id}`

Retrieve a specific conversation with its messages.

#### Query Parameters
- `limit` (optional): Number of messages to return (1-100, default: 50)
- `offset` (optional): Number of messages to skip (default: 0)

#### Response
```json
{
  "conversation": {
    "id": "uuid",
    "user_id": "uuid",
    "team_id": "uuid",
    "title": "My Chat",
    "template": "nextjs-developer",
    "metadata": {},
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  },
  "messages": [
    {
      "id": "uuid",
      "conversation_id": "uuid",
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": "Hello"
        }
      ],
      "metadata": {},
      "created_at": "2024-01-01T00:00:00Z"
    }
  ],
  "pagination": {
    "limit": 50,
    "offset": 0,
    "hasMore": false
  }
}
```

---

### 5. Update Conversation

**PUT** `/api/chat/conversations/{id}`

Update conversation details.

#### Request Body
```json
{
  "title": "Updated Title",
  "metadata": {
    "custom": "data"
  }
}
```

#### Response
Updated conversation object.

#### Validation
- Title: Optional, 1-255 characters if provided
- Only conversation owner can update

---

### 6. Delete Conversation

**DELETE** `/api/chat/conversations/{id}`

Delete a conversation and all its messages.

#### Response
```json
{
  "success": true
}
```

#### Notes
- Cascading delete removes all messages
- Only conversation owner can delete
- Action is logged in audit trail

---

### 7. List Messages

**GET** `/api/chat/conversations/{id}/messages`

Retrieve messages for a specific conversation.

#### Query Parameters
- `limit` (optional): Number of messages to return (1-100, default: 50)
- `offset` (optional): Number of messages to skip (default: 0)

#### Response
```json
{
  "messages": [
    {
      "id": "uuid",
      "conversation_id": "uuid",
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": "Hello"
        }
      ],
      "metadata": {},
      "created_at": "2024-01-01T00:00:00Z"
    }
  ],
  "pagination": {
    "limit": 50,
    "offset": 0,
    "hasMore": false
  }
}
```

---

### 8. Add Message

**POST** `/api/chat/conversations/{id}/messages`

Add a message to a conversation.

#### Request Body
```json
{
  "role": "user",
  "content": [
    {
      "type": "text",
      "text": "Hello, how are you?"
    }
  ],
  "metadata": {
    "source": "manual"
  }
}
```

#### Response
Created message object.

#### Validation
- Role: Must be "user" or "assistant"
- Content: Must be array of content objects
- Content types: "text" (requires `text` property), "image" (requires `image` property)

---

## Error Responses

All endpoints return consistent error responses:

```json
{
  "error": "Error message description"
}
```

### HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (authentication required)
- `403` - Forbidden (insufficient permissions or quota exceeded)
- `404` - Not Found
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error

### Common Error Messages

- `"Unauthorized"` - User not authenticated
- `"Rate limit exceeded"` - Too many requests
- `"Conversation not found"` - Invalid conversation ID
- `"Access denied"` - User doesn't have permission
- `"Conversation limit exceeded"` - Billing quota reached
- `"AI token limit exceeded"` - AI usage quota reached
- `"Title is required"` - Missing required field
- `"Title must be less than 255 characters"` - Validation error

---

## Billing Integration

The API integrates with the billing system to track usage:

### Tracked Resources
- `conversations`: Number of conversations created
- `ai_tokens`: Estimated AI tokens used
- `executions`: Fragment executions (future)
- `storage`: Storage usage (future)

### Billing Plans
- **Free Homie**: 5 conversations, 10K AI tokens
- **Lil Homie**: 20 conversations, 30K AI tokens  
- **Big Homie**: Unlimited conversations, 150K AI tokens

### BYOK Support
Users can provide their own API keys to bypass AI token limits.

---

## Audit Logging

All actions are logged with:
- User ID and team ID
- Action type (e.g., "conversation.create", "chat.generate")
- Resource type and ID
- Metadata (request details)
- IP address and user agent
- Timestamp

---

## Security Features

- **Input Validation**: All inputs are validated and sanitized
- **SQL Injection Protection**: Using parameterized queries
- **Rate Limiting**: Prevents abuse
- **Authentication**: Required for all endpoints
- **Authorization**: User-based access control
- **Audit Trail**: Complete logging of all actions
- **Error Handling**: No sensitive information in error messages

---

## Environment Variables

Configure the API behavior with these environment variables:

```env
# Rate limiting
RATE_LIMIT_MAX_REQUESTS=10
RATE_LIMIT_WINDOW=1d

# Database
DATABASE_URL=postgresql://...

# Redis (for rate limiting)
KV_REST_API_URL=https://...
KV_REST_API_TOKEN=...

# Development
NODE_ENV=production
```

---

## Usage Examples

### Create and Use a Conversation

```javascript
// 1. Create conversation
const conversation = await fetch('/api/chat/conversations', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    title: 'My React Project',
    template: 'nextjs-developer'
  })
}).then(r => r.json())

// 2. Generate response
const response = await fetch('/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    messages: [{ role: 'user', content: 'Create a button component' }],
    conversationId: conversation.id,
    template: 'nextjs-developer',
    model: 'gpt-4',
    config: { temperature: 0.7 }
  })
})

// 3. Handle streaming response
const reader = response.body.getReader()
// ... process stream
```

### List User's Conversations

```javascript
const { conversations, pagination } = await fetch(
  '/api/chat/conversations?limit=10&offset=0'
).then(r => r.json())

console.log(`Found ${conversations.length} conversations`)
if (pagination.hasMore) {
  console.log('More conversations available')
}
```

This API provides a robust foundation for chat functionality with proper production-ready features including authentication, rate limiting, billing integration, and comprehensive error handling.
