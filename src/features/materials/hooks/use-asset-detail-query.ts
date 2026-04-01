'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { getAssetDetail } from '../api/get-asset-detail'

export function useAssetDetailQuery(id: string | null) {
  return useQuery({
    queryKey: id ? queryKeys.assets.detail(id) : ['assets', 'detail', 'idle'],
    queryFn: () => getAssetDetail(id as string),
    enabled: Boolean(id),
  })
}
