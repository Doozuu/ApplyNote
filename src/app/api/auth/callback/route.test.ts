import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GET } from './route'

const { mockExchangeCodeForSession, mockVerifyOtp, mockCreateServerClient } = vi.hoisted(() => ({
  mockExchangeCodeForSession: vi.fn(),
  mockVerifyOtp: vi.fn(),
  mockCreateServerClient: vi.fn(),
}))

vi.mock('@supabase/ssr', () => ({
  createServerClient: mockCreateServerClient,
}))

beforeEach(() => {
  vi.clearAllMocks()
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key'
  mockCreateServerClient.mockReturnValue({
    auth: {
      exchangeCodeForSession: mockExchangeCodeForSession,
      verifyOtp: mockVerifyOtp,
    },
  })
})

describe('GET /api/auth/callback', () => {
  it('OAuth code를 세션으로 교환하고 기존 사용자를 대시보드로 보낸다', async () => {
    mockExchangeCodeForSession.mockResolvedValue({
      error: null,
      data: {
        user: {
          created_at: '2026-04-01T00:00:00.000Z',
          last_sign_in_at: '2026-04-02T00:00:00.000Z',
          app_metadata: { provider: 'google' },
        },
      },
    })

    const request = new Request('https://applynote.app/api/auth/callback?code=test-code')
    const response = await GET(request as never)

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('https://applynote.app/dashboard')
  })

  it('email provider의 code 콜백은 신규 사용자도 대시보드로 보낸다', async () => {
    mockExchangeCodeForSession.mockResolvedValue({
      error: null,
      data: {
        user: {
          created_at: '2026-04-02T00:00:00.000Z',
          last_sign_in_at: '2026-04-02T00:00:20.000Z',
          app_metadata: { provider: 'email' },
        },
      },
    })

    const request = new Request('https://applynote.app/api/auth/callback?code=email-code')
    const response = await GET(request as never)

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('https://applynote.app/dashboard')
  })

  it('매직 링크 token_hash를 검증하고 신규 사용자도 대시보드로 보낸다', async () => {
    mockVerifyOtp.mockResolvedValue({
      error: null,
      data: {
        user: {
          created_at: '2026-04-02T00:00:00.000Z',
          last_sign_in_at: '2026-04-02T00:00:20.000Z',
          app_metadata: { provider: 'email' },
        },
      },
    })

    const request = new Request(
      'https://applynote.app/api/auth/callback?token_hash=abc123&type=email'
    )
    const response = await GET(request as never)

    expect(mockVerifyOtp).toHaveBeenCalledWith({
      token_hash: 'abc123',
      type: 'email',
    })
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('https://applynote.app/dashboard')
  })

  it('만료된 매직 링크는 에러와 함께 로그인으로 돌려보낸다', async () => {
    mockVerifyOtp.mockResolvedValue({
      error: { message: 'expired' },
      data: { user: null },
    })

    const request = new Request(
      'https://applynote.app/api/auth/callback?token_hash=expired&type=email'
    )
    const response = await GET(request as never)

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe(
      'https://applynote.app/login?error=magic_link_expired'
    )
  })
})
