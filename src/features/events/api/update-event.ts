import type { EventItem, UpdateEventInput } from '../types'

export async function updateEvent(id: string, input: UpdateEventInput): Promise<{ success: true; data: EventItem }> {
  const res = await fetch(`/api/events/${id}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to update event')
  }

  return body as { success: true; data: EventItem }
}
