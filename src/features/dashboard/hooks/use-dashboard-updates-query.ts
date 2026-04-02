'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { getDashboardUpdates } from '../api/get-dashboard-updates'

export function useDashboardUpdatesQuery(limit = 6) {
  return useQuery({
    queryKey: queryKeys.dashboard.updates(limit),
    queryFn: () => getDashboardUpdates(limit),
    staleTime: 2 * 60 * 1000,
  })
}
