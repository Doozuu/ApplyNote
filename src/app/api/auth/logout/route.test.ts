import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from './route'

vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))
import { createClient } from '@/lib/supabase/server'

const mockSignOut = vi.fn()
const mockSupabase = { auth: { signOut: mockSignOut } }

beforeEach(() => {
  vi.clearAllMocks()
  ;(createClient as ReturnType<typeof vi.fn>).mockResolvedValue(mockSupabase)
})

describe('POST /api/auth/logout', () => {
  it('로그아웃 성공 시 200 반환', async () => {
    mockSignOut.mockResolvedValue({ error: null })
    const req = new Request('http://localhost/api/auth/logout', { method: 'POST' })
    const res = await POST(req)
    expect(res.status).toBe(200)
  })

  it('Supabase 오류 시에도 200 반환', async () => {
    mockSignOut.mockResolvedValue({ error: { message: 'error' } })
    const req = new Request('http://localhost/api/auth/logout', { method: 'POST' })
    const res = await POST(req)
    expect(res.status).toBe(200)
  })
})
