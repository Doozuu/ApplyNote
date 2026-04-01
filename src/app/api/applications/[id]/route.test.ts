import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, PATCH, DELETE } from './route'

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

import { createClient } from '@/lib/supabase/server'

const mockUser = { id: 'user-123', email: 'test@example.com' }

const mockApp = {
  id: 'app-1',
  company_name: '네이버',
  role_name: 'Frontend Engineer',
  company_group: null,
  industry: null,
  employment_type: null,
  source_platform: 'wanted',
  posting_url: null,
  posting_title: null,
  posting_summary: null,
  location: null,
  salary_info: null,
  current_stage: 'applied',
  result_status: 'pending',
  applied_at: null,
  deadline_at: null,
  result_announced_at: null,
  last_activity_at: '2026-03-28T10:00:00Z',
  ended_at: null,
  notes: null,
  created_at: '2026-03-28T10:00:00Z',
  updated_at: '2026-03-28T10:00:00Z',
  user_id: 'user-123',
}

function makeSupabaseMock() {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: mockUser }, error: null }),
    },
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
  }
}

const params = Promise.resolve({ id: 'app-1' })

describe('GET /api/applications/[id]', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock()
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: { message: 'Not auth' } })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1')
    const res = await GET(req, { params })
    expect(res.status).toBe(401)
  })

  it('returns 404 when application not found', async () => {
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

    const req = new NextRequest('http://localhost:3000/api/applications/app-1')
    const res = await GET(req, { params })
    expect(res.status).toBe(404)
  })

  it('returns application detail when found', async () => {
    const supabase = makeSupabaseMock()
    let callCount = 0
    supabase.from.mockImplementation((table: string) => {
      callCount++
      if (callCount === 1) {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({ data: mockApp, error: null }),
              }),
            }),
          }),
        }
      }
      if (table === 'application_stage_histories') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              order: vi.fn().mockResolvedValue({ data: [], error: null }),
            }),
          }),
        }
      }
      if (table === 'application_asset_links') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }
      }
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
      }
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1')
    const res = await GET(req, { params })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data.application.companyName).toBe('네이버')
  })
})

describe('PATCH /api/applications/[id]', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock()
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1', {
      method: 'PATCH',
      body: JSON.stringify({ notes: 'test' }),
    })
    const res = await PATCH(req, { params })
    expect(res.status).toBe(401)
  })

  it('updates application and returns updated data', async () => {
    const updatedApp = { ...mockApp, notes: '업데이트된 메모' }
    const supabase = makeSupabaseMock()
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: { current_stage: 'applied', result_status: 'pending' },
              error: null,
            }),
          }),
        }),
      }),
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            select: vi.fn().mockResolvedValue({ data: [updatedApp], error: null }),
          }),
        }),
      }),
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1', {
      method: 'PATCH',
      body: JSON.stringify({ notes: '업데이트된 메모' }),
    })
    const res = await PATCH(req, { params })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
  })

  it('returns 400 when payload is invalid', async () => {
    const supabase = makeSupabaseMock()
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1', {
      method: 'PATCH',
      body: JSON.stringify({ postingUrl: 'not-a-url' }),
    })
    const res = await PATCH(req, { params })
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  it('sets endedAt when updating to an ended stage', async () => {
    const updatedApp = { ...mockApp, current_stage: 'rejected', ended_at: '2026-03-30T10:00:00Z' }
    const update = vi.fn().mockImplementation((updates: Record<string, unknown>) => {
      expect(updates.current_stage).toBe('rejected')
      expect(typeof updates.ended_at).toBe('string')

      return {
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            select: vi.fn().mockResolvedValue({ data: [updatedApp], error: null }),
          }),
        }),
      }
    })

    const supabase = makeSupabaseMock()
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: { current_stage: 'applied', result_status: 'pending' },
              error: null,
            }),
          }),
        }),
      }),
      update,
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1', {
      method: 'PATCH',
      body: JSON.stringify({ currentStage: 'rejected' }),
    })
    const res = await PATCH(req, { params })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data.application.currentStage).toBe('rejected')
  })
})

describe('DELETE /api/applications/[id]', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock()
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1', { method: 'DELETE' })
    const res = await DELETE(req, { params })
    expect(res.status).toBe(401)
  })

  it('deletes application and returns success', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockReturnValue({
      delete: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            select: vi.fn().mockResolvedValue({ data: [{ id: 'app-1' }], error: null }),
          }),
        }),
      }),
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1', { method: 'DELETE' })
    const res = await DELETE(req, { params })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data.id).toBe('app-1')
  })

  it('returns 404 when application to delete is not found', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockReturnValue({
      delete: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            select: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
      }),
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/applications/app-1', { method: 'DELETE' })
    const res = await DELETE(req, { params })
    const body = await res.json()

    expect(res.status).toBe(404)
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('NOT_FOUND')
  })
})
