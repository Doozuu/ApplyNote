import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { APPLICATION_STAGES } from '@/constants/application-stage'

const eventQuerySchema = z.object({
  from: z.string().datetime({ offset: true, message: '올바른 from 날짜를 입력해주세요' }).optional(),
  to: z.string().datetime({ offset: true, message: '올바른 to 날짜를 입력해주세요' }).optional(),
  applicationId: z.string().min(1).optional(),
  type: z.enum(['deadline', 'submission', 'coding_test', 'assignment', 'interview', 'result_expected', 'custom']).optional(),
  status: z.enum(['scheduled', 'completed', 'cancelled']).optional(),
})

const createEventSchema = z.object({
  applicationId: z.string().optional(),
  type: z.enum(['deadline', 'submission', 'coding_test', 'assignment', 'interview', 'result_expected', 'custom']),
  stage: z.enum(APPLICATION_STAGES as [typeof APPLICATION_STAGES[number], ...typeof APPLICATION_STAGES[number][]]).optional().nullable(),
  title: z.string().min(1, '일정 제목을 입력해주세요'),
  description: z.string().optional(),
  startAt: z.string().datetime({ offset: true, message: '올바른 날짜/시간을 입력해주세요' }),
  endAt: z.string().datetime({ offset: true, message: '올바른 날짜/시간을 입력해주세요' }).optional(),
  allDay: z.boolean().optional(),
  reminderOffsetDays: z.array(z.number().int()).optional(),
}).refine((data) => !data.endAt || data.endAt >= data.startAt, {
  message: 'endAt은 startAt 이후여야 합니다.',
  path: ['endAt'],
})

function normalizeDateTimeQuery(value: string | null) {
  if (!value) return undefined
  return value.replace(' ', '+')
}

function mapEvent(row: Record<string, unknown>) {
  const application = row.applications as Record<string, unknown> | null | undefined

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
    companyName: application?.company_name ?? null,
    roleName: application?.role_name ?? null,
  }
}

export async function GET(request: NextRequest) {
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

  const parsed = eventQuerySchema.safeParse({
    from: normalizeDateTimeQuery(request.nextUrl.searchParams.get('from')),
    to: normalizeDateTimeQuery(request.nextUrl.searchParams.get('to')),
    applicationId: request.nextUrl.searchParams.get('applicationId') ?? undefined,
    type: request.nextUrl.searchParams.get('type') ?? undefined,
    status: request.nextUrl.searchParams.get('status') ?? undefined,
  })

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Invalid query params' } },
      { status: 400 },
    )
  }

  const { from, to, applicationId, type, status } = parsed.data

  let query = supabase
    .from('schedule_events')
    .select('id, application_id, type, stage, title, description, start_at, end_at, all_day, status, reminder_offset_days, applications(company_name, role_name)')
    .eq('user_id', user.id)

  if (from) query = query.gte('start_at', from)
  if (to) query = query.lte('start_at', to)
  if (applicationId) query = query.eq('application_id', applicationId)
  if (type) query = query.eq('type', type)
  if (status) query = query.eq('status', status)

  const { data, error } = await query.order('start_at', { ascending: true })

  if (error) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: '일정을 처리하지 못했습니다.' } },
      { status: 500 },
    )
  }

  return NextResponse.json({
    success: true,
    data: (data ?? []).map((row) => mapEvent(row as Record<string, unknown>)),
  })
}

export async function POST(request: NextRequest) {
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

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: '올바른 JSON 형식이 아닙니다.' } },
      { status: 400 },
    )
  }

  const parsed = createEventSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Validation failed' } },
      { status: 400 },
    )
  }

  const input = parsed.data

  if (input.applicationId) {
    const { data: application, error: applicationError } = await supabase
      .from('applications')
      .select('id, user_id')
      .eq('id', input.applicationId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (applicationError || !application) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: '지원 항목을 찾을 수 없습니다.' } },
        { status: 404 },
      )
    }
  }

  const { data: rows, error: insertError } = await supabase
    .from('schedule_events')
    .insert({
      user_id: user.id,
      application_id: input.applicationId ?? null,
      type: input.type,
      stage: input.stage ?? null,
      title: input.title,
      description: input.description?.trim() ? input.description : null,
      start_at: input.startAt,
      end_at: input.endAt ?? null,
      all_day: input.allDay ?? false,
      status: 'scheduled',
      reminder_offset_days: input.reminderOffsetDays ?? [],
    })
    .select('id, application_id, type, stage, title, description, start_at, end_at, all_day, status, reminder_offset_days')

  if (insertError || !rows?.[0]) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: insertError?.message ?? 'Failed to create event' } },
      { status: 500 },
    )
  }

  const created = rows[0]

  await supabase.from('activities').insert({
    user_id: user.id,
    type: 'event_created',
    title: '일정이 추가됐어요',
    application_id: created.application_id,
    schedule_event_id: created.id,
  })

  return NextResponse.json(
    {
      success: true,
      data: mapEvent(created as Record<string, unknown>),
    },
    { status: 201 },
  )
}
