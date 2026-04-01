import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from './route'

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

import { createClient } from '@/lib/supabase/server'

const mockUser = { id: 'user-123', email: 'test@example.com' }
const params = Promise.resolve({ id: 'app-1' })

function makeSupabaseMock() {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: mockUser }, error: null }),
    },
    from: vi.fn(),
  }
}

describe('POST /api/applications/[id]/schedule', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock()
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1/schedule', {
      method: 'POST',
      body: JSON.stringify({ title: '코딩테스트', type: 'coding_test', startAt: '2026-04-01T10:00:00.000Z' }),
    })
    const res = await POST(req, { params })

    expect(res.status).toBe(401)
  })

  it('returns 400 when payload is invalid', async () => {
    const supabase = makeSupabaseMock()
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1/schedule', {
      method: 'POST',
      body: JSON.stringify({ title: '', type: 'nope', startAt: 'bad-date' }),
    })
    const res = await POST(req, { params })
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  it('creates a schedule event and activity', async () => {
    const insertActivity = vi.fn().mockResolvedValue({ error: null })
    const insertedEvent = {
      id: 'event-1',
      title: '코딩테스트',
      type: 'coding_test',
      start_at: '2026-04-01T10:00:00.000Z',
      end_at: '2026-04-01T12:00:00.000Z',
      description: '프로그래머스',
      status: 'scheduled',
      all_day: false,
      stage: 'test_or_assignment',
    }

    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'applications') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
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
            select: vi.fn().mockResolvedValue({ data: [insertedEvent], error: null }),
          }),
        }
      }

      if (table === 'activities') {
        return { insert: insertActivity }
      }

      return {}
    })

    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1/schedule', {
      method: 'POST',
      body: JSON.stringify({
        title: '코딩테스트',
        type: 'coding_test',
        startAt: '2026-04-01T10:00:00.000Z',
        endAt: '2026-04-01T12:00:00.000Z',
        description: '프로그래머스',
        stage: 'test_or_assignment',
      }),
    })
    const res = await POST(req, { params })
    const body = await res.json()

    expect(res.status).toBe(201)
    expect(body.success).toBe(true)
    expect(body.data.title).toBe('코딩테스트')
    expect(insertActivity).toHaveBeenCalledWith({
      user_id: 'user-123',
      type: 'event_created',
      title: '일정이 추가됐어요',
      application_id: 'app-1',
      schedule_event_id: 'event-1',
    })
  })
})
