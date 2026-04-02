'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { getDashboardToday } from '../api/get-dashboard-today'

export function useDashboardTodayQuery() {
  return useQuery({
    queryKey: queryKeys.dashboard.today,
    queryFn: getDashboardToday,
    staleTime: 2 * 60 * 1000,
  })
}
