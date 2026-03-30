import type { ApplicationsFilterParams } from '../types'

export async function getApplications(params: ApplicationsFilterParams = {}) {
  const searchParams = new URLSearchParams()

  if (params.q) searchParams.set('q', params.q)
  if (params.companyName) searchParams.set('companyName', params.companyName)
  if (params.roleName) searchParams.set('roleName', params.roleName)
  if (params.currentStage) searchParams.set('currentStage', params.currentStage)
  if (params.currentStages?.length) {
    params.currentStages.forEach((stage) => searchParams.append('currentStages', stage))
  }
  if (params.resultStatus) searchParams.set('resultStatus', params.resultStatus)
  if (params.resultStatuses?.length) {
    params.resultStatuses.forEach((status) => searchParams.append('resultStatuses', status))
  }
  if (params.industry) searchParams.set('industry', params.industry)
  if (params.sourcePlatform) searchParams.set('sourcePlatform', params.sourcePlatform)
  if (params.scope) searchParams.set('scope', params.scope)
  if (params.sortBy) searchParams.set('sortBy', params.sortBy)
  if (params.order) searchParams.set('order', params.order)
  if (params.page) searchParams.set('page', String(params.page))
  if (params.pageSize) searchParams.set('pageSize', String(params.pageSize))

  const res = await fetch(`/api/applications?${searchParams.toString()}`, {
    credentials: 'include',
  })

  if (!res.ok) {
    const body = await res.json()
    throw new Error(body?.error?.message ?? 'Failed to fetch applications')
  }

  return res.json() as Promise<{
    success: true
    data: import('../types').ApplicationListItem[]
    meta: { page: number; pageSize: number; total: number }
  }>
}
