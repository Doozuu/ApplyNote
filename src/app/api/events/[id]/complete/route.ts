import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type RouteContext = { params: Promise<{ id: string }> }

function mapEvent(row: Record<string, unknown>) {
  return {
    id: row.id,
    applicationId: row.application_id,
    type: row.type,
    stage: row.stage,
    title: row.title,
    description: row.description,
    startAt: row.start_at,
    endAt: row.end_at,
    allDay: row.all_day,
    status: row.status,
    reminderOffsetDays: row.reminder_offset_days,
  }
}

export async function POST(_request: NextRequest, context: RouteContext) {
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

  const { id } = await context.params

  const { data: event, error: eventError } = await supabase
    .from('schedule_events')
    .select('id, user_id, application_id')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (eventError || !event) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '일정을 찾을 수 없습니다.' } },
      { status: 404 },
    )
  }

  const { data: rows, error: updateError } = await supabase
    .from('schedule_events')
    .update({
      status: 'completed',
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id, application_id, type, stage, title, description, start_at, end_at, all_day, status, reminder_offset_days')

  if (updateError || !rows?.[0]) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: updateError?.message ?? 'Failed to complete event' } },
      { status: 500 },
    )
  }

  await supabase.from('activities').insert({
    user_id: user.id,
    type: 'event_updated',
    title: '일정을 완료했어요',
    application_id: event.application_id,
    schedule_event_id: id,
  })

  return NextResponse.json({
    success: true,
    data: mapEvent(rows[0] as Record<string, unknown>),
  })
}
