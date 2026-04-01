import type { DashboardUpdateItem } from '../types'

export async function getDashboardUpdates(limit = 6): Promise<DashboardUpdateItem[]> {
  const res = await fetch(`/api/dashboard/updates?limit=${limit}`, { credentials: 'include' })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to fetch dashboard updates')
  }

  return body.data as DashboardUpdateItem[]
}
