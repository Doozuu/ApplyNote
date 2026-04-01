import type { AssetDetailResponse } from '../types'

export async function getAssetDetail(id: string): Promise<AssetDetailResponse> {
  const res = await fetch(`/api/assets/${id}`, { credentials: 'include' })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to fetch asset detail')
  }

  return body.data satisfies AssetDetailResponse
}
