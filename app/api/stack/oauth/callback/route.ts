import { NextRequest } from 'next/server';
import { stackServerApp } from '@/stack';

export async function GET(request: NextRequest) {
  try {
    return await stackServerApp.callOAuthCallback();
  } catch (error) {
    console.error('OAuth callback error:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}
