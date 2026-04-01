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

describe('GET /api/dashboard/updates', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock()
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET(new NextRequest('http://localhost:3000/api/dashboard/updates'))

    expect(res.status).toBe(401)
  })

  it('returns recent activities', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'activities') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              order: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue({
                  data: [
                    {
                      id: 'activity-1',
                      title: '라인플러스 서류 합격',
                      body: '1차 면접 일정 확인 필요',
                      type: 'stage_changed',
                      created_at: '2026-03-31T07:00:00.000Z',
                      application_id: 'app-1',
                      applications: { company_name: '라인플러스', role_name: '프론트엔드' },
                    },
                  ],
                  error: null,
                }),
              }),
            }),
          }),
        }
      }

      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET(new NextRequest('http://localhost:3000/api/dashboard/updates?limit=3'))
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data).toEqual([
      {
        id: 'activity-1',
        title: '라인플러스 서류 합격',
        body: '1차 면접 일정 확인 필요',
        type: 'stage_changed',
        createdAt: '2026-03-31T07:00:00.000Z',
        applicationId: 'app-1',
        companyName: '라인플러스',
        roleName: '프론트엔드',
      },
    ])
  })
})
