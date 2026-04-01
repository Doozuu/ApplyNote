import type { AssetDetail } from '../types'

export async function duplicateAsset(id: string, input: { newTitle: string; versionLabel?: string }): Promise<AssetDetail> {
  const res = await fetch(`/api/assets/${id}/duplicate`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to duplicate asset')
  }

  return body.data as AssetDetail
}
