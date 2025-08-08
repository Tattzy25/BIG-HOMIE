import { StackHandler } from '@stackframe/stack';
import { stackServerApp } from "@/stack";
import { ErrorBoundary } from '@/components/error-boundary';
import { Suspense } from 'react';
import { LoaderIcon } from 'lucide-react';

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <LoaderIcon className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
        <p className="text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}

function AuthErrorFallback({ error, retry }: { error?: Error; retry: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="max-w-md w-full mx-4 text-center">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Authentication Error
          </h1>
          <p className="text-muted-foreground">
            There was a problem with the authentication process. Please try again.
          </p>
        </div>
        
        <div className="space-y-4">
          <button 
            onClick={retry}
            className="w-full px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            Try Again
          </button>
          
          <button 
            onClick={() => window.location.href = '/'}
            className="w-full px-4 py-2 border border-border rounded-lg hover:bg-accent transition-colors"
          >
            Go Home
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Handler(props: { params: any, searchParams: any }) {
  return (
    <ErrorBoundary fallback={AuthErrorFallback}>
      <Suspense fallback={<LoadingFallback />}>
        <StackHandler
          app={stackServerApp}
          routeProps={props}
          fullPage={true}
        />
      </Suspense>
    </ErrorBoundary>
  );
}
