import { NextResponse, type NextRequest } from 'next/server'
import { addDays, differenceInCalendarDays, endOfDay, format, parseISO, startOfDay } from 'date-fns'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database'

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
    scheduledFor: row.scheduled_for,
    deliveredAt: row.delivered_at,
    readAt: row.read_at,
    createdAt: row.created_at,
  }
}

const REMINDER_DAY_OFFSETS = new Set([0, 1, 3])

function getReminderLabel(offset: number) {
  if (offset === 0) return '오늘'
  return `D-${offset}`
}

function formatReminderDate(value: string) {
  return format(parseISO(value), 'M월 d일 HH:mm')
}

async function syncNotifications(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const now = new Date()
  const todayStart = startOfDay(now).toISOString()
  const upcomingEnd = endOfDay(addDays(now, 3)).toISOString()

  const [eventsResult, existingResult] = await Promise.all([
    supabase
      .from('schedule_events')
      .select('id, application_id, title, type, start_at, end_at, applications(company_name, role_name)')
      .eq('user_id', userId)
      .eq('status', 'scheduled')
      .or(`and(start_at.gte.${todayStart},start_at.lte.${upcomingEnd}),and(end_at.gte.${todayStart},end_at.lte.${upcomingEnd})`),
    supabase
      .from('notifications')
      .select('type, related_entity_type, related_entity_id, scheduled_for, title')
      .eq('user_id', userId)
      .in('type', ['event_reminder'])
      .gte('scheduled_for', todayStart)
      .lte('scheduled_for', upcomingEnd),
  ])

  if (eventsResult.error) {
    throw eventsResult.error
  }
  if (existingResult.error) {
    throw existingResult.error
  }

  const existingKeys = new Set(
    (existingResult.data ?? []).map((notification) =>
      [
        notification.type,
        notification.related_entity_type ?? '',
        notification.related_entity_id ?? '',
        notification.scheduled_for ?? '',
        notification.title,
      ].join(':'),
    ),
  )

  const notificationsToInsert: Database['public']['Tables']['notifications']['Insert'][] = []

  for (const event of eventsResult.data ?? []) {
    const reminderAt = event.end_at ?? event.start_at
    const offset = differenceInCalendarDays(parseISO(reminderAt), now)
    if (!REMINDER_DAY_OFFSETS.has(offset)) continue

    const applicationInfo = event.applications as { company_name?: string; role_name?: string } | null
    const title = `${event.title} ${getReminderLabel(offset)}`
    const key = [
      'event_reminder',
      event.application_id ? 'application' : 'schedule_event',
      event.application_id ?? event.id,
      reminderAt,
      title,
    ].join(':')

    if (existingKeys.has(key)) continue

    existingKeys.add(key)
    notificationsToInsert.push({
      user_id: userId,
      type: 'event_reminder',
      channel: 'in_app',
      title,
      body: applicationInfo?.company_name
        ? `${applicationInfo.company_name} · ${applicationInfo.role_name ?? ''} · ${formatReminderDate(reminderAt)}`
        : formatReminderDate(reminderAt),
      related_entity_type: event.application_id ? 'application' : 'schedule_event',
      related_entity_id: event.application_id ?? event.id,
      scheduled_for: reminderAt,
      delivered_at: new Date().toISOString(),
    })
  }

  if (notificationsToInsert.length === 0) {
    return
  }

  const { error } = await supabase.from('notifications').insert(notificationsToInsert)

  if (error) {
    throw error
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

  return NextResponse.json({
    success: true,
    data: (data ?? []).map((row) => mapNotification(row as Record<string, unknown>)),
    meta: {
      page,
      pageSize,
      total: count ?? 0,
    },
  })
}
