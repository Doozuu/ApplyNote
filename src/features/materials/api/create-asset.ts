import type { CreateAssetInput } from '../types'

export async function createAsset(input: CreateAssetInput): Promise<{ success: true }> {
  const res = await fetch('/api/assets', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const body = await res.json()

  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Failed to create asset')
  }

  return body as { success: true }
}
