export async function linkApplicationAssets(applicationId: string, assetIds: string[]) {
  const res = await fetch(`/api/applications/${applicationId}/assets`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ assetIds }),
  })

  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to link assets')
  }

  return body as { success: true }
}
