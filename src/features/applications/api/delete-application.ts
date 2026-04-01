export async function deleteApplication(id: string) {
  const res = await fetch(`/api/applications/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  })

  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to delete application')
  }

  return body as { success: true; data: { id: string } }
}
