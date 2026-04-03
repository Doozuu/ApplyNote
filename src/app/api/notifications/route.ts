import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { syncNotifications } from './_shared'

const querySchema = z.object({
  unreadOnly: z.coerce.boolean().optional(),
  sync: z.coerce.boolean().optional().default(false),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(20),
})

function mapNotification(row: Record<string, unknown>) {
  return {
    id: row.id,
    type: row.type,
    channel: row.channel,
    title: row.title,
    body: row.body,
    relatedEntityType: row.related_entity_type,
    relatedEntityId: row.related_entity_id,
    relatedApplicationId: row.related_application_id,
    scheduledFor: row.scheduled_for,
    deliveredAt: row.delivered_at,
    readAt: row.read_at,
    createdAt: row.created_at,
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

  const parsed = querySchema.safeParse({
    unreadOnly: request.nextUrl.searchParams.get('unreadOnly') ?? undefined,
    sync: request.nextUrl.searchParams.get('sync') ?? undefined,
    page: request.nextUrl.searchParams.get('page') ?? undefined,
    pageSize: request.nextUrl.searchParams.get('pageSize') ?? undefined,
  })

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Invalid query params' } },
      { status: 400 },
    )
  }

  const { unreadOnly, sync, page, pageSize } = parsed.data

  if (sync) {
    try {
      await syncNotifications(supabase, user.id)
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INTERNAL_ERROR',
            message: '알림을 동기화하지 못했습니다.',
          },
        },
        { status: 500 },
      )
    }
  }

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let query = supabase
    .from('notifications')
    .select('id, type, channel, title, body, related_entity_type, related_entity_id, scheduled_for, delivered_at, read_at, created_at', { count: 'exact' })
    .eq('user_id', user.id)

  if (unreadOnly) {
    query = query.is('read_at', null)
  }

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: '알림을 불러오지 못했습니다.' } },
      { status: 500 },
    )
  }

  const rows = (data ?? []) as Record<string, unknown>[]
  const scheduleEventIds = rows
    .filter((row) => row.related_entity_type === 'schedule_event' && typeof row.related_entity_id === 'string')
    .map((row) => row.related_entity_id as string)

  let scheduleApplicationMap = new Map<string, string | null>()

  if (scheduleEventIds.length > 0) {
    const { data: scheduleRows } = await supabase
      .from('schedule_events')
      .select('id, application_id')
      .in('id', scheduleEventIds)
      .eq('user_id', user.id)

    scheduleApplicationMap = new Map(
      (scheduleRows ?? []).map((row) => [row.id, row.application_id]),
    )
  }

  return NextResponse.json({
    success: true,
    data: rows.map((row) =>
      mapNotification({
        ...row,
        related_application_id:
          row.related_entity_type === 'application'
            ? row.related_entity_id
            : scheduleApplicationMap.get(String(row.related_entity_id ?? '')) ?? null,
      }),
    ),
    meta: {
      page,
      pageSize,
      total: count ?? 0,
    },
  })
}
