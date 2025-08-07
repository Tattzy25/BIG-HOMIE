import Logo from './logo'
import { validateEmail } from '@/app/actions/validate-email'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { VisuallyHidden } from '@radix-ui/react-visually-hidden'
import { useUser, useStackApp } from '@stackframe/stack'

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
        <iframe 
          src="/handler/sign-in" 
          className="w-full h-[400px] border-none"
          title="Sign In"
        />
      </DialogContent>
    </Dialog>
  )
}
