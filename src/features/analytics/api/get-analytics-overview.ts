import type { AnalyticsOverview, AnalyticsPeriod } from '../types'
import { buildPeriodQuery } from './build-period-query'

export async function getAnalyticsOverview(period: AnalyticsPeriod): Promise<AnalyticsOverview> {
  const res = await fetch(`/api/analytics/overview${buildPeriodQuery(period)}`, { credentials: 'include' })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to fetch analytics overview')
  }

  return body.data as AnalyticsOverview
}
