import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'

// Mock Supabase
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

import { createClient } from '@/lib/supabase/server'

const mockUser = { id: 'user-123', email: 'test@example.com' }

function makeSupabaseMock(overrides: Record<string, unknown> = {}) {
  const mock = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: mockUser }, error: null }),
    },
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    range: vi.fn().mockReturnThis(),
    ilike: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    not: vi.fn().mockReturnThis(),
    is: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    single: vi.fn().mockReturnThis(),
    ...overrides,
  }
  return mock
}

describe('GET /api/applications', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: { message: 'Not authenticated' } }),
      },
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('UNAUTHORIZED')
  })

  it('returns applications list with pagination meta', async () => {
    const mockApplications = [
      {
        id: 'app-1',
        company_name: '네이버',
        role_name: 'Frontend Engineer',
        current_stage: 'applied',
        result_status: 'pending',
        deadline_at: null,
        source_platform: 'wanted',
        industry: null,
        last_activity_at: '2026-03-28T10:00:00Z',
        ended_at: null,
        applied_at: null,
        company_group: null,
        created_at: '2026-03-28T10:00:00Z',
        updated_at: '2026-03-29T10:00:00Z',
      },
    ]

    const supabase = makeSupabaseMock()
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          order: vi.fn().mockReturnValue({
            range: vi.fn().mockResolvedValue({ data: mockApplications, error: null, count: 1 }),
          }),
        }),
      }),
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(Array.isArray(body.data)).toBe(true)
    expect(body.meta).toBeDefined()
    expect(body.meta.page).toBe(1)
    expect(body.meta.pageSize).toBe(20)
    expect(body.data[0].updatedAt).toBe('2026-03-29T10:00:00Z')
  })

  it('applies companyName, roleName, and multi stage/result filters', async () => {
    const order = vi.fn().mockReturnThis()
    const range = vi.fn().mockResolvedValue({ data: [], error: null, count: 0 })

    const supabase = makeSupabaseMock()
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          ilike: vi.fn().mockImplementation((column: string, value: string) => {
            if (column === 'company_name') {
              expect(value).toBe('%카카오%')
              return {
                ilike: vi.fn().mockImplementation((roleColumn: string, roleValue: string) => {
                  expect(roleColumn).toBe('role_name')
                  expect(roleValue).toBe('%백엔드%')
                  return {
                    in: vi.fn().mockImplementation((inColumn: string, inValues: string[]) => {
                      if (inColumn === 'current_stage') {
                        expect(inValues).toEqual(['applied', 'first_interview'])
                        return {
                          in: vi.fn().mockImplementation((resultColumn: string, resultValues: string[]) => {
                            expect(resultColumn).toBe('result_status')
                            expect(resultValues).toEqual(['pending', 'failed'])
                            return { order, range }
                          }),
                        }
                      }
                      return { order, range }
                    }),
                  }
                }),
              }
            }
            return { order, range }
          }),
        }),
      }),
    })

    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest(
      'http://localhost:3000/api/applications?companyName=%EC%B9%B4%EC%B9%B4%EC%98%A4&roleName=%EB%B0%B1%EC%97%94%EB%93%9C&currentStages=applied&currentStages=first_interview&resultStatuses=pending&resultStatuses=failed'
    )

    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
  })
})

describe('POST /api/applications', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: { message: 'Not authenticated' } }),
      },
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications', {
      method: 'POST',
      body: JSON.stringify({ companyName: '네이버', roleName: 'FE' }),
    })
    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('UNAUTHORIZED')
  })

  it('returns 400 when companyName is missing', async () => {
    const supabase = makeSupabaseMock()
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications', {
      method: 'POST',
      body: JSON.stringify({ roleName: 'FE' }),
    })
    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  it('returns 400 when roleName is missing', async () => {
    const supabase = makeSupabaseMock()
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications', {
      method: 'POST',
      body: JSON.stringify({ companyName: '네이버' }),
    })
    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  it('creates application and activity, returns 201', async () => {
    const newApp = {
      id: 'app-new',
      company_name: '네이버',
      role_name: 'Frontend Engineer',
      current_stage: 'planned',
      result_status: 'pending',
      source_platform: 'other',
      deadline_at: null,
      industry: null,
      last_activity_at: null,
      ended_at: null,
      applied_at: null,
      company_group: null,
      created_at: '2026-03-30T10:00:00Z',
      updated_at: '2026-03-30T10:00:00Z',
    }

    const insertMock = vi.fn().mockResolvedValue({ data: [newApp], error: null })
    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'applications') {
        return { insert: vi.fn().mockReturnValue({ select: vi.fn().mockResolvedValue({ data: [newApp], error: null }) }) }
      }
      if (table === 'activities') {
        return { insert: insertMock }
      }
      return supabase
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName: '네이버',
        roleName: 'Frontend Engineer',
        sourcePlatform: 'wanted',
        currentStage: 'applied',
      }),
    })
    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(201)
    expect(body.success).toBe(true)
    expect(body.data.companyName).toBe('네이버')
  })
})
