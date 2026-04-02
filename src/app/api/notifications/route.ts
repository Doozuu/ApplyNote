import { NextResponse, type NextRequest } from 'next/server'
import { addDays, differenceInCalendarDays, endOfDay, format, parseISO, startOfDay } from 'date-fns'
import { ko } from 'date-fns/locale'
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
  return format(parseISO(value), 'M월 d일 HH:mm', { locale: ko })
}

async function syncNotifications(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const now = new Date()
  const todayStart = startOfDay(now).toISOString()
  const upcomingEnd = endOfDay(addDays(now, 3)).toISOString()

  const [applicationsResult, eventsResult, existingResult] = await Promise.all([
    supabase
      .from('applications')
      .select('id, company_name, role_name, deadline_at, current_stage')
      .eq('user_id', userId)
      .not('deadline_at', 'is', null)
      .not('current_stage', 'in', '(offer,rejected)')
      .gte('deadline_at', todayStart)
      .lte('deadline_at', upcomingEnd),
    supabase
      .from('schedule_events')
      .select('id, application_id, title, type, start_at, applications(company_name, role_name)')
      .eq('user_id', userId)
      .eq('status', 'scheduled')
      .gte('start_at', todayStart)
      .lte('start_at', upcomingEnd),
    supabase
      .from('notifications')
      .select('type, related_entity_type, related_entity_id, scheduled_for, title')
      .eq('user_id', userId)
      .in('type', ['deadline_reminder', 'event_reminder'])
      .gte('scheduled_for', todayStart)
      .lte('scheduled_for', upcomingEnd),
  ])

  if (applicationsResult.error) {
    throw applicationsResult.error
  }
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

  for (const application of applicationsResult.data ?? []) {
    if (!application.deadline_at) continue

    const offset = differenceInCalendarDays(parseISO(application.deadline_at), now)
    if (!REMINDER_DAY_OFFSETS.has(offset)) continue

    const companyRole = `${application.company_name} · ${application.role_name}`
    const title = `${companyRole} 마감 ${getReminderLabel(offset)}`
    const key = ['deadline_reminder', 'application', application.id, application.deadline_at, title].join(':')

    if (existingKeys.has(key)) continue

    existingKeys.add(key)
    notificationsToInsert.push({
      user_id: userId,
      type: 'deadline_reminder',
      channel: 'in_app',
      title,
      body: `지원 마감일은 ${formatReminderDate(application.deadline_at)}입니다.`,
      related_entity_type: 'application',
      related_entity_id: application.id,
      scheduled_for: application.deadline_at,
      delivered_at: new Date().toISOString(),
    })
  }

  for (const event of eventsResult.data ?? []) {
    const offset = differenceInCalendarDays(parseISO(event.start_at), now)
    if (!REMINDER_DAY_OFFSETS.has(offset)) continue

    const applicationInfo = event.applications as { company_name?: string; role_name?: string } | null
    const title = `${event.title} ${getReminderLabel(offset)}`
    const key = [
      'event_reminder',
      event.application_id ? 'application' : 'schedule_event',
      event.application_id ?? event.id,
      event.start_at,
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
        ? `${applicationInfo.company_name} · ${applicationInfo.role_name ?? ''} · ${formatReminderDate(event.start_at)}`
        : formatReminderDate(event.start_at),
      related_entity_type: event.application_id ? 'application' : 'schedule_event',
      related_entity_id: event.application_id ?? event.id,
      scheduled_for: event.start_at,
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
