import { StackHandler } from '@stackframe/stack'
import { stackServerApp } from '@/stack'

export default function Page() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-md">
        <StackHandler 
          app={stackServerApp}
          path="/sign-in"
          fullPage={true}
          appearance={{
            preset: "default",
            accentColor: "#0066cc",
            borderRadius: 8,
            elements: {
              container: "shadow-lg border",
              card: "bg-card text-card-foreground",
              button: "bg-primary text-primary-foreground hover:bg-primary/90",
              input: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
              link: "text-primary hover:text-primary/80"
            }
          }}
        />
      </div>
    </div>
  )
}