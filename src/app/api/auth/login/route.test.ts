import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from './route'

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

import { createClient } from '@/lib/supabase/server'

const mockSignIn = vi.fn()
const mockSupabase = { auth: { signInWithPassword: mockSignIn } }

beforeEach(() => {
  vi.clearAllMocks()
  ;(createClient as ReturnType<typeof vi.fn>).mockResolvedValue(mockSupabase)
})

function makeRequest(body: unknown) {
  return new Request('http://localhost/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/auth/login', () => {
  it('유효한 자격증명으로 로그인 성공 시 200 반환', async () => {
    mockSignIn.mockResolvedValue({
      data: { user: { id: 'user-1', email: 'test@example.com' }, session: {} },
      error: null,
    })

    const res = await POST(makeRequest({ email: 'test@example.com', password: 'password123' }))
    expect(res.status).toBe(200)
  })

  it('이메일 누락 시 400 반환', async () => {
    const res = await POST(makeRequest({ password: 'password123' }))
    expect(res.status).toBe(400)
  })

  it('잘못된 자격증명 시 401 반환', async () => {
    mockSignIn.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials' },
    })

    const res = await POST(makeRequest({ email: 'test@example.com', password: 'wrongpass' }))
    expect(res.status).toBe(401)
  })
})
