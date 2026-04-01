import type { EventItem } from '../types'

interface GetEventsParams {
  from?: string
  to?: string
}

export async function getEvents(params: GetEventsParams = {}): Promise<EventItem[]> {
  const searchParams = new URLSearchParams()
  if (params.from) searchParams.set('from', params.from)
  if (params.to) searchParams.set('to', params.to)

  const res = await fetch(`/api/events${searchParams.toString() ? `?${searchParams.toString()}` : ''}`, {
    credentials: 'include',
  })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to fetch events')
  }

  return body.data as EventItem[]
}
