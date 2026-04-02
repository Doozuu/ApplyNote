import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MaterialsPage } from './materials-page'
import type { AssetListItem, AssetType } from '../types'

const baseAssets: AssetListItem[] = [
  {
    id: 'asset-1',
    type: 'resume',
    title: 'Frontend Resume v3',
    fileUrl: 'https://example.com/resume.pdf',
    externalUrl: null,
    versionLabel: null,
    updatedAt: '2026-03-28T10:00:00Z',
    usedCount: 4,
    tags: ['백엔드'],
  },
  {
    id: 'asset-2',
    type: 'cover_letter',
    title: '네이버 FE 자기소개서',
    fileUrl: null,
    externalUrl: null,
    versionLabel: null,
    updatedAt: '2026-03-29T10:00:00Z',
    usedCount: 2,
    tags: ['자소서'],
  },
  {
    id: 'asset-3',
    type: 'interview_note',
    title: '카카오 1차 면접 복기',
    fileUrl: null,
    externalUrl: null,
    versionLabel: null,
    updatedAt: '2026-03-27T10:00:00Z',
    usedCount: 1,
    tags: ['면접'],
  },
  {
    id: 'asset-4',
    type: 'portfolio',
    title: 'https://portfolio.example.com/me',
    fileUrl: null,
    externalUrl: 'https://portfolio.example.com/me',
    versionLabel: null,
    updatedAt: '2026-03-26T10:00:00Z',
    usedCount: 1,
    tags: ['포트폴리오'],
  },
]

const {
  mockCreateAssetMutateAsync,
  mockDeleteAssetMutateAsync,
  mockDuplicateAssetMutateAsync,
  mockLinkAssetMutateAsync,
  mockUpdateAssetMutateAsync,
  mockUploadAssetFile,
  mockCreateSignedAssetUrl,
} = vi.hoisted(() => ({
  mockCreateAssetMutateAsync: vi.fn(),
  mockDeleteAssetMutateAsync: vi.fn(),
  mockDuplicateAssetMutateAsync: vi.fn(),
  mockLinkAssetMutateAsync: vi.fn(),
  mockUpdateAssetMutateAsync: vi.fn(),
  mockUploadAssetFile: vi.fn(),
  mockCreateSignedAssetUrl: vi.fn(),
}))

vi.mock('../hooks/use-assets-list-query', () => ({
  useAssetsListQuery: (params?: { type?: AssetType; q?: string; sortBy?: 'updated_at' | 'title'; order?: 'asc' | 'desc' }) => {
    let assets = [...baseAssets]
    if (params?.type) assets = assets.filter((asset) => asset.type === params.type)
    if (params?.q) assets = assets.filter((asset) => asset.title.toLowerCase().includes(params.q!.toLowerCase()))
    if (params?.sortBy === 'title') {
      assets.sort((a, b) => a.title.localeCompare(b.title, 'ko'))
      if (params.order === 'desc') assets.reverse()
    }

    return {
      data: {
        data: assets,
        meta: {
          page: 1,
          pageSize: 20,
          total: assets.length,
        },
      },
      isLoading: false,
    }
  },
}))

