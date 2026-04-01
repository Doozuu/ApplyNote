import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from './route'

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

import { createClient } from '@/lib/supabase/server'

const mockUser = { id: 'user-123', email: 'test@example.com' }

function makeSupabaseMock() {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: mockUser }, error: null }),
    },
    from: vi.fn(),
  }
}

describe('GET /api/analytics/monthly-trend', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns monthly trend data', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({
          data: [
            { applied_at: '2026-01-10', created_at: '2026-01-10T09:00:00Z', current_stage: 'applied', ended_at: null },
            { applied_at: '2026-02-03', created_at: '2026-02-03T09:00:00Z', current_stage: 'applied', ended_at: null },
            { applied_at: '2026-02-18', created_at: '2026-02-18T09:00:00Z', current_stage: 'offer', ended_at: null },
          ],
          error: null,
        }),
      }),
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET(new NextRequest('http://localhost:3000/api/analytics/monthly-trend'))
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toEqual([
      { month: '1월', count: 1 },
      { month: '2월', count: 2 },
    ])
  })
})
