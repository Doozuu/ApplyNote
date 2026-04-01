import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from './route'

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

import { createClient } from '@/lib/supabase/server'

const mockUser = { id: 'user-123', email: 'test@example.com' }
const params = Promise.resolve({ id: 'event-1' })

function makeSupabaseMock() {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: mockUser }, error: null }),
    },
    from: vi.fn(),
  }
}

describe('POST /api/events/[id]/complete', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock()
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await POST(
      new NextRequest('http://localhost:3000/api/events/event-1/complete', { method: 'POST' }),
      { params },
    )

    expect(res.status).toBe(401)
  })

  it('returns 404 when owned event is not found', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'schedule_events') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({ data: null, error: { message: 'Not found' } }),
              }),
            }),
          }),
        }
      }

      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await POST(
      new NextRequest('http://localhost:3000/api/events/event-1/complete', { method: 'POST' }),
      { params },
    )

    expect(res.status).toBe(404)
  })

  it('marks an owned event as completed', async () => {
    const insertActivity = vi.fn().mockResolvedValue({ error: null })
    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'schedule_events') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({
                  data: { id: 'event-1', user_id: 'user-123', application_id: 'app-1' },
                  error: null,
                }),
              }),
            }),
          }),
          update: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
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
                      status: 'completed',
                      reminder_offset_days: [1, 0],
                    },
                  ],
                  error: null,
                }),
              }),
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

    const res = await POST(
      new NextRequest('http://localhost:3000/api/events/event-1/complete', { method: 'POST' }),
      { params },
    )
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data.status).toBe('completed')
    expect(insertActivity).toHaveBeenCalledWith({
      user_id: 'user-123',
      type: 'event_updated',
      title: '일정을 완료했어요',
      application_id: 'app-1',
      schedule_event_id: 'event-1',
    })
  })
})
