import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { DELETE, PATCH } from './route'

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

describe('PATCH /api/events/[id]', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 400 when payload is invalid', async () => {
    const supabase = makeSupabaseMock()
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/events/event-1', {
      method: 'PATCH',
      body: JSON.stringify({ startAt: 'bad-date' }),
    })
    const res = await PATCH(req, { params })
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  it('updates an event and writes activity', async () => {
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
                      description: '회의실 변경',
                      start_at: '2026-04-01T15:00:00+09:00',
                      end_at: '2026-04-01T16:00:00+09:00',
                      all_day: false,
                      status: 'scheduled',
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

    const req = new NextRequest('http://localhost:3000/api/events/event-1', {
      method: 'PATCH',
      body: JSON.stringify({
        description: '회의실 변경',
        startAt: '2026-04-01T15:00:00+09:00',
        endAt: '2026-04-01T16:00:00+09:00',
        reminderOffsetDays: [1, 0],
      }),
    })
    const res = await PATCH(req, { params })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data.startAt).toBe('2026-04-01T15:00:00+09:00')
    expect(insertActivity).toHaveBeenCalledWith({
      user_id: 'user-123',
      type: 'event_updated',
      title: '일정이 수정됐어요',
      application_id: 'app-1',
      schedule_event_id: 'event-1',
    })
  })
})

describe('DELETE /api/events/[id]', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 404 when event is not found', async () => {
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

    const res = await DELETE(new NextRequest('http://localhost:3000/api/events/event-1', { method: 'DELETE' }), { params })

    expect(res.status).toBe(404)
  })

  it('deletes an owned event', async () => {
    const supabase = makeSupabaseMock()
    const deleteMock = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ error: null }),
      }),
    })

    supabase.from.mockImplementation((table: string) => {
      if (table === 'schedule_events') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({
                  data: { id: 'event-1', user_id: 'user-123' },
                  error: null,
                }),
              }),
            }),
          }),
          delete: deleteMock,
        }
      }
      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await DELETE(new NextRequest('http://localhost:3000/api/events/event-1', { method: 'DELETE' }), { params })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
  })
})
