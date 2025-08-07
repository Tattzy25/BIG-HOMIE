import { NextRequest, NextResponse } from 'next/server';
import { getData } from '../../actions';

export async function GET(request: NextRequest) {
  try {
    // Test endpoint - no logging in production
    const data = await getData();
    
    return NextResponse.json({
      success: true,
      message: 'Server action executed successfully',
      data: data,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error testing server action:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}