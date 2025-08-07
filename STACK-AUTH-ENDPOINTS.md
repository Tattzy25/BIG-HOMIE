# Stack Auth Endpoints Documentation

This document outlines the trusted endpoints created for Stack Auth integration in the application.

## Trusted URLs & Endpoints

### 1. OAuth Callback Endpoint
- **URL**: `/api/stack/oauth/callback`
- **Description**: Handles OAuth callbacks from Stack Auth after user authentication
- **Trusted**: ✅ This is a controlled endpoint within your application
- **Usage**: Configured automatically in Stack Auth settings
- **Methods**: GET, POST

### 2. Webhook Endpoint
- **URL**: `/api/stack/webhook`
- **Description**: Receives real-time events from Stack Auth (user creation, updates, deletions)
- **Trusted**: ✅ This is a controlled endpoint within your application
- **Usage**: Configure this URL in your Stack Auth dashboard webhook settings
- **Methods**: POST

### 3. Configuration Endpoint
- **URL**: `/api/stack/config`
- **Description**: Provides current Stack Auth configuration to the frontend
- **Trusted**: ✅ This is a controlled endpoint within your application
- **Usage**: Used by frontend to get trusted origins and configuration
- **Methods**: GET

### 4. Health Check Endpoint
- **URL**: `/api/stack/health`
- **Description**: Verifies Stack Auth integration is working correctly
- **Trusted**: ✅ This is a controlled endpoint within your application
- **Usage**: Monitor Stack Auth configuration and trusted URLs
- **Methods**: GET

## Configuration

### Environment Variables Required
```bash
STACK_PROJECT_ID=
STACK_PUBLISHABLE_CLIENT_KEY=
STACK_SECRET_SERVER_KEY=
NEXT_PUBLIC_SITE_URL=https://codehomie.chat
```

### Trusted Origins Configuration
The application automatically configures trusted origins based on environment:

- **Production**: Uses `https://codehomie.chat`
- **Development**: Allows `http://localhost:3000`, `https://localhost:3000`

### Stack Auth Dashboard Settings

1. **OAuth Callback URL**: Set to `https://codehomie.chat/api/stack/oauth/callback`
2. **Webhook URL**: Set to `https://codehomie.chat/api/stack/webhook`
3. **Allowed Origins**: Include your production domain and localhost for development

## Usage Examples

### Checking Health
```bash
curl http://localhost:3000/api/stack/health
```

### Getting Configuration
```bash
curl http://localhost:3000/api/stack/config
```

### Webhook Events Handled
- `user.created` - Sync new users to database
- `user.updated` - Update user information
- `user.deleted` - Handle user cleanup
- `team.created` - Handle team creation
- `team.updated` - Handle team updates
- `team.deleted` - Handle team deletion

## Security Notes

- All endpoints validate the request origin against trusted URLs
- Webhooks verify signatures from Stack Auth
- OAuth callbacks use secure token validation
- Configuration endpoint only exposes safe, non-sensitive information

## Testing

All endpoints include proper error handling and validation. The health check endpoint provides detailed information about the current configuration and trusted URLs status.