import { NextRequest, NextResponse } from 'next/server';
import { stackServerApp } from '@/stack';

export async function GET(request: NextRequest) {
  try {
    // Get the current Stack Auth configuration
    const config = {
      projectId: process.env.STACK_PROJECT_ID,
      publishableClientKey: process.env.STACK_PUBLISHABLE_CLIENT_KEY,
      serverUrl: process.env.STACK_SERVER_URL,
      urls: {
        signIn: new URL('/sign-in', request.url).toString(),
        signUp: new URL('/sign-up', request.url).toString(),
        oauthCallback: new URL('/handler/stack/callback', request.url).toString(),
        webhook: new URL('/api/stack/webhook', request.url).toString(),
      },
      trustedOrigins: [
        request.headers.get('origin') || new URL(request.url).origin,
        process.env.NEXT_PUBLIC_SITE_URL || 'https://codehomie.chat',
    ...(process.env.NODE_ENV === 'development' ? [
      'http://localhost:3000',
      'https://localhost:3000',
    ] : []),
        ...(process.env.ADDITIONAL_ALLOWED_ORIGINS?.split(',') || []),
      ].filter(Boolean),
    };

    return NextResponse.json(config);
  } catch (error) {
    console.error('Config endpoint error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}