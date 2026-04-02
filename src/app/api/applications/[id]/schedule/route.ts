import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { APPLICATION_STAGES } from '@/constants/application-stage'

type RouteContext = { params: Promise<{ id: string }> }

const createScheduleSchema = z.object({
  title: z.string().min(1, '일정 이름을 입력해주세요'),
  type: z.enum(['deadline', 'submission', 'coding_test', 'assignment', 'interview', 'result_expected', 'custom']),
  startAt: z.string().datetime('올바른 날짜/시간을 입력해주세요'),
  endAt: z.string().datetime('올바른 날짜/시간을 입력해주세요').optional().nullable(),
  description: z.string().optional(),
  stage: z.enum(APPLICATION_STAGES as [typeof APPLICATION_STAGES[number], ...typeof APPLICATION_STAGES[number][]]).optional(),
})

export async function POST(request: Request, context: RouteContext) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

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

  const parsed = createScheduleSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Validation failed' } },
      { status: 400 },
    )
  }

  const { data: application, error: applicationError } = await supabase
    .from('applications')
    .select('id, user_id')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (applicationError || !application) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '지원 항목을 찾을 수 없습니다.' } },
      { status: 404 },
    )
  }

  const input = parsed.data
  const insertData = {
    user_id: user.id,
    application_id: id,
    title: input.title,
    type: input.type,
    start_at: input.startAt,
    end_at: input.endAt ?? null,
    description: input.description?.trim() ? input.description : null,
    status: 'scheduled' as const,
    all_day: false,
    reminder_offset_days: [],
    stage: input.stage ?? null,
  }

  const { data: rows, error: insertError } = await supabase
    .from('schedule_events')
    .insert(insertData)
    .select('id, title, type, start_at, end_at, description, status, all_day, stage')

  if (insertError || !rows?.[0]) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: insertError?.message ?? 'Failed to create schedule' } },
      { status: 500 },
    )
  }

  const created = rows[0]

  await supabase.from('activities').insert({
    user_id: user.id,
    type: 'event_created',
    title: '일정이 추가됐어요',
    application_id: id,
    schedule_event_id: created.id,
  })

  return NextResponse.json(
    {
      success: true,
      data: {
        id: created.id,
        title: created.title,
        type: created.type,
        startAt: created.start_at,
        endAt: created.end_at,
        description: created.description,
        status: created.status,
        allDay: created.all_day,
        stage: created.stage,
      },
    },
    { status: 201 },
  )
}
