import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { VisuallyHidden } from '@radix-ui/react-visually-hidden'
import { SignIn } from '@stackframe/stack'

export function AuthDialog({
  open,
  onOpenChange,
  is_fragments_user
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  is_fragments_user: boolean
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <VisuallyHidden>
          <DialogTitle>Authentication</DialogTitle>
          <DialogDescription>
            Sign in or create an account to continue
          </DialogDescription>
        </VisuallyHidden>
        <div className="p-4">
          <SignIn 
            automaticRedirect={true}
            firstTab="password"
            extraInfo={
              <div className="text-xs text-muted-foreground mt-4 text-center">
                By signing in, you agree to our Terms of Service and Privacy Policy
              </div>
            }
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
