import Auth, { ViewType } from './clerk-auth'
import Logo from './logo'
import { validateEmail } from '@/app/actions/validate-email'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { VisuallyHidden } from '@radix-ui/react-visually-hidden'
import { useAuth, useUser, useClerk } from '@clerk/nextjs'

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
        <Auth
          providers={['github']}
          socialLayout="vertical"
          view="sign_in"
          redirectTo="/"
        />
      </DialogContent>
    </Dialog>
  )
}
