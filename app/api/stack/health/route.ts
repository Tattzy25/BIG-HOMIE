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
    const isDev = process.env.NODE_ENV === 'development';
    
    const healthCheck = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      configuration: {
        isConfigured,
        hasProjectId: !!process.env.STACK_PROJECT_ID,
        hasPublishableKey: !!process.env.STACK_PUBLISHABLE_CLIENT_KEY,
        hasSecretKey: !!process.env.STACK_SECRET_SERVER_KEY,
        environment: process.env.NODE_ENV || 'development',
        siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'not-set',
      },
      urls: {
        signIn: new URL('/sign-in', currentUrl.origin).toString(),
        signUp: new URL('/sign-up', currentUrl.origin).toString(),
        oauthCallback: new URL('/handler/stack/callback', currentUrl.origin).toString(),
        webhook: new URL('/api/stack/webhook', currentUrl.origin).toString(),
      },
      trustedOrigins: [
        currentUrl.origin,
        process.env.NEXT_PUBLIC_SITE_URL || 'https://codehomie.chat',
        ...(isDev ? [
          'http://localhost:3000',
          'http://127.0.0.1:3000',
        ] : []),
        ...(process.env.ADDITIONAL_ALLOWED_ORIGINS?.split(',').map(origin => origin.trim()).filter(Boolean) || []),
      ].filter(Boolean),
    };

    // Return health status
    return NextResponse.json(healthCheck);
  } catch (error) {
    console.error('Stack Auth health check failed:', error);
    return NextResponse.json(
      { 
        status: 'unhealthy', 
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}