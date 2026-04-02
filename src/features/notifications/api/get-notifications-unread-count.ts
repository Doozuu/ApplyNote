import type { NotificationsUnreadCountResponse } from '../types'

export async function getNotificationsUnreadCount(): Promise<NotificationsUnreadCountResponse> {
  const res = await fetch('/api/notifications/unread-count', {
    credentials: 'include',
  })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to fetch notification unread count')
  }

  return {
    unreadCount: body.data.unreadCount,
  }
}
