import { NextResponse } from 'next/server'
import { startOfWeek } from 'date-fns'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } },
      { status: 401 },
    )
  }

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 }).toISOString()

  const [{ data: overview }, { count: newApplicationsThisWeek, error: countError }] = await Promise.all([
    supabase
      .from('dashboard_overview_view')
      .select('active_applications, this_week_events_count, result_followup_needed_count')
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('applications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', weekStart),
  ])

  if (countError) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: countError.message } },
      { status: 500 },
    )
  }

  return NextResponse.json({
    success: true,
    data: {
      activeApplications: overview?.active_applications ?? 0,
      newApplicationsThisWeek: newApplicationsThisWeek ?? 0,
      thisWeekEventsCount: overview?.this_week_events_count ?? 0,
      resultFollowupNeededCount: overview?.result_followup_needed_count ?? 0,
    },
  })
}
