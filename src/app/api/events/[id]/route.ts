import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

type RouteContext = { params: Promise<{ id: string }> }

const updateEventSchema = z.object({
  type: z.enum(['deadline', 'submission', 'coding_test', 'assignment', 'interview', 'result_expected', 'custom']).optional(),
  stage: z.string().optional().nullable(),
  title: z.string().min(1, '일정 제목을 입력해주세요').optional(),
  description: z.string().optional(),
  startAt: z.string().datetime({ offset: true, message: '올바른 날짜/시간을 입력해주세요' }).optional(),
  endAt: z.string().datetime({ offset: true, message: '올바른 날짜/시간을 입력해주세요' }).optional().nullable(),
  allDay: z.boolean().optional(),
  status: z.enum(['scheduled', 'completed', 'cancelled']).optional(),
  reminderOffsetDays: z.array(z.number().int()).optional(),
}).refine((data) => !data.startAt || !data.endAt || data.endAt >= data.startAt, {
  message: 'endAt은 startAt 이후여야 합니다.',
  path: ['endAt'],
})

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

async function getOwnedEvent(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, eventId: string) {
  const { data, error } = await supabase
    .from('schedule_events')
    .select('id, user_id, application_id')
    .eq('id', eventId)
    .eq('user_id', userId)
    .maybeSingle()

  return { data, error }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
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

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: '올바른 JSON 형식이 아닙니다.' } },
      { status: 400 },
    )
  }

  const parsed = updateEventSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Validation failed' } },
      { status: 400 },
    )
  }

  const { data: event, error: eventError } = await getOwnedEvent(supabase, user.id, id)
  if (eventError || !event) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '일정을 찾을 수 없습니다.' } },
      { status: 404 },
    )
  }

  const input = parsed.data
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }

  if (input.type !== undefined) updates.type = input.type
  if (input.stage !== undefined) updates.stage = input.stage
  if (input.title !== undefined) updates.title = input.title
  if (input.description !== undefined) updates.description = input.description?.trim() ? input.description : null
  if (input.startAt !== undefined) updates.start_at = input.startAt
  if (input.endAt !== undefined) updates.end_at = input.endAt
  if (input.allDay !== undefined) updates.all_day = input.allDay
  if (input.status !== undefined) updates.status = input.status
  if (input.reminderOffsetDays !== undefined) updates.reminder_offset_days = input.reminderOffsetDays

  const { data: rows, error: updateError } = await supabase
    .from('schedule_events')
    .update(updates)
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id, application_id, type, stage, title, description, start_at, end_at, all_day, status, reminder_offset_days')

  if (updateError || !rows?.[0]) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: updateError?.message ?? 'Failed to update event' } },
      { status: 500 },
    )
  }

  await supabase.from('activities').insert({
    user_id: user.id,
    type: 'event_updated',
    title: '일정이 수정됐어요',
    application_id: event.application_id,
    schedule_event_id: id,
  })

  return NextResponse.json({
    success: true,
    data: mapEvent(rows[0] as Record<string, unknown>),
  })
}

export async function DELETE(request: NextRequest, context: RouteContext) {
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
  const { data: event, error: eventError } = await getOwnedEvent(supabase, user.id, id)

  if (eventError || !event) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '일정을 찾을 수 없습니다.' } },
      { status: 404 },
    )
  }

  const { error: deleteError } = await supabase
    .from('schedule_events')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (deleteError) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: deleteError.message } },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}
