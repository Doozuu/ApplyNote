import type { ApplicationDetail } from '../types'

export interface ApplicationDetailResponse {
  application: ApplicationDetail
  stageHistories: StageHistory[]
}

export interface StageHistory {
  id: string
  previousStage: string
  nextStage: string
  memo: string | null
  changedAt: string
}

export async function getApplicationDetail(id: string): Promise<ApplicationDetailResponse> {
  const res = await fetch(`/api/applications/${id}`, { credentials: 'include' })
  const body = await res.json()
  if (!body.success) {
    throw new Error(body.error?.message ?? 'Failed to fetch application detail')
  }
  return {
    application: body.data.application as ApplicationDetail,
    stageHistories: (body.data.stageHistories ?? []) as StageHistory[],
  }
}
