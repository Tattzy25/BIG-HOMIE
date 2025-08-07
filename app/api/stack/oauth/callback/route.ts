import { NextRequest } from 'next/server';
import { stackServerApp } from '@/stack';

export async function GET(request: NextRequest) {
  try {
    return await stackServerApp.handleOAuthCallback(request);
  } catch (error) {
    console.error('OAuth callback error:', error);
    return new Response('OAuth callback failed', { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    return await stackServerApp.handleOAuthCallback(request);
  } catch (error) {
    console.error('OAuth callback error:', error);
    return new Response('OAuth callback failed', { status: 500 });
  }
}
