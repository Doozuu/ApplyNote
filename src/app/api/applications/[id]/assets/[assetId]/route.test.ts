import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { DELETE } from './route'

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

import { createClient } from '@/lib/supabase/server'

const mockUser = { id: 'user-123', email: 'test@example.com' }
const params = Promise.resolve({ id: 'app-1', assetId: 'asset-1' })

function makeSupabaseMock() {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: mockUser }, error: null }),
    },
    from: vi.fn(),
  }
}

describe('DELETE /api/applications/[id]/assets/[assetId]', () => {
  beforeEach(() => vi.clearAllMocks())

  it('unlinks an asset from an application', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'applications') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({ data: { id: 'app-1' }, error: null }),
              }),
            }),
          }),
        }
      }

      if (table === 'application_asset_links') {
        return {
          delete: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                select: vi.fn().mockResolvedValue({ data: [{ id: 'link-1' }], error: null }),
              }),
            }),
          }),
        }
      }

      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await DELETE(new NextRequest('http://localhost:3000/api/applications/app-1/assets/asset-1', { method: 'DELETE' }), { params })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data.removedCount).toBe(1)
  })
})
