'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { getAnalyticsMonthlyTrend } from '../api/get-analytics-monthly-trend'
import type { AnalyticsPeriod } from '../types'

export function useAnalyticsMonthlyTrendQuery(period: AnalyticsPeriod) {
  return useQuery({
    queryKey: [...queryKeys.analytics.monthlyTrend, period],
    queryFn: () => getAnalyticsMonthlyTrend(period),
  })
}
