import { createClient } from '@/lib/supabase/server'
import { SettingsPage } from '@/features/settings/components/settings-page'

export const metadata = { title: '설정 — ApplyNote' }

export default async function Page() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: profile } = user
    ? await supabase
        .from('profiles')
        .select('name, email, has_seen_dashboard_guide')
        .eq('id', user.id)
        .maybeSingle()
    : { data: null }

  const email = profile?.email ?? user?.email ?? ''
  const initialName = profile?.name?.trim() || email.split('@')[0] || '사용자'

  return (
    <SettingsPage
      initialName={initialName}
      email={email}
      authProvider="google"
      hasSeenDashboardGuide={profile?.has_seen_dashboard_guide ?? false}
    />
  )
}
