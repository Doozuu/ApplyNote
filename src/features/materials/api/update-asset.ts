import type { AssetDetail, UpdateAssetInput } from '../types'

export async function updateAsset(id: string, input: UpdateAssetInput): Promise<AssetDetail> {
  const res = await fetch(`/api/assets/${id}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to update asset')
  }

  return body.data as AssetDetail
}
