'use client'

import { useQuery } from '@tanstack/react-query'
import { getAssets } from '../api/get-assets'

export function useAssetsQuery(enabled = true) {
  return useQuery({
    queryKey: ['assets', 'options'],
    queryFn: getAssets,
    enabled,
  })
}
