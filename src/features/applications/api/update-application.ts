import type { UpdateApplicationInput, ApplicationDetail } from '../types'

export async function updateApplication({ id, ...input }: UpdateApplicationInput) {
  const res = await fetch(`/api/applications/${id}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })

  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to update application')
  }

  return body as { success: true; data: { application: ApplicationDetail } }
}
