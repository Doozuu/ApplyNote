export async function markAllNotificationsRead(): Promise<{ success: true }> {
  const res = await fetch('/api/notifications/read-all', {
    method: 'POST',
    credentials: 'include',
  })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to mark all notifications read')
  }

  return body as { success: true }
}
