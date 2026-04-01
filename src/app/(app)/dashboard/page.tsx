import { createClient } from '@/lib/supabase/server'
import { DashboardPage } from '@/features/dashboard/components/dashboard-page'

export const metadata = { title: '대시보드 — ApplyNote' }

export default async function Page() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: profile } = user
    ? await supabase
        .from('profiles')
        .select('name, has_seen_dashboard_guide')
        .eq('id', user.id)
        .maybeSingle()
    : { data: null }

  const userName = profile?.name?.trim() || user?.email?.split('@')[0] || '사용자'

  return (
    <DashboardPage
      userName={userName}
      hasSeenDashboardGuide={profile?.has_seen_dashboard_guide ?? false}
    />
  )
}
