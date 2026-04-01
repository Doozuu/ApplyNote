import type { AnalyticsPeriod, AnalyticsStageOverviewItem } from '../types'
import { buildPeriodQuery } from './build-period-query'

export async function getAnalyticsStages(period: AnalyticsPeriod): Promise<AnalyticsStageOverviewItem[]> {
  const res = await fetch(`/api/analytics/stages${buildPeriodQuery(period)}`, { credentials: 'include' })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to fetch analytics stages')
  }

  return body.data as AnalyticsStageOverviewItem[]
}
