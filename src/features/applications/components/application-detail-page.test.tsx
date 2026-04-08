import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { ApplicationDetailPage } from './application-detail-page'

const {
  mockUpdateMutateAsync,
  mockCreateScheduleMutateAsync,
  mockUpdateEventMutateAsync,
  mockDeleteEventMutateAsync,
  mockToastSuccess,
  mockStageMutate,
  mockLinkApplicationAssets,
  mockUnlinkAssetFromApplications,
  mockCreateSignedAssetUrl,
  mockCreateAssetMutateAsync,
  mockAssetUpdateMutateAsync,
} = vi.hoisted(() => ({
  mockUpdateMutateAsync: vi.fn(),
  mockCreateScheduleMutateAsync: vi.fn(),
  mockUpdateEventMutateAsync: vi.fn(),
  mockDeleteEventMutateAsync: vi.fn(),
  mockToastSuccess: vi.fn(),
  mockStageMutate: vi.fn(),
  mockLinkApplicationAssets: vi.fn(),
  mockUnlinkAssetFromApplications: vi.fn(),
  mockCreateSignedAssetUrl: vi.fn(),
  mockCreateAssetMutateAsync: vi.fn(),
  mockAssetUpdateMutateAsync: vi.fn(),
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

vi.mock('../hooks/use-assets-query', () => ({
  useAssetsQuery: () => ({
    data: [
      { id: 'asset-1', title: '이력서_김지원.pdf', type: 'resume', updatedAt: '2026-03-28T10:00:00Z' },
      { id: 'asset-2', title: '카카오 지원 자소서', type: 'cover_letter', updatedAt: '2026-03-29T10:00:00Z' },
      { id: 'asset-3', title: '1차 면접 복기', type: 'interview_note', updatedAt: '2026-03-30T10:00:00Z' },
    ],
  }),
}))

vi.mock('../api/link-application-assets', () => ({
  linkApplicationAssets: mockLinkApplicationAssets,
}))

vi.mock('../hooks/use-create-application-schedule-mutation', () => ({
  useCreateApplicationScheduleMutation: () => ({
    mutateAsync: mockCreateScheduleMutateAsync,
    isPending: false,
  }),
}))

vi.mock('@/features/events/hooks/use-update-event-mutation', () => ({
  useUpdateEventMutation: () => ({
    mutateAsync: mockUpdateEventMutateAsync,
    isPending: false,
  }),
}))

vi.mock('@/features/events/hooks/use-delete-event-mutation', () => ({
  useDeleteEventMutation: () => ({
    mutateAsync: mockDeleteEventMutateAsync,
    isPending: false,
  }),
}))

vi.mock('@/features/materials/hooks/use-asset-detail-query', () => ({
  useAssetDetailQuery: (id: string | null) => ({
    data: id
      ? {
          asset: {
            id,
            type: id === 'asset-2' ? 'cover_letter' : id === 'asset-3' ? 'interview_note' : 'resume',
            title: id === 'asset-2' ? '카카오 지원 자소서' : id === 'asset-3' ? '1차 면접 복기' : '이력서_김지원.pdf',
            fileUrl: id === 'asset-1' ? 'user-123/resume.pdf' : null,
            externalUrl: null,
            contentText:
              id === 'asset-3'
                ? JSON.stringify({
                    interviewDate: '2026-03-28',
                    interviewStage: '1차 면접',
                    review: '기술 질문 비중이 높았다.',
                    nextSteps: '네트워크 복습이 필요하다.',
                  })
                : null,
            versionLabel: null,
            sourceAssetId: null,
            createdAt: '2026-03-28T10:00:00Z',
            updatedAt: '2026-03-29T10:00:00Z',
            tags: [],
          },
          linkedApplications: [],
          coverLetterItems:
            id === 'asset-2'
              ? [
                  {
                    id: 'item-1',
                    question: '지원 동기',
                    answer: '카카오 서비스에 기여하고 싶습니다.',
                    sortOrder: 0,
                  },
                ]
              : [],
        }
      : undefined,
    isLoading: false,
  }),
}))

vi.mock('@/features/materials/hooks/use-update-asset-mutation', () => ({
  useUpdateAssetMutation: () => ({
    mutateAsync: mockAssetUpdateMutateAsync,
    isPending: false,
  }),
}))

vi.mock('@/features/materials/hooks/use-create-asset-mutation', () => ({
  useCreateAssetMutation: () => ({
    mutateAsync: mockCreateAssetMutateAsync,
    isPending: false,
  }),
}))

vi.mock('@/features/materials/api/upload-asset-file', () => ({
  uploadAssetFile: vi.fn(),
}))

vi.mock('@/features/materials/api/create-signed-asset-url', () => ({
  createSignedAssetUrl: mockCreateSignedAssetUrl,
}))

vi.mock('@/features/materials/api/unlink-asset-from-applications', () => ({
  unlinkAssetFromApplications: mockUnlinkAssetFromApplications,
}))

vi.mock('@/features/notifications/components/notification-bell', () => ({
  NotificationBell: () => <button type="button" aria-label="알림">알림</button>,
}))

vi.mock('@tanstack/react-query', async () => {
  const actual = await vi.importActual('@tanstack/react-query')
  return {
    ...actual,
    useQueryClient: () => ({
      invalidateQueries: vi.fn().mockResolvedValue(undefined),
    }),
  }
})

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
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    mockCreateSignedAssetUrl.mockResolvedValue('https://signed.example.com/resume.pdf')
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

    const companyNameInput = screen.getByLabelText(/회사명/)
    await user.clear(companyNameInput)
    await user.type(companyNameInput, '카카오엔터프라이즈')
    await user.click(screen.getByRole('button', { name: '저장' }))

    await waitFor(() => {
      expect(mockUpdateMutateAsync).toHaveBeenCalledWith({
        id: 'app-1',
        companyName: '카카오엔터프라이즈',
        roleName: '백엔드 개발자',
        employmentType: '정규직',
        sourcePlatform: 'wanted',
        postingUrl: 'https://careers.kakao.com/jobs/P-12345',
        currentStage: 'applied',
        resultStatus: 'pending',
        appliedAt: '2026-03-20',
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

  it('shows create cards when there are no linked assets and opens the write mode from the card', async () => {
    const user = userEvent.setup()
    vi.mocked(useApplicationDetailQuery).mockReturnValue({
      data: {
        ...mockDetailData,
        linkedAssets: [],
      },
      isLoading: false,
      isError: false,
    } as never)

    render(<ApplicationDetailPage id="app-1" />)

    expect(screen.getByRole('button', { name: /글 작성/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /파일 업로드/i })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /글 작성/i }))

    expect(screen.getByRole('dialog', { name: '자료 추가' })).toBeInTheDocument()
    expect(screen.getByLabelText('작성 유형')).toBeInTheDocument()
    expect(screen.queryByLabelText('파일 업로드 입력')).not.toBeInTheDocument()
  })

  it('opens the upload mode from the upload card and shows the small add button when assets exist', async () => {
    const user = userEvent.setup()

    render(<ApplicationDetailPage id="app-1" />)

    const materialsSection = screen.getByText('지원 자료').closest('section')
    expect(materialsSection).not.toBeNull()
    expect(within(materialsSection as HTMLElement).getByRole('button', { name: '추가' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /글 작성/i })).not.toBeInTheDocument()

    await user.click(within(materialsSection as HTMLElement).getByRole('button', { name: '추가' }))

    expect(await screen.findByRole('dialog', { name: '자료 추가' })).toBeInTheDocument()
    expect(screen.getByLabelText('파일 업로드 입력')).toBeInTheDocument()
    expect(screen.queryByLabelText('작성 유형')).not.toBeInTheDocument()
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
    const dateInput = screen.getByLabelText('시작 날짜')
    const timeInput = screen.getByLabelText('시작 시간')
    await user.clear(dateInput)
    await user.type(dateInput, '2026-04-02')
    await user.clear(timeInput)
    await user.type(timeInput, '14:00')
    await user.type(screen.getByLabelText('장소 / 방식'), '온라인')
    await user.type(screen.getByLabelText('메모'), '사전 접속 필요')
    const scheduleDialog = screen.getByRole('dialog', { name: '일정 추가' })
    await user.click(within(scheduleDialog).getByRole('button', { name: '추가' }))

    await waitFor(() => {
      expect(mockCreateScheduleMutateAsync).toHaveBeenCalledWith({
        applicationId: 'app-1',
        title: '코테/과제',
        type: 'coding_test',
        startAt: new Date('2026-04-02T14:00:00').toISOString(),
        endAt: undefined,
        description: '온라인 · 사전 접속 필요',
        stage: 'test_or_assignment',
      })
      expect(mockToastSuccess).toHaveBeenCalledWith('일정이 추가되었어요')
    })
  })

  it('edits a schedule from the timeline modal', async () => {
    const user = userEvent.setup()
    mockUpdateEventMutateAsync.mockResolvedValue({ success: true })

    render(<ApplicationDetailPage id="app-1" />)

    await user.click(screen.getByRole('button', { name: '수정' }))

    expect(screen.getByRole('heading', { name: '일정 수정' })).toBeInTheDocument()

    const timeInput = screen.getByLabelText('시작 시간')
    await user.clear(timeInput)
    await user.type(timeInput, '15:30')

    const memoInput = screen.getByLabelText('메모')
    await user.clear(memoInput)
    await user.type(memoInput, '테스트 환경 확인')

    await user.click(screen.getByRole('button', { name: '저장' }))

    await waitFor(() => {
      expect(mockUpdateEventMutateAsync).toHaveBeenCalledWith({
        id: 'event-1',
        input: {
          title: '코테/과제',
          type: 'coding_test',
          startAt: new Date('2026-03-30T15:30:00').toISOString(),
          endAt: '2026-03-30T12:00:00.000Z',
          description: '프로그래머스 플랫폼 · 테스트 환경 확인',
          stage: 'test_or_assignment',
        },
      })
      expect(mockToastSuccess).toHaveBeenCalledWith('일정이 수정되었어요')
    })
  })

  it('deletes a schedule from the timeline', async () => {
    const user = userEvent.setup()
    mockDeleteEventMutateAsync.mockResolvedValue({ success: true })

    render(<ApplicationDetailPage id="app-1" />)

    await user.click(screen.getByRole('button', { name: '삭제' }))

    await waitFor(() => {
      expect(mockDeleteEventMutateAsync).toHaveBeenCalledWith('event-1')
      expect(mockToastSuccess).toHaveBeenCalledWith('일정이 삭제되었어요')
    })
  })

  it('links assets from the asset link modal', async () => {
    const user = userEvent.setup()
    mockLinkApplicationAssets.mockResolvedValue({ success: true })

    render(<ApplicationDetailPage id="app-1" />)

    await user.click(screen.getByRole('button', { name: '연결' }))
    await user.click(screen.getByRole('button', { name: '카카오 지원 자소서' }))
    await user.click(screen.getByRole('button', { name: '연결 저장' }))

    await waitFor(() => {
      expect(mockLinkApplicationAssets).toHaveBeenCalledWith('app-1', ['asset-2'])
      expect(mockToastSuccess).toHaveBeenCalledWith('지원 자료가 연결되었어요')
    })
  })

  it('opens the linked asset with the same viewer modal', async () => {
    const user = userEvent.setup()

    render(<ApplicationDetailPage id="app-1" />)

    await user.click(screen.getByRole('button', { name: /이력서_김지원.pdf/i }))

    expect(screen.getByRole('dialog', { name: '파일 미리보기' })).toBeInTheDocument()
  })

  it('unlinks an asset from the application detail page', async () => {
    const user = userEvent.setup()
    mockUnlinkAssetFromApplications.mockResolvedValue({ success: true })

    render(<ApplicationDetailPage id="app-1" />)

    await user.click(screen.getByRole('button', { name: '연결 해제' }))

    await waitFor(() => {
      expect(mockUnlinkAssetFromApplications).toHaveBeenCalledWith('asset-1', ['app-1'])
      expect(mockToastSuccess).toHaveBeenCalledWith('지원 자료 연결이 해제되었어요')
    })
  })
})
