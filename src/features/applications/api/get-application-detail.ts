import type { ApplicationDetail } from '../types'

export interface ApplicationDetailResponse {
  application: ApplicationDetail
  stageHistories: StageHistory[]
  linkedAssets: LinkedAsset[]
  scheduleEvents: ScheduleEvent[]
}

export interface StageHistory {
  id: string
  previousStage: string
  nextStage: string
  memo: string | null
  changedAt: string
}

export interface LinkedAsset {
  id: string
  title: string
  type: string
  externalUrl: string | null
  fileUrl: string | null
  linkedAt: string
  usageType: string
}

export interface ScheduleEvent {
  id: string
  title: string
  type: string
  startAt: string
  endAt: string | null
  description: string | null
  status: string
  allDay: boolean
  stage: string | null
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
    linkedAssets: (body.data.linkedAssets ?? []) as LinkedAsset[],
    scheduleEvents: (body.data.scheduleEvents ?? []) as ScheduleEvent[],
  }
}
