export interface AssetOption {
  id: string
  title: string
  type: string
  updatedAt: string
}

export async function getAssets() {
  const res = await fetch('/api/assets', { credentials: 'include' })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to fetch assets')
  }

  return body.data as AssetOption[]
}
