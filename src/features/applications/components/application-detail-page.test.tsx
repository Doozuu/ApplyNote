import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { ApplicationDetailPage } from './application-detail-page'

const { mockPush, mockUpdateMutateAsync, mockDeleteMutateAsync, mockToastSuccess } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockUpdateMutateAsync: vi.fn(),
  mockDeleteMutateAsync: vi.fn(),
  mockToastSuccess: vi.fn(),
}))

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>{children}</a>
  ),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}))

vi.mock('../hooks/use-application-detail-query', () => ({
  useApplicationDetailQuery: vi.fn(),
}))

vi.mock('../hooks/use-update-application-stage-mutation', () => ({
  useUpdateApplicationStageMutation: () => ({
    mutate: vi.fn(),
  }),
}))

vi.mock('../hooks/use-update-application-mutation', () => ({
  useUpdateApplicationMutation: () => ({
    mutateAsync: mockUpdateMutateAsync,
    isPending: false,
  }),
}))

vi.mock('../hooks/use-delete-application-mutation', () => ({
  useDeleteApplicationMutation: () => ({
    mutateAsync: mockDeleteMutateAsync,
    isPending: false,
  }),
}))

vi.mock('sonner', () => ({
  toast: {
    success: mockToastSuccess,
  },
}))

import { useApplicationDetailQuery } from '../hooks/use-application-detail-query'

const mockDetailData = {
  application: {
    id: 'app-1',
    companyName: '카카오',
    roleName: '백엔드 개발자',
    companyGroup: 'large_enterprise',
    industry: '플랫폼 / 인터넷 서비스',
    employmentType: '정규직',
    sourcePlatform: 'wanted',
    postingUrl: 'https://careers.kakao.com/jobs/P-12345',
    postingTitle: null,
    postingSummary: '서비스 백엔드 개발',
    location: '성남',
    salaryInfo: null,
    currentStage: 'applied',
    resultStatus: 'pending',
    appliedAt: '2026-03-20',
    deadlineAt: '2026-03-30',
    resultAnnouncedAt: null,
    lastActivityAt: '2026-03-28T10:00:00Z',
    endedAt: null,
    notes: '기술 면접 준비 필요',
    createdAt: '2026-03-20T10:00:00Z',
    updatedAt: '2026-03-28T10:00:00Z',
  },
  stageHistories: [],
}

describe('ApplicationDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useApplicationDetailQuery).mockReturnValue({
      data: mockDetailData,
      isLoading: false,
      isError: false,
    } as never)
  })

  it('opens edit dialog with existing values and submits updates', async () => {
    const user = userEvent.setup()
    mockUpdateMutateAsync.mockResolvedValue({ success: true })

    render(<ApplicationDetailPage id="app-1" />)

    await user.click(screen.getByRole('button', { name: '편집' }))

    expect(screen.getByRole('heading', { name: '지원 정보 편집' })).toBeInTheDocument()
    expect(screen.getByDisplayValue('카카오')).toBeInTheDocument()
    expect(screen.getByDisplayValue('백엔드 개발자')).toBeInTheDocument()

    await user.clear(screen.getByLabelText('회사명'))
    await user.type(screen.getByLabelText('회사명'), '카카오엔터프라이즈')
    await user.click(screen.getByRole('button', { name: '저장' }))

    await waitFor(() => {
      expect(mockUpdateMutateAsync).toHaveBeenCalledWith({
        id: 'app-1',
        companyName: '카카오엔터프라이즈',
        roleName: '백엔드 개발자',
        companyGroup: 'large_enterprise',
        industry: '플랫폼 / 인터넷 서비스',
        employmentType: '정규직',
        sourcePlatform: 'wanted',
        postingUrl: 'https://careers.kakao.com/jobs/P-12345',
        currentStage: 'applied',
        resultStatus: 'pending',
        appliedAt: '2026-03-20',
        deadlineAt: '2026-03-30',
        notes: '기술 면접 준비 필요',
      })
      expect(mockToastSuccess).toHaveBeenCalledWith('지원 정보가 수정되었어요')
    })
  })

  it('confirms delete, deletes the application, and redirects to the list page', async () => {
    const user = userEvent.setup()
    mockDeleteMutateAsync.mockResolvedValue({ success: true })
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true))

    render(<ApplicationDetailPage id="app-1" />)

    await user.click(screen.getByRole('button', { name: '삭제' }))

    await waitFor(() => {
      expect(globalThis.confirm).toHaveBeenCalledWith('이 지원을 삭제하시겠어요? 삭제된 데이터는 복구할 수 없어요.')
      expect(mockDeleteMutateAsync).toHaveBeenCalledWith({ id: 'app-1' })
      expect(mockToastSuccess).toHaveBeenCalledWith('지원이 삭제되었어요')
      expect(mockPush).toHaveBeenCalledWith('/applications')
    })
  })
})
