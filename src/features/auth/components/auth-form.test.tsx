import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthForm } from './auth-form'

const { mockReplace, mockGetUser, mockSignInWithOAuth } = vi.hoisted(() => ({
  mockReplace: vi.fn(),
  mockGetUser: vi.fn(),
  mockSignInWithOAuth: vi.fn(),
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
    },
  }),
}))

global.fetch = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  mockGetUser.mockResolvedValue({ data: { user: null } })
})

describe('AuthForm', () => {
  it('이메일 입력 필드와 매직 링크 버튼이 렌더링된다', () => {
    render(<AuthForm />)
    expect(screen.getByPlaceholderText('이메일 주소 입력')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /이메일로 시작하기/ })).toBeInTheDocument()
  })

  it('Google 로그인 버튼이 렌더링된다', () => {
    render(<AuthForm />)
    expect(screen.getByRole('button', { name: /Google로 계속하기/ })).toBeInTheDocument()
  })

  it('매직 링크 발송 성공 시 sent 상태로 전환된다', async () => {
    ;(fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    })

    render(<AuthForm />)
    await userEvent.type(screen.getByPlaceholderText('이메일 주소 입력'), 'test@example.com')
    await userEvent.click(screen.getByRole('button', { name: /이메일로 시작하기/ }))

    await waitFor(() =>
      expect(screen.getByText('이메일을 확인해주세요')).toBeInTheDocument()
    )
  })

  it('이메일 형식 오류 시 에러를 표시한다', async () => {
    render(<AuthForm />)
    await userEvent.type(screen.getByPlaceholderText('이메일 주소 입력'), 'invalid-email')
    await userEvent.click(screen.getByRole('button', { name: /이메일로 시작하기/ }))

    expect(await screen.findByText('유효한 이메일을 입력해주세요.')).toBeInTheDocument()
  })
})
