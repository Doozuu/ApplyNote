import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

describe('GET /api/dashboard/today', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-31T09:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock()
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET()

    expect(res.status).toBe(401)
  })

  it('returns only today actions and preserves week schedule', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'schedule_events') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                gte: vi.fn().mockReturnValue({
                  lte: vi.fn().mockReturnValue({
                    order: vi.fn().mockResolvedValue({
                      data: [
                        {
                          id: 'event-1',
                          application_id: 'app-1',
                          title: '1차 면접',
                          type: 'interview',
                          start_at: '2026-03-31T05:00:00.000Z',
                          end_at: null,
                          all_day: false,
                          applications: { company_name: '라인플러스', role_name: '프론트엔드' },
                        },
                        {
                          id: 'event-2',
                          application_id: 'app-3',
                          title: '코딩 테스트',
                          type: 'coding_test',
                          start_at: '2026-04-01T05:00:00.000Z',
                          end_at: null,
                          all_day: false,
                          applications: { company_name: '카카오', role_name: '백엔드' },
                        },
                      ],
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          }),
        }
      }

      if (table === 'applications') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              not: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  order: vi.fn().mockReturnValue({
                    limit: vi.fn().mockResolvedValue({
                      data: [
                        {
                          id: 'app-2',
                          company_name: '토스',
                          role_name: '백엔드',
                          updated_at: '2026-03-27T09:00:00.000Z',
                        },
                      ],
                      error: null,
                    }),
                  }),
                }),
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
    expect(body.data.todayActions).toHaveLength(2)
    expect(body.data.todayActions[0].title).toBe('1차 면접')
    expect(body.data.weekSchedule).toHaveLength(2)
    expect(body.data.weekSchedule[0].companyName).toBe('라인플러스')
  })
})
