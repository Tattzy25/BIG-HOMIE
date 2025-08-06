import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isProtectedRoute = createRouteMatcher([
  '/api/chat(.*)',
  '/api/generate(.*)',
  '/api/sandbox(.*)',
])

// Configure authorized parties for enhanced security
const getAuthorizedParties = () => {
  const parties = ['http://localhost:3000', 'https://localhost:3000']
  
  // Add production domain if configured
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    parties.push(`https://${process.env.NEXT_PUBLIC_SITE_URL}`)
  }
  
  return parties
}

export default clerkMiddleware((auth, req) => {
  if (isProtectedRoute(req)) auth().protect()
}, {
  authorizedParties: getAuthorizedParties()
})

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
}
