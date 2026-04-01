export async function markNotificationRead(id: string): Promise<{ success: true }> {
  const res = await fetch(`/api/notifications/${id}/read`, {
    method: 'POST',
    credentials: 'include',
  })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to mark notification read')
  }

  return body as { success: true }
}
