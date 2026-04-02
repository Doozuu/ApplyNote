'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { getDashboardOverview } from '../api/get-dashboard-overview'

export function useDashboardOverviewQuery() {
  return useQuery({
    queryKey: queryKeys.dashboard.overview,
    queryFn: getDashboardOverview,
    staleTime: 2 * 60 * 1000,
  })
}
