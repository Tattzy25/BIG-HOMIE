import { StackServerApp } from "@stackframe/stack";

// Production-ready Stack Server configuration
const getStackConfig = () => {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3003';
  const isDev = process.env.NODE_ENV === 'development';
  const isProduction = process.env.NODE_ENV === 'production';
  
  // Check for required Stack Auth environment variables
  const stackProjectId = process.env.STACK_PROJECT_ID || process.env.NEXT_PUBLIC_STACK_PROJECT_ID;
  const stackSecretKey = process.env.STACK_SECRET_SERVER_KEY;
  const stackPublishableKey = process.env.STACK_PUBLISHABLE_CLIENT_KEY || process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY;
  
  if (!stackProjectId || !stackSecretKey || !stackPublishableKey) {
    console.warn('Stack Auth environment variables are not configured. Please set STACK_PROJECT_ID, STACK_SECRET_SERVER_KEY, and STACK_PUBLISHABLE_CLIENT_KEY in your .env file.');
  }

  // Only include localhost origins in development
  const allowedOrigins = [
    siteUrl,
    ...(isDev ? [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3002',
      'http://localhost:3003',
      'http://localhost:3004',
      'http://localhost:3005',
      'http://localhost:3006',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001',
      'http://127.0.0.1:3002',
      'http://127.0.0.1:3003',
      'http://127.0.0.1:3004',
      'http://127.0.0.1:3005',
      'http://127.0.0.1:3006',
    ] : []),
    ...(process.env.ADDITIONAL_ALLOWED_ORIGINS?.split(',').map(origin => origin.trim()).filter(Boolean) || []),
  ].filter(Boolean);

  return {
    projectId: stackProjectId || 'demo-project',
    publishableClientKey: stackPublishableKey || 'demo-key',
    secretServerKey: stackSecretKey || 'demo-secret',
    tokenStore: "nextjs-cookie" as const,
    urls: {
      signIn: "/handler/sign-in",
      signUp: "/handler/sign-up",
      afterSignIn: "/",
      afterSignUp: "/",
      oauthCallback: "/handler/oauth/callback",
    },
    allowedOrigins,
  };
};

export const stackServerApp = new StackServerApp(getStackConfig());
