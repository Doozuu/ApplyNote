import { AppSidebar } from './app-sidebar'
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
    <div className="flex h-screen overflow-hidden bg-[var(--color-surface)]">
      <AppSidebar
        userName={profileName}
        userEmail={profileEmail}
      />
      <main className="flex min-w-0 flex-1 flex-col overflow-auto">
        {children}
      </main>
    </div>
  )
}
