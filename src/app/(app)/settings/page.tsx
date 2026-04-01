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
        .select('name, email, target_roles, target_industries, has_seen_dashboard_guide')
        .eq('id', user.id)
        .maybeSingle()
    : { data: null }

  const email = profile?.email ?? user?.email ?? ''
  const initialName = profile?.name?.trim() || email.split('@')[0] || '사용자'
  const authProvider =
    user?.app_metadata?.provider === 'google'
      ? 'google'
      : 'email_link'

  return (
    <SettingsPage
      initialName={initialName}
      email={email}
      authProvider={authProvider}
      targetRoles={profile?.target_roles ?? []}
      targetIndustries={profile?.target_industries ?? []}
      hasSeenDashboardGuide={profile?.has_seen_dashboard_guide ?? false}
    />
  )
}
