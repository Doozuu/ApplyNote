'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { getAnalyticsOverview } from '../api/get-analytics-overview'
import type { AnalyticsPeriod } from '../types'

export function useAnalyticsOverviewQuery(period: AnalyticsPeriod) {
  return useQuery({
    queryKey: [...queryKeys.analytics.overview, period],
    queryFn: () => getAnalyticsOverview(period),
  })
}
