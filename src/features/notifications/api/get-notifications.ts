import type { NotificationsResponse } from '../types'

export async function getNotifications(params: { unreadOnly?: boolean; page?: number; pageSize?: number; sync?: boolean } = {}): Promise<NotificationsResponse> {
  const searchParams = new URLSearchParams()
  if (params.unreadOnly) searchParams.set('unreadOnly', 'true')
  if (params.page) searchParams.set('page', String(params.page))
  if (params.pageSize) searchParams.set('pageSize', String(params.pageSize))
  if (params.sync) searchParams.set('sync', 'true')

  const res = await fetch(`/api/notifications${searchParams.toString() ? `?${searchParams.toString()}` : ''}`, {
    credentials: 'include',
  })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to fetch notifications')
  }

  return {
    data: body.data,
    meta: body.meta,
  }
}
