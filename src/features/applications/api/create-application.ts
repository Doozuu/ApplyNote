import type { CreateApplicationInput, ApplicationListItem } from '../types'

export async function createApplication(input: CreateApplicationInput) {
  const res = await fetch('/api/applications', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })

  if (!res.ok) {
    const body = await res.json()
    throw new Error(body?.error?.message ?? 'Failed to create application')
  }

  return res.json() as Promise<{ success: true; data: ApplicationListItem }>
}
