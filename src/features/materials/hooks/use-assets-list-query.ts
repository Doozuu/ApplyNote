'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { getAssetsList } from '../api/get-assets-list'
import type { AssetsListParams } from '../types'

export function useAssetsListQuery(params: AssetsListParams = {}) {
  return useQuery({
    queryKey: queryKeys.assets.list(params),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    queryFn: () => getAssetsList(params),
  })
}
