import { NextRequest, NextResponse } from 'next/server';
import { stackServerApp } from '@/stack';

export async function GET(request: NextRequest) {
  try {
    // Verify Stack Auth is properly configured
    const isConfigured = !!process.env.STACK_PROJECT_ID && !!process.env.STACK_PUBLISHABLE_CLIENT_KEY;
    
    // Check if we can create a valid Stack Auth instance
    const stackInstance = stackServerApp;
    
    // Get the current request URL for validation
    const currentUrl = new URL(request.url);
    
    const healthCheck = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      configuration: {
        hasProjectId: !!process.env.STACK_PROJECT_ID,
        hasClientKey: !!process.env.STACK_PUBLISHABLE_CLIENT_KEY,
        hasServerUrl: !!process.env.STACK_SERVER_URL,
        isFullyConfigured: isConfigured,
      },
      endpoints: {
        oauthCallback: `${currentUrl.origin}/handler/stack/callback`,
        webhook: `${currentUrl.origin}/api/stack/webhook`,
        config: `${currentUrl.origin}/api/stack/config`,
      },
      trustedUrls: [
        currentUrl.origin,
        process.env.NEXT_PUBLIC_SITE_URL || 'https://codehomie.chat',
    ...(process.env.NODE_ENV === 'development' ? [
      'http://localhost:3000',
      'https://localhost:3000',
    ] : []),
        ...(process.env.ADDITIONAL_ALLOWED_ORIGINS?.split(',') || []),
      ].filter(Boolean),
    };

    return NextResponse.json(healthCheck);
  } catch (error) {
    console.error('Health check error:', error);
    return NextResponse.json({
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    }, { status: 500 });
  }
}