import { NextResponse } from 'next/server'
import { addDays, endOfWeek, startOfWeek } from 'date-fns'
import { createClient } from '@/lib/supabase/server'
import { ENDED_RESULT_STATUSES, ENDED_STAGES } from '@/constants/application-stage'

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
  const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 }).toISOString()
  const followupThreshold = addDays(new Date(), -3).toISOString()

  const [
    { count: activeApplications, error: activeError },
    { count: thisWeekEventsCount, error: eventsError },
    { count: resultFollowupNeededCount, error: followupError },
    { count: newApplicationsThisWeek, error: newApplicationsError },
  ] = await Promise.all([
    supabase
      .from('applications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .not('current_stage', 'in', `(${ENDED_STAGES.join(',')})`)
      .not('result_status', 'in', `(${ENDED_RESULT_STATUSES.join(',')})`),
    supabase
      .from('schedule_events')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'scheduled')
      .gte('start_at', weekStart)
      .lte('start_at', weekEnd),
    supabase
      .from('applications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('result_status', 'pending')
      .not('current_stage', 'in', `(${ENDED_STAGES.join(',')})`)
      .not('result_status', 'in', `(${ENDED_RESULT_STATUSES.join(',')})`)
      .lte('updated_at', followupThreshold),
    supabase
      .from('applications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', weekStart),
  ])

  if (activeError || eventsError || followupError || newApplicationsError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message:
            activeError?.message ??
            eventsError?.message ??
            followupError?.message ??
            newApplicationsError?.message ??
            '대시보드 개요를 불러오지 못했습니다.',
        },
      },
      { status: 500 },
    )
  }

  return NextResponse.json({
    success: true,
    data: {
      activeApplications: activeApplications ?? 0,
      newApplicationsThisWeek: newApplicationsThisWeek ?? 0,
      thisWeekEventsCount: thisWeekEventsCount ?? 0,
      resultFollowupNeededCount: resultFollowupNeededCount ?? 0,
    },
  })
}