vi.mock('../hooks/use-asset-detail-query', () => ({
  useAssetDetailQuery: (id: string | null) => ({
    data: id
      ? {
          asset: {
            id,
            type: id === 'asset-2' ? 'cover_letter' : id === 'asset-3' ? 'interview_note' : 'resume',
            title:
              id === 'asset-2' ? '네이버 FE 자기소개서' : id === 'asset-3' ? '카카오 1차 면접 복기' : 'Frontend Resume v3',
            fileUrl: id === 'asset-1' ? 'https://example.com/resume.pdf' : null,
            externalUrl: null,
            contentText:
              id === 'asset-3'
                ? JSON.stringify({
                    interviewDate: '2026-03-22',
                    interviewStage: '1차 면접',
                    review: '시스템 설계 질문이 많았다.',
                    nextSteps: '캐시 무효화 전략을 더 정리한다.',
                  })
                : null,
            versionLabel: null,
            sourceAssetId: null,
            createdAt: '2026-03-28T10:00:00Z',
            updatedAt: '2026-03-29T10:00:00Z',
            tags: id === 'asset-1' ? ['백엔드'] : id === 'asset-2' ? ['자소서'] : ['면접'],
          },
          linkedApplications: [
            {
              applicationId: 'app-1',
              companyName: '네이버',
              roleName: 'Frontend Engineer',
              usageType: 'submitted',
            },
          ],
          coverLetterItems:
            id === 'asset-2'
              ? [
                  {
                    id: 'item-1',
                    question: '지원 동기',
                    answer: '문제를 구조적으로 해결하는 일을 좋아합니다.',
                    sortOrder: 0,
                  },
                ]
              : [],
        }
      : undefined,
    isLoading: false,
  }),
}))

vi.mock('@/features/applications/hooks/use-applications-query', () => ({
  useApplicationsQuery: () => ({
    data: {
      items: [
        { id: 'app-1', companyName: '네이버', roleName: 'Frontend Engineer' },
        { id: 'app-2', companyName: '카카오', roleName: 'Backend Engineer' },
      ],
    },
    isLoading: false,
  }),
}))

vi.mock('../hooks/use-create-asset-mutation', () => ({
  useCreateAssetMutation: () => ({
    mutateAsync: mockCreateAssetMutateAsync,
    isPending: false,
  }),
}))

vi.mock('../hooks/use-delete-asset-mutation', () => ({
  useDeleteAssetMutation: () => ({
    mutateAsync: mockDeleteAssetMutateAsync,
    isPending: false,
  }),
}))

vi.mock('../hooks/use-duplicate-asset-mutation', () => ({
  useDuplicateAssetMutation: () => ({
    mutateAsync: mockDuplicateAssetMutateAsync,
    isPending: false,
  }),
}))

vi.mock('../hooks/use-link-asset-to-applications-mutation', () => ({
  useLinkAssetToApplicationsMutation: () => ({
    mutateAsync: mockLinkAssetMutateAsync,
    isPending: false,
  }),
}))

vi.mock('../hooks/use-update-asset-mutation', () => ({
  useUpdateAssetMutation: () => ({
    mutateAsync: mockUpdateAssetMutateAsync,
    isPending: false,
  }),
}))

vi.mock('../api/upload-asset-file', () => ({
  uploadAssetFile: mockUploadAssetFile,
}))

vi.mock('../api/create-signed-asset-url', () => ({
  createSignedAssetUrl: mockCreateSignedAssetUrl,
}))

vi.mock('@/features/notifications/components/notification-bell', () => ({
  NotificationBell: () => <button type="button" aria-label="알림">알림</button>,
}))

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
  },
}))

