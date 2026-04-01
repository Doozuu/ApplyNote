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

describe('GET /api/analytics/overview', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock()
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET(new NextRequest('http://localhost:3000/api/analytics/overview'))

    expect(res.status).toBe(401)
  })

  it('returns analytics overview', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({
          data: [
            { current_stage: 'offer', applied_at: '2026-03-10', created_at: '2026-03-10T09:00:00Z', ended_at: '2026-03-28T09:00:00Z' },
            { current_stage: 'first_interview', applied_at: '2026-03-20', created_at: '2026-03-20T09:00:00Z', ended_at: null },
            { current_stage: 'applied', applied_at: '2026-03-25', created_at: '2026-03-25T09:00:00Z', ended_at: null },
          ],
          error: null,
        }),
      }),
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET(new NextRequest('http://localhost:3000/api/analytics/overview'))
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toEqual({
      totalApplications: 3,
      documentPassOrBeyondCount: 2,
      interviewOrBeyondCount: 2,
      offerCount: 1,
      avgProcessDays: 18.75,
      availablePeriods: ['1m'],
    })
  })

  it('applies the selected period filter', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({
          data: [
            { current_stage: 'offer', applied_at: '2026-04-01', created_at: '2026-04-01T09:00:00Z', ended_at: '2026-04-08T09:00:00Z' },
            { current_stage: 'applied', applied_at: '2026-02-01', created_at: '2026-02-01T09:00:00Z', ended_at: null },
          ],
          error: null,
        }),
      }),
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET(new NextRequest('http://localhost:3000/api/analytics/overview?period=1m'))
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data.totalApplications).toBe(1)
    expect(body.data.offerCount).toBe(1)
    expect(body.data.availablePeriods).toEqual(['1m', '3m'])
  })
})
