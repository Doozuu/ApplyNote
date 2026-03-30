import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from './route'

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

import { createClient } from '@/lib/supabase/server'

const mockSignUp = vi.fn()
const mockSupabase = { auth: { signUp: mockSignUp } }

beforeEach(() => {
  vi.clearAllMocks()
  ;(createClient as ReturnType<typeof vi.fn>).mockResolvedValue(mockSupabase)
})

function makeRequest(body: unknown) {
  return new Request('http://localhost/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/auth/signup', () => {
  it('유효한 데이터로 회원가입 성공 시 201 반환', async () => {
    mockSignUp.mockResolvedValue({
      data: { user: { id: 'user-1', email: 'test@example.com' } },
      error: null,
    })

    const res = await POST(makeRequest({ email: 'test@example.com', password: 'password123' }))
    expect(res.status).toBe(201)
  })

  it('이메일 누락 시 400 반환', async () => {
    const res = await POST(makeRequest({ password: 'password123' }))
    expect(res.status).toBe(400)
  })

  it('비밀번호 6자 미만 시 400 반환', async () => {
    const res = await POST(makeRequest({ email: 'test@example.com', password: '123' }))
    expect(res.status).toBe(400)
  })

  it('Supabase 오류 시 400 반환', async () => {
    mockSignUp.mockResolvedValue({
      data: { user: null },
      error: { message: 'User already registered' },
    })

    const res = await POST(makeRequest({ email: 'exists@example.com', password: 'password123' }))
    expect(res.status).toBe(400)
  })
})
