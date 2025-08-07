import { StackHandler } from '@stackframe/stack'
import { stackServerApp } from '@/stack'

export default function Page(props: { params: any, searchParams: any }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-md">
        <StackHandler 
          app={stackServerApp}
          routeProps={props}
          fullPage={true}
        />
      </div>
    </div>
  )
}
