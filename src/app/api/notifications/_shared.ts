import { addDays, differenceInCalendarDays, endOfDay, format, parseISO, startOfDay } from 'date-fns'
import type { Database } from '@/types/database'
import { createClient } from '@/lib/supabase/server'

const REMINDER_DAY_OFFSETS = new Set([0, 1, 3])

function formatReminderDate(value: string) {
  return format(parseISO(value), 'M월 d일 HH:mm')
}

export async function syncNotifications(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
) {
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
    const title = event.title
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
