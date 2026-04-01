import { subMonths, subYears } from 'date-fns'
import type { AnalyticsPeriod } from '@/features/analytics/types'

export interface AnalyticsApplicationRow {
  current_stage: string
  applied_at: string | null
  created_at: string
  ended_at: string | null
}

export function parseAnalyticsPeriod(value: string | null): AnalyticsPeriod {
  if (value === '1m' || value === '3m' || value === '6m' || value === '1y' || value === 'all') {
    return value
  }
  return '6m'
}

export function getPeriodStart(period: AnalyticsPeriod) {
  const now = new Date()

  switch (period) {
    case '1m':
      return subMonths(now, 1)
    case '3m':
      return subMonths(now, 3)
    case '6m':
      return subMonths(now, 6)
    case '1y':
      return subYears(now, 1)
    case 'all':
    default:
      return null
  }
}

export function getApplicationReferenceDate(row: Pick<AnalyticsApplicationRow, 'applied_at' | 'created_at'>) {
  return row.applied_at ? new Date(`${row.applied_at}T00:00:00`) : new Date(row.created_at)
}

export function filterApplicationsByPeriod<T extends AnalyticsApplicationRow>(rows: T[], period: AnalyticsPeriod) {
  const start = getPeriodStart(period)

  if (!start) {
    return rows
  }

  return rows.filter((row) => getApplicationReferenceDate(row) >= start)
}

export function getAvailableAnalyticsPeriods<T extends AnalyticsApplicationRow>(rows: T[]): AnalyticsPeriod[] {
  if (rows.length === 0) {
    return ['1m', '3m', '6m', '1y', 'all']
  }

  const oldestDate = rows
    .map((row) => getApplicationReferenceDate(row))
    .reduce((oldest, current) => (current < oldest ? current : oldest))

  const now = new Date()

  if (oldestDate >= subMonths(now, 1)) {
    return ['1m']
  }

  if (oldestDate >= subMonths(now, 3)) {
    return ['1m', '3m']
  }

  if (oldestDate >= subMonths(now, 6)) {
    return ['1m', '3m', '6m']
  }

  if (oldestDate >= subYears(now, 1)) {
    return ['1m', '3m', '6m', '1y']
  }

  return ['1m', '3m', '6m', '1y', 'all']
}
