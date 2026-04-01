import type { AnalyticsMonthlyTrendItem, AnalyticsPeriod } from '../types'
import { buildPeriodQuery } from './build-period-query'

export async function getAnalyticsMonthlyTrend(period: AnalyticsPeriod): Promise<AnalyticsMonthlyTrendItem[]> {
  const res = await fetch(`/api/analytics/monthly-trend${buildPeriodQuery(period)}`, { credentials: 'include' })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to fetch analytics monthly trend')
  }

  return body.data as AnalyticsMonthlyTrendItem[]
}
