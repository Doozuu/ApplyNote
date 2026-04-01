import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from './route'

vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))
import { createClient } from '@/lib/supabase/server'

const mockSignInWithOtp = vi.fn()
const mockGetUser = vi.fn()
const mockSupabase = { auth: { getUser: mockGetUser, signInWithOtp: mockSignInWithOtp } }

beforeEach(() => {
  vi.clearAllMocks()
  mockGetUser.mockResolvedValue({ data: { user: null } })
  ;(createClient as ReturnType<typeof vi.fn>).mockResolvedValue(mockSupabase)
})

function makeRequest(body: unknown) {
  return new Request('http://localhost/api/auth/magic-link', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/auth/magic-link', () => {
  it('유효한 이메일로 요청 시 200 반환', async () => {
    mockSignInWithOtp.mockResolvedValue({ error: null })
    const res = await POST(makeRequest({ email: 'test@example.com' }))
    expect(res.status).toBe(200)
  })

  it('이미 같은 이메일로 로그인된 경우 매직 링크를 보내지 않음', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { email: 'Test@Example.com' } } })
    const res = await POST(makeRequest({ email: 'test@example.com' }))
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.alreadyAuthenticated).toBe(true)
    expect(mockSignInWithOtp).not.toHaveBeenCalled()
  })

  it('이메일 누락 시 400 반환', async () => {
    const res = await POST(makeRequest({}))
    expect(res.status).toBe(400)
  })

  it('유효하지 않은 이메일 시 400 반환', async () => {
    const res = await POST(makeRequest({ email: 'not-an-email' }))
    expect(res.status).toBe(400)
  })

  it('Supabase 오류 시 500 반환', async () => {
    mockSignInWithOtp.mockResolvedValue({ error: { message: 'rate limit exceeded' } })
    const res = await POST(makeRequest({ email: 'test@example.com' }))
    expect(res.status).toBe(500)
  })
})