describe('MaterialsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUploadAssetFile.mockResolvedValue('user-123/123456789-resume.pdf')
    mockCreateSignedAssetUrl.mockResolvedValue('https://signed.example.com/resume.pdf')
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true))
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        blob: vi.fn().mockResolvedValue(new Blob(['resume'])),
      }),
    )
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn().mockReturnValue('blob:resume'),
      revokeObjectURL: vi.fn(),
    })
  })

  it('renders asset cards with actions and tags', () => {
    render(<MaterialsPage />)

    expect(screen.getByText('Frontend Resume v3')).toBeInTheDocument()
    expect(screen.getAllByText('링크 자료').length).toBeGreaterThan(0)
    expect(screen.queryByText('https://portfolio.example.com/me')).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: '재사용' }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: '열기' }).length).toBeGreaterThan(0)
    expect(screen.getAllByText('# 백엔드').length).toBeGreaterThan(0)
  })

  it('filters cards by search and tab', async () => {
    const user = userEvent.setup()

    render(<MaterialsPage />)

    await user.click(screen.getByRole('tab', { name: /자기소개서/i }))
    expect(screen.getByText('네이버 FE 자기소개서')).toBeInTheDocument()
    expect(screen.queryByText('Frontend Resume v3')).not.toBeInTheDocument()

    await user.type(screen.getByPlaceholderText('자료 검색...'), '네이버')
    expect(screen.getByText('네이버 FE 자기소개서')).toBeInTheDocument()
  })

  it('filters cards by tag', async () => {
    const user = userEvent.setup()

    render(<MaterialsPage />)

    await user.click(screen.getByRole('button', { name: '# 자소서' }))
    expect(screen.getByText('네이버 FE 자기소개서')).toBeInTheDocument()
    expect(screen.queryByText('Frontend Resume v3')).not.toBeInTheDocument()
    expect(screen.queryByText('카카오 1차 면접 복기')).not.toBeInTheDocument()
  })

  it('shows pagination when there are more than 6 assets', async () => {
    const user = userEvent.setup()

    baseAssets.push(
      {
        id: 'asset-5',
        type: 'document',
        title: '추가 자료 1',
        fileUrl: null,
        externalUrl: null,
        versionLabel: null,
        updatedAt: '2026-03-25T10:00:00Z',
        usedCount: 0,
        tags: [],
      },
      {
        id: 'asset-6',
        type: 'document',
        title: '추가 자료 2',
        fileUrl: null,
        externalUrl: null,
        versionLabel: null,
        updatedAt: '2026-03-24T10:00:00Z',
        usedCount: 0,
        tags: [],
      },
      {
        id: 'asset-7',
        type: 'document',
        title: '추가 자료 3',
        fileUrl: null,
        externalUrl: null,
        versionLabel: null,
        updatedAt: '2026-03-23T10:00:00Z',
        usedCount: 0,
        tags: [],
      },
    )

    render(<MaterialsPage />)

    expect(screen.getByText('1 / 2')).toBeInTheDocument()
    expect(screen.queryByText('추가 자료 3')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '다음' }))

    expect(screen.getByText('2 / 2')).toBeInTheDocument()
    expect(screen.getByText('추가 자료 3')).toBeInTheDocument()

    baseAssets.splice(4)
  })

  it('creates an uploaded asset with tags and linked application', async () => {
    const user = userEvent.setup()
    mockCreateAssetMutateAsync.mockResolvedValue({ success: true })

    render(<MaterialsPage />)

    await user.click(screen.getByRole('button', { name: '새 자료 추가' }))
    await user.upload(screen.getByLabelText('파일 업로드 입력'), new File(['resume'], 'resume.pdf', { type: 'application/pdf' }))
    await user.selectOptions(screen.getByLabelText('자료 유형'), 'resume')
    await user.clear(screen.getByLabelText('자료 이름'))
    await user.type(screen.getByLabelText('자료 이름'), 'Backend Resume v1')
    await user.selectOptions(screen.getByLabelText('연결된 지원 (선택)'), 'app-1')
    await user.type(screen.getByLabelText('태그 (선택)'), '백엔드, 2026 상반기')
    await user.click(screen.getByRole('button', { name: '저장' }))

    await waitFor(() => {
      expect(mockCreateAssetMutateAsync).toHaveBeenCalledWith({
        type: 'resume',
        title: 'Backend Resume v1',
        fileUrl: 'user-123/123456789-resume.pdf',
        tags: ['백엔드', '2026 상반기'],
        linkedApplicationIds: ['app-1'],
      })
    })
  })

  it('prevents duplicate upload requests while an asset is being created', async () => {
    const user = userEvent.setup()
    let resolveUpload: ((path: string) => void) | undefined
    mockUploadAssetFile.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveUpload = resolve
        }),
    )
    mockCreateAssetMutateAsync.mockResolvedValue({ success: true })

    render(<MaterialsPage />)

    await user.click(screen.getByRole('button', { name: '새 자료 추가' }))
    await user.upload(screen.getByLabelText('파일 업로드 입력'), new File(['resume'], 'resume.pdf', { type: 'application/pdf' }))
    await user.clear(screen.getByLabelText('자료 이름'))
    await user.type(screen.getByLabelText('자료 이름'), '중복 방지 테스트')

    const saveButton = screen.getByRole('button', { name: '저장' })
    await user.click(saveButton)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: '저장 중...' })).toBeDisabled()
    })

    await user.click(screen.getByRole('button', { name: '저장 중...' }))

    expect(mockUploadAssetFile).toHaveBeenCalledTimes(1)

    if (resolveUpload) {
      resolveUpload('user-123/123456789-resume.pdf')
    }

    await waitFor(() => {
      expect(mockCreateAssetMutateAsync).toHaveBeenCalledTimes(1)
    })
  })

  it('creates cover letter items in write mode', async () => {
    const user = userEvent.setup()
    mockCreateAssetMutateAsync.mockResolvedValue({ success: true })

    render(<MaterialsPage />)

    await user.click(screen.getByRole('button', { name: '새 자료 추가' }))
    await user.click(screen.getByRole('button', { name: /새로 작성/i }))
    await user.selectOptions(screen.getByLabelText('작성 유형'), 'cover_letter')
    await user.type(screen.getByLabelText('제목'), '카카오 백엔드 자기소개서')
    await user.type(screen.getByLabelText('질문 1'), '지원 동기')
    await user.type(screen.getByLabelText('답변 1'), '사용자에게 닿는 제품을 만들고 싶습니다.')
    await user.click(screen.getByRole('button', { name: '저장' }))

    await waitFor(() => {
      expect(mockCreateAssetMutateAsync).toHaveBeenCalledWith({
        type: 'cover_letter',
        title: '카카오 백엔드 자기소개서',
        tags: [],
        linkedApplicationIds: [],
        coverLetterItems: [
          {
            question: '지원 동기',
            answer: '사용자에게 닿는 제품을 만들고 싶습니다.',
          },
        ],
      })
    })
  })

  it('opens viewer and can reuse an asset by linking it to applications', async () => {
    const user = userEvent.setup()
    mockLinkAssetMutateAsync.mockResolvedValue({ success: true })

    render(<MaterialsPage />)

    await user.click(screen.getAllByRole('button', { name: '열기' })[0])
    expect(screen.getByRole('dialog', { name: '파일 미리보기' })).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: '재사용' })[0])
    await waitFor(() => {
      expect(screen.getByLabelText('네이버 · Frontend Engineer')).toBeChecked()
    })
    await user.click(screen.getByLabelText('카카오 · Backend Engineer'))
    await user.click(screen.getByLabelText('네이버 · Frontend Engineer'))
    await user.click(screen.getByRole('button', { name: '연결 저장' }))

    await waitFor(() => {
      expect(mockLinkAssetMutateAsync).toHaveBeenCalledWith({
        assetId: 'asset-1',
        applicationIds: ['app-2'],
        unlinkApplicationIds: ['app-1'],
      })
    })
  })

  it('shows cover letter content in the viewer for written assets', async () => {
    const user = userEvent.setup()

    render(<MaterialsPage />)

    await user.click(screen.getAllByRole('button', { name: '열기' })[1])

    expect(screen.getByRole('dialog', { name: '자기소개서 보기' })).toBeInTheDocument()
    expect(screen.getByText('지원 동기')).toBeInTheDocument()
    expect(screen.getByText('문제를 구조적으로 해결하는 일을 좋아합니다.')).toBeInTheDocument()
  })

  it('opens the same viewer modal when clicking a card', async () => {
    const user = userEvent.setup()

    render(<MaterialsPage />)

    await user.click(screen.getByRole('button', { name: '네이버 FE 자기소개서 열기' }))

    expect(screen.getByRole('dialog', { name: '자기소개서 보기' })).toBeInTheDocument()
  })

  it('edits a written cover letter in the viewer', async () => {
    const user = userEvent.setup()
    mockUpdateAssetMutateAsync.mockResolvedValue({ id: 'asset-2' })

    render(<MaterialsPage />)

    await user.click(screen.getAllByRole('button', { name: '열기' })[1])
    await user.click(screen.getByRole('button', { name: '수정' }))
    await user.clear(screen.getByLabelText('자료 제목 수정'))
    await user.type(screen.getByLabelText('자료 제목 수정'), '네이버 FE 자기소개서 수정본')
    await user.clear(screen.getByLabelText('질문 수정 1'))
    await user.type(screen.getByLabelText('질문 수정 1'), '새 지원 동기')
    await user.clear(screen.getByLabelText('답변 수정 1'))
    await user.type(screen.getByLabelText('답변 수정 1'), '수정된 답변입니다.')
    await user.click(screen.getByRole('button', { name: '저장' }))

    await waitFor(() => {
      expect(mockUpdateAssetMutateAsync).toHaveBeenCalledWith({
        id: 'asset-2',
        input: {
          title: '네이버 FE 자기소개서 수정본',
          coverLetterItems: [
            {
              question: '새 지원 동기',
              answer: '수정된 답변입니다.',
            },
          ],
        },
      })
    })
  })

  it('shows interview note content in the viewer for written assets', async () => {
    const user = userEvent.setup()

    render(<MaterialsPage />)

    await user.click(screen.getAllByRole('button', { name: '열기' })[2])

    expect(screen.getByRole('dialog', { name: '면접 노트 보기' })).toBeInTheDocument()
    expect(screen.getByText('시스템 설계 질문이 많았다.')).toBeInTheDocument()
    expect(screen.getByText('캐시 무효화 전략을 더 정리한다.')).toBeInTheDocument()
  })

  it('downloads the opened asset from its signed url', async () => {
    const user = userEvent.setup()
    const appendChildSpy = vi.spyOn(document.body, 'appendChild')
    const removeChildSpy = vi.spyOn(document.body, 'removeChild')

    render(<MaterialsPage />)

    await user.click(screen.getAllByRole('button', { name: '열기' })[0])
    await user.click(screen.getByRole('button', { name: '다운로드' }))

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('https://signed.example.com/resume.pdf')
      expect(URL.createObjectURL).toHaveBeenCalled()
      expect(appendChildSpy).toHaveBeenCalled()
      expect(removeChildSpy).toHaveBeenCalled()
    })
  })

  it('opens card menu and deletes an asset', async () => {
    const user = userEvent.setup()
    mockDeleteAssetMutateAsync.mockResolvedValue({ id: 'asset-1' })

    render(<MaterialsPage />)

    await user.click(screen.getByRole('button', { name: 'Frontend Resume v3 메뉴 열기' }))
    await user.click(screen.getByRole('button', { name: '삭제' }))

    await waitFor(() => {
      expect(global.confirm).toHaveBeenCalledWith('이 자료를 삭제할까요?')
      expect(mockDeleteAssetMutateAsync).toHaveBeenCalledWith('asset-1')
    })
  })

  it('duplicates an asset from the card menu', async () => {
    const user = userEvent.setup()
    mockDuplicateAssetMutateAsync.mockResolvedValue({ id: 'asset-1-copy' })

    render(<MaterialsPage />)

    await user.click(screen.getByRole('button', { name: 'Frontend Resume v3 메뉴 열기' }))
    await user.click(screen.getByRole('button', { name: '복제' }))

    await waitFor(() => {
      expect(mockDuplicateAssetMutateAsync).toHaveBeenCalledWith({
        id: 'asset-1',
        newTitle: 'Frontend Resume v3 복사본',
      })
    })
  })
})
