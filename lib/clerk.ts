import { useAuth, useUser, useClerk } from '@clerk/nextjs'

// Clerk auth client - replacing Supabase
export const clerkClient = {
  auth: {
    signOut: async () => {
      const { signOut } = useClerk()
      await signOut()
    },
    signInWithOAuth: async ({ provider }: { provider: string }) => {
      const { signIn } = useClerk()
      return await signIn?.authenticateWithRedirect({
        strategy: `oauth_${provider}`,
        redirectUrl: '/sso-callback',
        redirectUrlComplete: '/'
      })
    },
    signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
      const { signIn } = useClerk()
      return await signIn?.create({
        identifier: email,
        password
      })
    },
    signUp: async ({ email, password }: { email: string; password: string }) => {
      const { signUp } = useClerk()
      return await signUp?.create({
        emailAddress: email,
        password
      })
    },
    signInWithOtp: async ({ email }: { email: string }) => {
      const { signIn } = useClerk()
      return await signIn?.create({
        identifier: email,
        strategy: 'email_code'
      })
    },
    resetPasswordForEmail: async (email: string) => {
      // Clerk handles password reset differently
      const { signIn } = useClerk()
      return await signIn?.create({
        identifier: email,
        strategy: 'reset_password_email_code'
      })
    },
    updateUser: async ({ password }: { password: string }) => {
      const { user } = useUser()
      return await user?.update({
        password
      })
    }
  }
}

// For backward compatibility with existing code
export const supabase = clerkClient