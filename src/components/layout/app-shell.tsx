import { AppShellClient } from './app-shell-client'
import { createClient } from '@/lib/supabase/server'

export async function AppShell({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  let profileName: string | null = null
  let profileEmail: string | null = user?.email ?? null

  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('name, email')
      .eq('id', user.id)
      .maybeSingle()

    profileName = profile?.name ?? null
    profileEmail = profile?.email ?? user.email ?? null
  }

  return (
    <AppShellClient userName={profileName} userEmail={profileEmail}>
      {children}
    </AppShellClient>
  )
}
