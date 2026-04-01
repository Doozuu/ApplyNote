import { beforeEach, describe, expect, it, vi } from 'vitest'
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

describe('GET /api/dashboard/overview', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock()
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET()

    expect(res.status).toBe(401)
  })

  it('returns overview counts', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'dashboard_overview_view') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: {
                  active_applications: 7,
                  this_week_events_count: 3,
                  result_followup_needed_count: 2,
                },
                error: null,
              }),
            }),
          }),
        }
      }

      if (table === 'applications') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              gte: vi.fn().mockResolvedValue({
                count: 2,
                error: null,
              }),
            }),
          }),
        }
      }

      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data).toEqual({
      activeApplications: 7,
      newApplicationsThisWeek: 2,
      thisWeekEventsCount: 3,
      resultFollowupNeededCount: 2,
    })
  })
})
