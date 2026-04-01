import type { DashboardTodayData } from '../types'

export async function getDashboardToday(): Promise<DashboardTodayData> {
  const res = await fetch('/api/dashboard/today', { credentials: 'include' })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to fetch dashboard today data')
  }

  return body.data as DashboardTodayData
}
