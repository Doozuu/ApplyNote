import type { AssetsListParams, AssetsListResponse } from '../types'

export async function getAssetsList(params: AssetsListParams = {}): Promise<AssetsListResponse> {
  const searchParams = new URLSearchParams()

  if (params.type) searchParams.set('type', params.type)
  if (params.q) searchParams.set('q', params.q)
  if (params.sortBy) searchParams.set('sortBy', params.sortBy)
  if (params.order) searchParams.set('order', params.order)

  const query = searchParams.toString()
  const res = await fetch(query ? `/api/assets?${query}` : '/api/assets', { credentials: 'include' })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to fetch assets')
  }

  return {
    data: body.data,
    meta: body.meta,
  }
}
