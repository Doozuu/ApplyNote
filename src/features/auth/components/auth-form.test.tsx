import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthForm } from './auth-form'

const {
  mockReplace,
  mockGetUser,
  mockSignInWithOAuth,
  mockSignInWithOtp,
  mockVerifyOtp,
} = vi.hoisted(() => ({
  mockReplace: vi.fn(),
  mockGetUser: vi.fn(),
  mockSignInWithOAuth: vi.fn(),
  mockSignInWithOtp: vi.fn(),
  mockVerifyOtp: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
  }),
}))

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: mockGetUser,
      signInWithOAuth: mockSignInWithOAuth,
      signInWithOtp: mockSignInWithOtp,
      verifyOtp: mockVerifyOtp,
    },
  }),
}))

beforeEach(() => {
  vi.clearAllMocks()
  mockGetUser.mockResolvedValue({ data: { user: null } })
  mockSignInWithOtp.mockResolvedValue({ error: null })
  mockVerifyOtp.mockResolvedValue({ error: null })
})

describe('AuthForm', () => {
  it('Google 로그인 버튼이 렌더링된다', () => {
    render(<AuthForm />)
    expect(screen.getByRole('button', { name: /Google로 계속하기/ })).toBeInTheDocument()
  })

  it('Google 로그인 버튼 클릭 시 OAuth 로그인을 시작한다', async () => {
    render(<AuthForm />)
    await userEvent.click(screen.getByRole('button', { name: /Google로 계속하기/ }))

    await waitFor(() =>
      expect(mockSignInWithOAuth).toHaveBeenCalledWith({
        provider: 'google',
        options: { redirectTo: 'http://localhost:3000/api/auth/callback' },
      }),
    )
  })

  it('이메일 OTP를 전송한다', async () => {
    render(<AuthForm />)

    await userEvent.type(screen.getByLabelText('이메일'), 'hello@example.com')
    await userEvent.click(screen.getByRole('button', { name: /인증 코드 받기/ }))

    await waitFor(() =>
      expect(mockSignInWithOtp).toHaveBeenCalledWith({
        email: 'hello@example.com',
      }),
    )

    expect(screen.getByText('인증 코드를 입력해주세요')).toBeInTheDocument()
    expect(screen.getByText('hello@example.com')).toBeInTheDocument()
  })

  it('이메일 OTP를 검증하고 대시보드로 이동한다', async () => {
    render(<AuthForm />)

    await userEvent.type(screen.getByLabelText('이메일'), 'hello@example.com')
    await userEvent.click(screen.getByRole('button', { name: /인증 코드 받기/ }))
    await userEvent.type(screen.getByLabelText('인증 코드'), '12345678')
    await userEvent.click(screen.getByRole('button', { name: /로그인하기/ }))

    await waitFor(() =>
      expect(mockVerifyOtp).toHaveBeenCalledWith({
        email: 'hello@example.com',
        token: '12345678',
        type: 'email',
      }),
    )

    expect(mockReplace).toHaveBeenCalledWith('/dashboard')
  })

  it('이미 로그인된 사용자는 대시보드로 이동시킨다', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } } })

    render(<AuthForm />)

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/dashboard'))
  })
})
