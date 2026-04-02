import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CreateApplicationDialog } from './create-application-dialog'

const { mockCreateMutateAsync, mockLinkApplicationAssets, mockParsePostingUrl } = vi.hoisted(() => ({
  mockCreateMutateAsync: vi.fn(),
  mockLinkApplicationAssets: vi.fn(),
  mockParsePostingUrl: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}))

vi.mock('../hooks/use-create-application-mutation', () => ({
  useCreateApplicationMutation: () => ({
    mutateAsync: mockCreateMutateAsync,
    isPending: false,
  }),
}))

vi.mock('../hooks/use-assets-query', () => ({
  useAssetsQuery: () => ({
    data: [
      { id: 'asset-1', title: '이력서.pdf', type: 'resume', updatedAt: '2026-03-31T10:00:00Z' },
      { id: 'asset-2', title: '자기소개서', type: 'cover_letter', updatedAt: '2026-03-31T10:00:00Z' },
    ],
  }),
}))

vi.mock('../api/link-application-assets', () => ({
  linkApplicationAssets: (...args: unknown[]) => mockLinkApplicationAssets(...args),
}))

vi.mock('../api/parse-posting-url', () => ({
  parsePostingUrl: (...args: unknown[]) => mockParsePostingUrl(...args),
}))

describe('CreateApplicationDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('opens direct input when clicking manual input', async () => {
    const user = userEvent.setup()

    render(<CreateApplicationDialog open onClose={vi.fn()} />)

    expect(screen.getByText('공고 URL을 붙여넣으면 정보를 자동으로 가져올게요')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '직접 입력하기' }))

    expect(screen.getByText('기본 정보와 일정을 입력해요')).toBeInTheDocument()
    expect(screen.getByText('지원 자료 연결')).toBeInTheDocument()
    expect(screen.queryByText('기업 규모')).not.toBeInTheDocument()
    expect(screen.queryByText('산업군')).not.toBeInTheDocument()
  })

  it('shows parsed preview first and moves to direct input after confirmation', async () => {
    const user = userEvent.setup()
    mockParsePostingUrl.mockResolvedValue({
      success: true,
      data: {
        sourceUrl: 'https://example.com/job',
        companyName: '카카오',
        roleName: '백엔드 개발자',
        postingTitle: '카카오 | 백엔드 개발자',
        postingSummary: '대규모 시스템을 개발합니다.',
        deadlineAt: '2026-04-15',
        sourcePlatform: 'company_site',
        parserName: 'metadata-parser',
      },
    })

    render(<CreateApplicationDialog open onClose={vi.fn()} />)

    await user.type(screen.getByPlaceholderText('https://careers.example.com/jobs/...'), 'https://example.com/job')
    await user.click(screen.getByRole('button', { name: '공고 불러오기' }))

    expect(screen.getByText('공고를 불러왔어요')).toBeInTheDocument()
    expect(screen.getByText('내용을 확인하고 다음 단계로 이동해요')).toBeInTheDocument()
    expect(screen.getByText('카카오')).toBeInTheDocument()
    expect(screen.getByText('백엔드 개발자')).toBeInTheDocument()
    expect(screen.getByText('2026-04-15')).toBeInTheDocument()
    expect(screen.getByText('대규모 시스템을 개발합니다.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '다음 단계로 이동' }))

    expect(screen.getByDisplayValue('https://example.com/job')).toBeInTheDocument()
    expect(screen.getByDisplayValue('카카오')).toBeInTheDocument()
    expect(screen.getByDisplayValue('백엔드 개발자')).toBeInTheDocument()
    expect(screen.getByDisplayValue('2026-04-15')).toBeInTheDocument()
    expect(screen.getByDisplayValue('대규모 시스템을 개발합니다.')).toBeInTheDocument()
  })

  it('loads a sample posting link through the same parsing flow', async () => {
    const user = userEvent.setup()
    mockParsePostingUrl.mockResolvedValue({
      success: true,
      data: {
        sourceUrl: 'sample://kakao-backend',
        companyName: '카카오',
        roleName: '백엔드 개발자',
        postingTitle: '카카오 | 백엔드 개발자',
        postingSummary: '대규모 트래픽 환경에서 서비스 백엔드 API와 데이터 파이프라인을 설계하고 운영합니다.',
        deadlineAt: '2026-05-30',
        sourcePlatform: 'company_site',
        parserName: 'sample-parser',
      },
    })

    render(<CreateApplicationDialog open onClose={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: '카카오 백엔드' }))

    await waitFor(() => {
      expect(mockParsePostingUrl).toHaveBeenCalledWith('sample://kakao-backend')
    })

    expect(screen.getByText('공고를 불러왔어요')).toBeInTheDocument()
    expect(screen.getByText('카카오')).toBeInTheDocument()
    expect(screen.getByText('백엔드 개발자')).toBeInTheDocument()
    expect(screen.getByText('2026-05-30')).toBeInTheDocument()
  })

  it('creates application and links selected assets', async () => {
    const user = userEvent.setup()
    mockCreateMutateAsync.mockResolvedValue({ success: true, data: { id: 'app-1' } })
    mockLinkApplicationAssets.mockResolvedValue({ success: true })

    render(<CreateApplicationDialog open onClose={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: '직접 입력하기' }))
    await user.type(screen.getByLabelText(/회사명/), '카카오')
    await user.type(screen.getByLabelText(/직무명/), '백엔드 개발자')
    await user.selectOptions(screen.getByLabelText(/지원 플랫폼/), 'wanted')
    await user.selectOptions(screen.getByLabelText(/현재 단계/), 'applied')
    await user.click(screen.getByRole('button', { name: '이력서.pdf' }))
    await user.click(screen.getByRole('button', { name: '저장하기' }))

    await waitFor(() => {
      expect(mockCreateMutateAsync).toHaveBeenCalled()
      expect(mockLinkApplicationAssets).toHaveBeenCalledWith('app-1', ['asset-1'])
    })
  })
})
