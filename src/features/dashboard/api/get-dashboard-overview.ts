import type { DashboardOverview } from '../types'

export async function getDashboardOverview(): Promise<DashboardOverview> {
  const res = await fetch('/api/dashboard/overview', { credentials: 'include' })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to fetch dashboard overview')
  }

  return body.data as DashboardOverview
}
