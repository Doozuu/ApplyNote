'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { getApplicationDetail } from '../api/get-application-detail'

export function useApplicationDetailQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.applications.detail(id),
    queryFn: () => getApplicationDetail(id),
    enabled: !!id,
    staleTime: 30 * 1000,
  })
}
