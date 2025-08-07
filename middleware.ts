import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { stackServerApp } from './stack';

const protectedRoutes = [
  '/api/chat',
  '/api/generate',
  '/api/sandbox',
  '/protected',
];

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  
  // Check if the current path is protected
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname.startsWith(route)
  )

  if (isProtectedRoute) {
    try {
      const user = await stackServerApp.getUser();
      
      if (!user) {
        // Return 401 Unauthorized for API routes
        if (pathname.startsWith('/api/')) {
          return NextResponse.json(
            { error: 'Authentication required' },
            { status: 401 }
          )
        }
        
        // Redirect to sign-in for non-API routes
        const signInUrl = new URL('/handler/sign-in', request.url)
        signInUrl.searchParams.set('redirect_url', pathname)
        return NextResponse.redirect(signInUrl)
      }
    } catch (error) {
      console.error('Middleware authentication error:', error);
      
      // Return 500 for API routes when there's an auth system error
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { error: 'Authentication system error' },
          { status: 500 }
        )
      }
      
      // Redirect to sign-in for non-API routes
      const signInUrl = new URL('/handler/sign-in', request.url)
      signInUrl.searchParams.set('redirect_url', pathname)
      return NextResponse.redirect(signInUrl)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
}
