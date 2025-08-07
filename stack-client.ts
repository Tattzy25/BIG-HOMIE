import { StackClientApp } from "@stackframe/stack";

// Production-ready Stack Client configuration
const getStackClientConfig = () => {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://codehomie.chat';
  const isDev = process.env.NODE_ENV === 'development';
  
  // Validate required environment variables in production
  if (!isDev && !process.env.NEXT_PUBLIC_SITE_URL) {
    console.warn('⚠️ NEXT_PUBLIC_SITE_URL not set, using default. This may cause CORS issues.');
  }

  const allowedOrigins = [
    siteUrl,
    ...(isDev ? [
      'http://localhost:3000',
      'https://localhost:3000',
    ] : []),
    ...(process.env.ADDITIONAL_ALLOWED_ORIGINS?.split(',').map(origin => origin.trim()).filter(Boolean) || []),
  ].filter(Boolean);

  return {
    tokenStore: "nextjs-cookie" as const,
    urls: {
      signIn: "/sign-in",
      signUp: "/sign-up",
      afterSignIn: "/protected",
      afterSignUp: "/protected",
      oauthCallback: "/handler/stack/callback",
    },
    allowedOrigins,
  };
};

export const stackClientApp = new StackClientApp(getStackClientConfig());