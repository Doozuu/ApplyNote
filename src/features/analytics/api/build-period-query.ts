import type { AnalyticsPeriod } from '../types'

export function buildPeriodQuery(period: AnalyticsPeriod) {
  if (period === 'all') return ''
  return `?period=${period}`
}
