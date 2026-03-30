import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from './route'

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

const params = Promise.resolve({ id: 'app-1' })

describe('POST /api/applications/[id]/stage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock()
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1/stage', {
      method: 'POST',
      body: JSON.stringify({ nextStage: 'first_interview' }),
    })
    const res = await POST(req, { params })

    expect(res.status).toBe(401)
  })

  it('returns 400 when nextStage is invalid', async () => {
    const supabase = makeSupabaseMock()
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1/stage', {
      method: 'POST',
      body: JSON.stringify({ nextStage: 'invalid-stage' }),
    })
    const res = await POST(req, { params })
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  it('returns 404 when application is not found', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: null, error: { code: 'PGRST116' } }),
          }),
        }),
      }),
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1/stage', {
      method: 'POST',
      body: JSON.stringify({ nextStage: 'first_interview' }),
    })
    const res = await POST(req, { params })

    expect(res.status).toBe(404)
  })

  it('updates stage, records history, and returns previous/next stage', async () => {
    const update = vi.fn().mockImplementation((updates: Record<string, unknown>) => {
      expect(updates.current_stage).toBe('first_interview')
      expect(updates.ended_at).toBeNull()
      expect(typeof updates.last_activity_at).toBe('string')
      expect(typeof updates.updated_at).toBe('string')

      return {
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ error: null }),
        }),
      }
    })

    const insertHistory = vi.fn().mockResolvedValue({ error: null })
    const insertActivity = vi.fn().mockResolvedValue({ error: null })

    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'applications') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: { id: 'app-1', current_stage: 'applied', user_id: 'user-123' },
                  error: null,
                }),
              }),
            }),
          }),
          update,
        }
      }

      if (table === 'application_stage_histories') {
        return {
          insert: insertHistory,
        }
      }

      if (table === 'activities') {
        return {
          insert: insertActivity,
        }
      }

      return {}
    })

    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1/stage', {
      method: 'POST',
      body: JSON.stringify({ nextStage: 'first_interview', memo: '면접 일정 확정' }),
    })
    const res = await POST(req, { params })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data).toEqual({
      applicationId: 'app-1',
      previousStage: 'applied',
      nextStage: 'first_interview',
    })
    expect(insertHistory).toHaveBeenCalledWith({
      application_id: 'app-1',
      changed_by: 'user-123',
      previous_stage: 'applied',
      next_stage: 'first_interview',
      memo: '면접 일정 확정',
    })
    expect(insertActivity).toHaveBeenCalledWith({
      user_id: 'user-123',
      type: 'stage_changed',
      title: '전형 단계가 변경됐어요',
      application_id: 'app-1',
    })
  })

  it('sets endedAt when moving to an ended stage', async () => {
    const update = vi.fn().mockImplementation((updates: Record<string, unknown>) => {
      expect(updates.current_stage).toBe('rejected')
      expect(typeof updates.ended_at).toBe('string')

      return {
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ error: null }),
        }),
      }
    })

    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'applications') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: { id: 'app-1', current_stage: 'first_interview', user_id: 'user-123' },
                  error: null,
                }),
              }),
            }),
          }),
          update,
        }
      }

      return {
        insert: vi.fn().mockResolvedValue({ error: null }),
      }
    })

    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1/stage', {
      method: 'POST',
      body: JSON.stringify({ nextStage: 'rejected' }),
    })
    const res = await POST(req, { params })

    expect(res.status).toBe(200)
  })
})
