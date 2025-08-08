import { NextRequest, NextResponse } from 'next/server';
import { stackServerApp } from '@/stack';

export async function GET(request: NextRequest) {
  try {
    // Get the current Stack Auth configuration
    const currentUrl = new URL(request.url);
    const isDev = process.env.NODE_ENV === 'development';
    
    const config = {
      projectId: process.env.STACK_PROJECT_ID,
      publishableClientKey: process.env.STACK_PUBLISHABLE_CLIENT_KEY,
      serverUrl: process.env.STACK_SERVER_URL,
      urls: {
        signIn: new URL('/sign-in', currentUrl.origin).toString(),
        signUp: new URL('/sign-up', currentUrl.origin).toString(),
        oauthCallback: new URL('/handler/oauth/callback', currentUrl.origin).toString(),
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
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(config);
  } catch (error) {
    console.error('Stack Auth config error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve Stack Auth configuration' },
      { status: 500 }
    );
  }
}
