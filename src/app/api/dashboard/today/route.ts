import { NextResponse } from 'next/server'
import { addDays, endOfDay, endOfWeek, startOfDay } from 'date-fns'
import { createClient } from '@/lib/supabase/server'

function mapEventTypeToTaskType(type: string) {
  switch (type) {
    case 'deadline':
      return 'deadline'
    case 'interview':
      return 'interview'
    case 'coding_test':
    case 'assignment':
      return 'test'
    case 'result_expected':
      return 'result'
    default:
      return 'custom'
  }
}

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

  const now = new Date()
  const todayStart = startOfDay(now).toISOString()
  const todayEnd = endOfDay(now).toISOString()
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 }).toISOString()
  const followupThreshold = addDays(now, -3).toISOString()

  const [{ data: events, error: eventsError }, { data: followups, error: followupsError }] = await Promise.all([
    supabase
      .from('schedule_events')
      .select('id, application_id, title, type, start_at, end_at, all_day, applications(company_name, role_name)')
      .eq('user_id', user.id)
      .eq('status', 'scheduled')
      .gte('start_at', todayStart)
      .lte('start_at', weekEnd)
      .order('start_at', { ascending: true }),
    supabase
      .from('applications')
      .select('id, company_name, role_name, updated_at')
      .eq('user_id', user.id)
      .not('current_stage', 'in', '(offer,rejected)')
      .eq('result_status', 'pending')
      .order('updated_at', { ascending: true })
      .limit(5),
  ])

  if (eventsError || followupsError) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: eventsError?.message ?? followupsError?.message ?? 'Failed to fetch dashboard data' } },
      { status: 500 },
    )
  }

  const weekSchedule = (events ?? []).map((event) => ({
    id: event.id,
    applicationId: event.application_id,
    title: event.title,
    type: event.type,
    startAt: event.start_at,
    endAt: event.end_at,
    allDay: event.all_day,
    companyName: (event.applications as { company_name?: string } | null)?.company_name ?? null,
    roleName: (event.applications as { role_name?: string } | null)?.role_name ?? null,
  }))

  const todaySchedule = weekSchedule.filter((event) => event.startAt >= todayStart && event.startAt <= todayEnd)

  const todayActions = [
    ...todaySchedule.slice(0, 3).map((event) => ({
      id: event.id,
      applicationId: event.applicationId,
      kind: 'event' as const,
      taskType: mapEventTypeToTaskType(event.type),
      title: event.title,
      companyName: event.companyName,
      roleName: event.roleName,
      startAt: event.startAt,
      updatedAt: null,
    })),
    ...(followups ?? [])
      .filter((application) => application.updated_at <= followupThreshold)
      .slice(0, 2)
      .map((application) => ({
        id: application.id,
        applicationId: application.id,
        kind: 'result_followup' as const,
        taskType: 'result_followup',
        title: '결과 확인 필요',
        companyName: application.company_name,
        roleName: application.role_name,
        startAt: null,
        updatedAt: application.updated_at,
      })),
  ]

  return NextResponse.json({
    success: true,
    data: {
      todayActions,
      weekSchedule,
    },
  })
}
