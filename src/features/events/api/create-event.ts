import type { CreateEventInput, EventItem } from '../types'

export async function createEvent(input: CreateEventInput): Promise<{ success: true; data: EventItem }> {
  const res = await fetch('/api/events', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to create event')
  }

  return body as { success: true; data: EventItem }
}
