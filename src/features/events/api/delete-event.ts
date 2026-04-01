export async function deleteEvent(id: string): Promise<{ success: true }> {
  const res = await fetch(`/api/events/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to delete event')
  }

  return body as { success: true }
}
