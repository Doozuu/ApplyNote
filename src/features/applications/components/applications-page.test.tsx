import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { ApplicationsPage } from './applications-page'

const { mockPush, mockSearchParams, mockUpdateApplicationMutate, mockDeleteApplicationMutateAsync, mockApplicationsData, mockToastSuccess, mockToastError } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockSearchParams: new URLSearchParams('scope=active'),
  mockUpdateApplicationMutate: vi.fn(),
  mockDeleteApplicationMutateAsync: vi.fn(),
  mockToastSuccess: vi.fn(),
  mockToastError: vi.fn(),
  mockApplicationsData: { items: [], meta: { total: 0, page: 1, pageSize: 10 } },
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => '/applications',
  useSearchParams: () => mockSearchParams,
}))

vi.mock('../hooks/use-applications-query', () => ({
  useApplicationsQuery: () => ({
    data: mockApplicationsData,
    isLoading: false,
    isError: false,
  }),
}))

vi.mock('../hooks/use-update-application-stage-mutation', () => ({
  useUpdateApplicationStageMutation: () => ({
    mutate: vi.fn(),
  }),
}))

vi.mock('../hooks/use-delete-application-mutation', () => ({
  useDeleteApplicationMutation: () => ({
    mutateAsync: mockDeleteApplicationMutateAsync,
  }),
}))

vi.mock('sonner', () => ({
  toast: {
    success: mockToastSuccess,
    error: mockToastError,
  },
}))

vi.mock('../hooks/use-update-application-mutation', () => ({
  useUpdateApplicationMutation: () => ({
    mutate: mockUpdateApplicationMutate,
  }),
}))

vi.mock('./applications-table', () => ({
  ApplicationsTable: ({
    onResultClick,
    onDeleteClick,
  }: {
    onResultClick?: (id: string, currentResult: 'pending', e: React.MouseEvent) => void
    onDeleteClick?: (id: string) => void
  }) => (
    <>
      <button
        type="button"
        onClick={(e) => onResultClick?.('app-1', 'pending', e)}
      >
        table
      </button>
      <button
        type="button"
        onClick={() => onDeleteClick?.('app-1')}
      >
        delete
      </button>
    </>
  ),
}))

vi.mock('./create-application-dialog', () => ({
  CreateApplicationDialog: () => null,
}))

vi.mock('./stage-change-dropdown', () => ({
  StageChangeDropdown: () => null,
}))

vi.mock('./result-change-dropdown', () => ({
  ResultChangeDropdown: ({ onSelect }: { onSelect: (result: 'passed') => void }) => (
    <button type="button" onClick={() => onSelect('passed')}>
      result-dropdown
    </button>
  ),
}))

vi.mock('@/features/notifications/components/notification-bell', () => ({
  NotificationBell: () => <button type="button" aria-label="알림">알림</button>,
}))

describe('ApplicationsPage filters', () => {
  beforeEach(() => {
    mockPush.mockReset()
    mockUpdateApplicationMutate.mockReset()
    mockDeleteApplicationMutateAsync.mockReset()
    mockToastSuccess.mockReset()
    mockToastError.mockReset()
    mockApplicationsData.items = []
    mockApplicationsData.meta = { total: 0, page: 1, pageSize: 10 }
    ;['scope', 'q', 'companyName', 'roleName', 'currentStages', 'resultStatuses', 'page'].forEach((key) => {
      mockSearchParams.delete(key)
    })
    mockSearchParams.set('scope', 'active')
  })

  it('opens the filter panel and applies company, role, stage, and result filters', async () => {
    const user = userEvent.setup()

    render(<ApplicationsPage />)

    await user.click(screen.getByRole('button', { name: '필터' }))
    await user.type(screen.getByLabelText('회사명'), '카카오')
    await user.type(screen.getByLabelText('직무명'), '백엔드')
    await user.click(screen.getByRole('checkbox', { name: '지원 완료' }))
    await user.click(screen.getByRole('checkbox', { name: '1차 면접' }))
    await user.click(screen.getByRole('checkbox', { name: '결과 대기' }))
    await user.click(screen.getByRole('checkbox', { name: '불합격' }))
    await user.click(screen.getByRole('button', { name: '적용' }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        '/applications?scope=active&companyName=%EC%B9%B4%EC%B9%B4%EC%98%A4&roleName=%EB%B0%B1%EC%97%94%EB%93%9C&currentStages=applied&currentStages=first_interview&resultStatuses=pending&resultStatuses=failed',
      )
    })
  })

  it('resets active filters and removes filter params from the URL', async () => {
    const user = userEvent.setup()
    mockSearchParams.set('companyName', '카카오')
    mockSearchParams.set('roleName', '백엔드')
    mockSearchParams.append('currentStages', 'applied')
    mockSearchParams.append('resultStatuses', 'pending')

    render(<ApplicationsPage />)

    await user.click(screen.getByRole('button', { name: '필터' }))
    await user.click(screen.getByRole('button', { name: '초기화' }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/applications?scope=active')
    })
  })

  it('clears the search query with a single click on the clear button', async () => {
    const user = userEvent.setup()
    mockSearchParams.set('q', '카카오')

    render(<ApplicationsPage />)

    expect(screen.getByDisplayValue('카카오')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '검색어 삭제' }))

    await waitFor(() => {
      expect(screen.getByPlaceholderText('회사명 검색')).toHaveValue('')
      expect(mockPush).toHaveBeenCalledWith('/applications?scope=active')
    })
  })

  it('handles delete errors without unhandled rejection and shows an error toast', async () => {
    const user = userEvent.setup()
    mockDeleteApplicationMutateAsync.mockRejectedValue(new Error('지원 항목을 찾을 수 없습니다.'))
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<ApplicationsPage />)

    await user.click(screen.getByRole('button', { name: 'delete' }))

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith('지원 항목을 찾을 수 없습니다.')
    })
  })

  it('opens the result dropdown and updates the result status', async () => {
    const user = userEvent.setup()

    render(<ApplicationsPage />)

    await user.click(screen.getByRole('button', { name: 'table' }))
    await user.click(screen.getByRole('button', { name: 'result-dropdown' }))

    expect(mockUpdateApplicationMutate).toHaveBeenCalledWith(
      { id: 'app-1', resultStatus: 'passed' },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
  })

  it('shows pagination and moves to the next page', async () => {
    const user = userEvent.setup()
    mockApplicationsData.meta = { total: 21, page: 1, pageSize: 10 }

    render(<ApplicationsPage />)

    expect(screen.getByText('1 / 3')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '다음' }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/applications?scope=active&page=2')
    })
  })
})
