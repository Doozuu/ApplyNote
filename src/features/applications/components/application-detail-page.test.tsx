import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { ApplicationDetailPage } from './application-detail-page'

const { mockUpdateMutateAsync, mockCreateScheduleMutateAsync, mockToastSuccess, mockStageMutate } = vi.hoisted(() => ({
  mockUpdateMutateAsync: vi.fn(),
  mockCreateScheduleMutateAsync: vi.fn(),
  mockToastSuccess: vi.fn(),
  mockStageMutate: vi.fn(),
}))

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>{children}</a>
  ),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({}),
}))

vi.mock('../hooks/use-application-detail-query', () => ({
  useApplicationDetailQuery: vi.fn(),
}))

vi.mock('../hooks/use-update-application-stage-mutation', () => ({
  useUpdateApplicationStageMutation: () => ({
    mutate: mockStageMutate,
  }),
}))

vi.mock('../hooks/use-update-application-mutation', () => ({
  useUpdateApplicationMutation: () => ({
    mutateAsync: mockUpdateMutateAsync,
    isPending: false,
  }),
}))

vi.mock('../hooks/use-create-application-schedule-mutation', () => ({
  useCreateApplicationScheduleMutation: () => ({
    mutateAsync: mockCreateScheduleMutateAsync,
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
  linkedAssets: [
    {
      id: 'asset-1',
      title: '이력서_김지원.pdf',
      type: 'resume',
      externalUrl: null,
      fileUrl: 'https://example.com/resume.pdf',
      linkedAt: '2026-03-20T10:00:00Z',
      usageType: 'submitted',
    },
  ],
  scheduleEvents: [
    {
      id: 'event-1',
      title: '코딩테스트',
      type: 'coding_test',
      startAt: '2026-03-30T10:00:00Z',
      endAt: '2026-03-30T12:00:00Z',
      description: '프로그래머스 플랫폼',
      status: 'scheduled',
      allDay: false,
      stage: 'test_or_assignment',
    },
  ],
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

  it('changes stage from the dropdown and shows a success toast', async () => {
    const user = userEvent.setup()
    mockStageMutate.mockImplementation((_variables, options) => {
      options?.onSuccess?.()
    })

    render(<ApplicationDetailPage id="app-1" />)

    await user.click(screen.getByRole('button', { name: /지원 완료/i }))
    await user.click(screen.getByRole('button', { name: '1차 면접' }))

    await waitFor(() => {
      expect(mockStageMutate).toHaveBeenCalledWith(
        { id: 'app-1', nextStage: 'first_interview' },
        expect.objectContaining({
          onSuccess: expect.any(Function),
        }),
      )
      expect(mockToastSuccess).toHaveBeenCalledWith('단계가 "1차 면접"으로 변경되었어요')
    })
  })

  it('renders the prototype-aligned sections and hides removed panels', () => {
    render(<ApplicationDetailPage id="app-1" />)

    expect(screen.getByRole('button', { name: '알림' })).toBeInTheDocument()
    expect(screen.getByText('지원 자료')).toBeInTheDocument()
    expect(screen.getByText('메모')).toBeInTheDocument()
    expect(screen.getByText('일정 타임라인')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '회고' })).not.toBeInTheDocument()
    expect(screen.queryByText('단계 이력')).not.toBeInTheDocument()
    expect(screen.queryByText('상세 정보')).not.toBeInTheDocument()
    expect(screen.queryByText('빠른 액션')).not.toBeInTheDocument()
  })

  it('allows editing notes inline and saving them', async () => {
    const user = userEvent.setup()
    mockUpdateMutateAsync.mockResolvedValue({ success: true })

    render(<ApplicationDetailPage id="app-1" />)

    const textarea = screen.getByPlaceholderText('이 지원에 관한 메모를 자유롭게 작성하세요. 지원 동기, 준비 상황, 참고 사항 등을 기록해두면 도움이 됩니다.')
    await user.clear(textarea)
    await user.type(textarea, '업데이트된 메모')
    await user.click(screen.getByRole('button', { name: '저장' }))

    await waitFor(() => {
      expect(mockUpdateMutateAsync).toHaveBeenCalledWith({ id: 'app-1', notes: '업데이트된 메모' })
      expect(mockToastSuccess).toHaveBeenCalledWith('메모가 저장되었어요')
    })
  })

  it('creates a schedule from the add schedule modal', async () => {
    const user = userEvent.setup()
    mockCreateScheduleMutateAsync.mockResolvedValue({ success: true })

    render(<ApplicationDetailPage id="app-1" />)

    await user.click(screen.getByRole('button', { name: '+ 일정 추가' }))
    await user.type(screen.getByLabelText('날짜'), '2026-04-02')
    await user.type(screen.getByLabelText('시간'), '14:00')
    await user.type(screen.getByLabelText('장소 / 방식'), '온라인')
    await user.type(screen.getByLabelText('메모'), '사전 접속 필요')
    await user.click(screen.getByRole('button', { name: '추가' }))

    await waitFor(() => {
      expect(mockCreateScheduleMutateAsync).toHaveBeenCalledWith({
        applicationId: 'app-1',
        title: '코딩테스트',
        type: 'coding_test',
        startAt: new Date('2026-04-02T14:00:00').toISOString(),
        description: '온라인 · 사전 접속 필요',
        stage: 'applied',
      })
      expect(mockToastSuccess).toHaveBeenCalledWith('일정이 추가되었어요')
    })
  })
})
