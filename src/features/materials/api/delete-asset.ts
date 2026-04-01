export async function deleteAsset(id: string): Promise<{ id: string }> {
  const res = await fetch(`/api/assets/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to delete asset')
  }

  return body.data as { id: string }
}
