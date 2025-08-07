import { NextRequest, NextResponse } from 'next/server';
import { Webhook } from 'svix';
import { syncUserWithDatabase } from '@/lib/user-sync';

const webhookSecret = process.env.STACK_WEBHOOK_SECRET || '';

export async function POST(request: NextRequest) {
  try {
    // Get the webhook payload and headers
    const payload = await request.text();
    const headers = {
      'svix-id': request.headers.get('svix-id') || '',
      'svix-timestamp': request.headers.get('svix-timestamp') || '',
      'svix-signature': request.headers.get('svix-signature') || '',
    };

    // Verify webhook signature
    const wh = new Webhook(webhookSecret);
    const evt = wh.verify(payload, headers) as any;
    
    const { type: event, data } = evt;

    switch (event) {
      case 'user.created':
        // Handle new user creation
        await syncUserWithDatabase(data);
        break;
      
      case 'user.updated':
        // Handle user updates
        await syncUserWithDatabase(data);
        break;
      
      case 'user.deleted':
        // Handle user deletion - cleanup user data from database
        try {
          const { userId } = data;
          // Implement user cleanup logic here
          console.log(`User deleted: ${userId}`);
          // Add actual cleanup logic based on your database schema
        } catch (error) {
          console.error('Error handling user deletion:', error);
        }
        break;
      
      case 'team.created':
        // Handle team creation
        break;
      
      case 'team.updated':
        // Handle team updates
        break;
      
      case 'team.deleted':
        // Handle team deletion
        break;
      
      default:
        // Log unhandled webhook events in development only
    if (process.env.NODE_ENV === 'development') {
      console.log('Unhandled webhook event:', event);
    }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}