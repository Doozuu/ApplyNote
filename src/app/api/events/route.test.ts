import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'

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

describe('GET /api/events', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock()
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET(new NextRequest('http://localhost:3000/api/events'))

    expect(res.status).toBe(401)
  })

  it('returns 400 when from is invalid', async () => {
    const supabase = makeSupabaseMock()
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET(new NextRequest('http://localhost:3000/api/events?from=bad-date'))
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  it('returns filtered events ordered by start time', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'schedule_events') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              gte: vi.fn().mockReturnValue({
                lte: vi.fn().mockReturnValue({
                  eq: vi.fn().mockReturnValue({
                    eq: vi.fn().mockReturnValue({
                      eq: vi.fn().mockReturnValue({
                        order: vi.fn().mockResolvedValue({
                          data: [
                            {
                              id: 'event-1',
                              application_id: 'app-1',
                              type: 'interview',
                              stage: 'first_interview',
                              title: '네이버 1차 면접',
                              description: 'Zoom 링크 확인',
                              start_at: '2026-04-01T14:00:00+09:00',
                              end_at: '2026-04-01T15:00:00+09:00',
                              all_day: false,
                              status: 'scheduled',
                              reminder_offset_days: [3, 1, 0],
                              applications: {
                                company_name: '네이버',
                                role_name: '프론트엔드',
                              },
                            },
                          ],
                          error: null,
                        }),
                      }),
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

    const res = await GET(
      new NextRequest(
        'http://localhost:3000/api/events?from=2026-04-01T00:00:00+09:00&to=2026-04-30T23:59:59+09:00&applicationId=app-1&type=interview&status=scheduled',
      ),
    )
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data[0]).toEqual({
      id: 'event-1',
      applicationId: 'app-1',
      type: 'interview',
      stage: 'first_interview',
      title: '네이버 1차 면접',
      description: 'Zoom 링크 확인',
      startAt: '2026-04-01T14:00:00+09:00',
      endAt: '2026-04-01T15:00:00+09:00',
      allDay: false,
      status: 'scheduled',
      reminderOffsetDays: [3, 1, 0],
      companyName: '네이버',
      roleName: '프론트엔드',
    })
  })
})

describe('POST /api/events', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock()
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/events', {
      method: 'POST',
      body: JSON.stringify({
        applicationId: 'app-1',
        type: 'interview',
        title: '네이버 1차 면접',
        startAt: '2026-04-01T14:00:00+09:00',
      }),
    })
    const res = await POST(req)

    expect(res.status).toBe(401)
  })

  it('returns 400 when payload is invalid', async () => {
    const supabase = makeSupabaseMock()
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/events', {
      method: 'POST',
      body: JSON.stringify({
        type: 'nope',
        title: '',
        startAt: 'bad-date',
      }),
    })
    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  it('creates an event and activity', async () => {
    const insertActivity = vi.fn().mockResolvedValue({ error: null })
    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'applications') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({
                  data: { id: 'app-1', user_id: 'user-123' },
                  error: null,
                }),
              }),
            }),
          }),
        }
      }

      if (table === 'schedule_events') {
        return {
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockResolvedValue({
              data: [
                {
                  id: 'event-1',
                  application_id: 'app-1',
                  type: 'interview',
                  stage: 'first_interview',
                  title: '네이버 1차 면접',
                  description: 'Zoom 링크 확인',
                  start_at: '2026-04-01T14:00:00+09:00',
                  end_at: '2026-04-01T15:00:00+09:00',
                  all_day: false,
                  status: 'scheduled',
                  reminder_offset_days: [3, 1, 0],
                },
              ],
              error: null,
            }),
          }),
        }
      }

      if (table === 'activities') {
        return { insert: insertActivity }
      }

      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/events', {
      method: 'POST',
      body: JSON.stringify({
        applicationId: 'app-1',
        type: 'interview',
        stage: 'first_interview',
        title: '네이버 1차 면접',
        description: 'Zoom 링크 확인',
        startAt: '2026-04-01T14:00:00+09:00',
        endAt: '2026-04-01T15:00:00+09:00',
        allDay: false,
        reminderOffsetDays: [3, 1, 0],
      }),
    })
    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(201)
    expect(body.success).toBe(true)
    expect(body.data.applicationId).toBe('app-1')
    expect(insertActivity).toHaveBeenCalledWith({
      user_id: 'user-123',
      type: 'event_created',
      title: '일정이 추가됐어요',
      application_id: 'app-1',
      schedule_event_id: 'event-1',
    })
  })
})
