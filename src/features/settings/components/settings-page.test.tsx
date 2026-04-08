import { render, screen, waitFor } from '@testing-library/react'
import { within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsPage } from './settings-page'

const { mockPush, mockRefresh, mockToastSuccess, mockToastError } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockRefresh: vi.fn(),
  mockToastSuccess: vi.fn(),
  mockToastError: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}))

vi.mock('@/features/notifications/components/notification-bell', () => ({
  NotificationBell: () => <button type="button" aria-label="알림">알림</button>,
}))

vi.mock('sonner', () => ({
  toast: {
    success: mockToastSuccess,
    error: mockToastError,
  },
}))

describe('SettingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ success: true }),
      }),
    )
  })

  it('saves edited name through the profile API', async () => {
    const user = userEvent.setup()

    render(
      <SettingsPage
        initialName="김지원"
        email="jiwon@example.com"
        authProvider="google"
        hasSeenDashboardGuide
      />,
    )

    await user.click(screen.getAllByRole('button', { name: '수정' })[0])
    await user.clear(screen.getByLabelText('이름'))
    await user.type(screen.getByLabelText('이름'), '김코덱스')
    await user.click(screen.getByRole('button', { name: '저장' }))

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        '/api/profile',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ name: '김코덱스' }),
        }),
      )
    })

    expect(mockToastSuccess).toHaveBeenCalledWith('이름이 저장되었어요')
    expect(mockRefresh).toHaveBeenCalled()
  })

  it('resets dashboard guide visibility', async () => {
    const user = userEvent.setup()

    render(
      <SettingsPage
        initialName="김지원"
        email="jiwon@example.com"
        authProvider="google"
        hasSeenDashboardGuide
      />,
    )

    await user.click(screen.getByRole('button', { name: '가이드 다시 보기' }))

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        '/api/profile',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ hasSeenDashboardGuide: false }),
        }),
      )
    })

    expect(screen.getByText('다음 대시보드 진입 시 가이드가 다시 열립니다')).toBeInTheDocument()
  })

  it('deletes the account through the profile API', async () => {
    const user = userEvent.setup()

    render(
      <SettingsPage
        initialName="김지원"
        email="jiwon@example.com"
        authProvider="google"
        hasSeenDashboardGuide
      />,
    )

    await user.click(screen.getByRole('button', { name: '회원 탈퇴' }))
    await user.click(screen.getByRole('button', { name: '탈퇴하기' }))

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        '/api/profile',
        expect.objectContaining({
          method: 'DELETE',
          credentials: 'include',
        }),
      )
    })

    expect(mockToastSuccess).toHaveBeenCalledWith('회원 탈퇴가 완료되었어요')
    expect(mockPush).toHaveBeenCalledWith('/login')
    expect(mockRefresh).toHaveBeenCalled()
  })

  it('renders email as the login method when the account uses email sign-in', () => {
    render(
      <SettingsPage
        initialName="김지원"
        email="jiwon@example.com"
        authProvider="email"
        hasSeenDashboardGuide
      />,
    )

    const loginMethodLabel = screen.getByText('로그인 방식')
    const loginMethodRow = loginMethodLabel.closest('div')?.parentElement

    expect(loginMethodRow).not.toBeNull()
    expect(within(loginMethodRow as HTMLElement).getByText('이메일')).toBeInTheDocument()
  })
})
