'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { getAnalyticsStages } from '../api/get-analytics-stages'
import type { AnalyticsPeriod } from '../types'

export function useAnalyticsStagesQuery(period: AnalyticsPeriod) {
  return useQuery({
    queryKey: [...queryKeys.analytics.stages, period],
    queryFn: () => getAnalyticsStages(period),
  })
}
