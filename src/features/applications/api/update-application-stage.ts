import type { ApplicationStage } from '@/constants/application-stage'

export async function updateApplicationStage(id: string, nextStage: ApplicationStage, memo?: string) {
  const res = await fetch(`/api/applications/${id}/stage`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nextStage, memo }),
  })

  if (!res.ok) {
    const body = await res.json()
    throw new Error(body?.error?.message ?? 'Failed to update stage')
  }

  return res.json()
}
