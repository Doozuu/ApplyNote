import type { ApplicationStage } from '@/constants/application-stage'

export interface CreateApplicationScheduleInput {
  applicationId: string
  title: string
  type: 'deadline' | 'submission' | 'coding_test' | 'assignment' | 'interview' | 'result_expected' | 'custom'
  startAt: string
  endAt?: string | null
  description?: string
  stage?: ApplicationStage
}

export async function createApplicationSchedule({ applicationId, ...input }: CreateApplicationScheduleInput) {
  const res = await fetch(`/api/applications/${applicationId}/schedule`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })

  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to create schedule')
  }

  return body
}
