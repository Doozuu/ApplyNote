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

describe('GET /api/analytics/stages', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns stage counts', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({
          data: [
            { current_stage: 'offer', applied_at: '2026-03-10', created_at: '2026-03-10T09:00:00Z', ended_at: '2026-03-28T09:00:00Z' },
            { current_stage: 'first_interview', applied_at: '2026-03-20', created_at: '2026-03-20T09:00:00Z', ended_at: null },
            { current_stage: 'rejected', applied_at: '2026-03-25', created_at: '2026-03-25T09:00:00Z', ended_at: null },
          ],
          error: null,
        }),
      }),
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET(new NextRequest('http://localhost:3000/api/analytics/stages'))
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toEqual([
      { key: 'applied', label: '지원 완료', count: 3 },
      { key: 'document_pass', label: '서류 합격+', count: 2 },
      { key: 'test_or_assignment', label: '과제·테스트', count: 2 },
      { key: 'interview', label: '면접 진행', count: 2 },
      { key: 'offer', label: '최종 합격', count: 1 },
      { key: 'rejected', label: '불합격', count: 1 },
    ])
  })
})
