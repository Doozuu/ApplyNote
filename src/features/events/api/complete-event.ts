import type { EventItem } from '../types'

export async function completeEvent(id: string): Promise<{ success: true; data: EventItem }> {
  const res = await fetch(`/api/events/${id}/complete`, {
    method: 'POST',
    credentials: 'include',
  })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to complete event')
  }

  return body as { success: true; data: EventItem }
}
