import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CalendarPage } from './calendar-page'

const {
  mockCreateEventMutateAsync,
  mockUpdateEventMutateAsync,
  mockDeleteEventMutateAsync,
  mockCompleteEventMutateAsync,
  mockMarkAllNotificationsReadMutateAsync,
  mockMarkNotificationReadMutateAsync,
  mockPush,
} = vi.hoisted(() => ({
  mockCreateEventMutateAsync: vi.fn(),
  mockUpdateEventMutateAsync: vi.fn(),
  mockDeleteEventMutateAsync: vi.fn(),
  mockCompleteEventMutateAsync: vi.fn(),
  mockMarkAllNotificationsReadMutateAsync: vi.fn(),
  mockMarkNotificationReadMutateAsync: vi.fn(),
  mockPush: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))

vi.mock('@/features/applications/hooks/use-applications-query', () => ({
  useApplicationsQuery: () => ({
    data: {
      items: [
        { id: 'app-1', companyName: '라인플러스', roleName: '프론트엔드' },
        { id: 'app-2', companyName: '토스', roleName: 'iOS 개발자' },
        { id: 'app-3', companyName: '당근', roleName: '프론트엔드' },
      ],
    },
    isLoading: false,
  }),
}))

vi.mock('../hooks/use-events-query', () => ({
  useEventsQuery: () => ({
    data: [
      {
        id: 'event-1',
        applicationId: 'app-1',
        type: 'interview',
        stage: 'first_interview',
        title: '1차 면접',
        description: 'Zoom 링크 확인',
        startAt: '2026-03-28T14:00:00+09:00',
        endAt: '2026-03-28T15:00:00+09:00',
        allDay: false,
        status: 'scheduled',
        reminderOffsetDays: [1, 0],
        companyName: '라인플러스',
        roleName: '프론트엔드',
      },
      {
        id: 'event-2',
        applicationId: 'app-2',
        type: 'deadline',
        stage: null,
        title: '서류 마감',
        description: null,
        startAt: '2026-03-30T23:59:00+09:00',
        endAt: null,
        allDay: false,
        status: 'scheduled',
        reminderOffsetDays: [3, 1, 0],
        companyName: '토스',
        roleName: 'iOS 개발자',
      },
      {
        id: 'event-3',
        applicationId: 'app-3',
        type: 'result_expected',
        stage: 'document_pass',
        title: '서류 합격 안내',
        description: null,
        startAt: '2026-03-29T10:00:00+09:00',
        endAt: null,
        allDay: false,
        status: 'scheduled',
        reminderOffsetDays: [1],
        companyName: '당근',
        roleName: '프론트엔드',
      },
      {
        id: 'event-4',
        applicationId: 'app-1',
        type: 'custom',
        stage: null,
        title: '오프사이트 워크숍',
        description: null,
        startAt: '2026-03-27T10:00:00+09:00',
        endAt: '2026-03-29T18:00:00+09:00',
        allDay: false,
        status: 'scheduled',
        reminderOffsetDays: [],
        companyName: '라인플러스',
        roleName: '프론트엔드',
      },
    ],
    isLoading: false,
    isError: false,
  }),
}))

vi.mock('../hooks/use-create-event-mutation', () => ({
  useCreateEventMutation: () => ({
    mutateAsync: mockCreateEventMutateAsync,
    isPending: false,
  }),
}))

vi.mock('../hooks/use-update-event-mutation', () => ({
  useUpdateEventMutation: () => ({
    mutateAsync: mockUpdateEventMutateAsync,
    isPending: false,
  }),
}))

vi.mock('../hooks/use-delete-event-mutation', () => ({
  useDeleteEventMutation: () => ({
    mutateAsync: mockDeleteEventMutateAsync,
    isPending: false,
  }),
}))

vi.mock('../hooks/use-complete-event-mutation', () => ({
  useCompleteEventMutation: () => ({
    mutateAsync: mockCompleteEventMutateAsync,
    isPending: false,
  }),
}))

vi.mock('@/features/notifications/hooks/use-notifications-query', () => ({
  useNotificationsQuery: () => ({
    data: {
      data: [
        {
          id: 'notif-1',
          type: 'event_reminder',
          channel: 'in_app',
          title: '라인플러스 1차 면접이 곧 시작돼요',
          body: '오늘 14:00 Zoom 링크를 확인해 보세요.',
          relatedEntityType: 'application',
          relatedEntityId: 'app-1',
          scheduledFor: '2026-03-28T13:00:00+09:00',
          deliveredAt: '2026-03-28T13:00:00+09:00',
          readAt: null,
          createdAt: '2026-03-28T13:00:00+09:00',
        },
      ],
      meta: {
        page: 1,
        pageSize: 20,
        total: 1,
      },
    },
    isLoading: false,
  }),
}))

vi.mock('@/features/notifications/hooks/use-notifications-unread-count-query', () => ({
  useNotificationsUnreadCountQuery: () => ({
    data: {
      unreadCount: 1,
    },
    isLoading: false,
  }),
}))

vi.mock('@/features/notifications/hooks/use-mark-all-notifications-read-mutation', () => ({
  useMarkAllNotificationsReadMutation: () => ({
    mutateAsync: mockMarkAllNotificationsReadMutateAsync,
    isPending: false,
  }),
}))

vi.mock('@/features/notifications/hooks/use-mark-notification-read-mutation', () => ({
  useMarkNotificationReadMutation: () => ({
    mutateAsync: mockMarkNotificationReadMutateAsync,
    isPending: false,
  }),
}))

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
  },
}))

describe('CalendarPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    })
  })

  it('switches between month, week, and list views', async () => {
    const user = userEvent.setup()

    render(<CalendarPage initialDate={new Date('2026-03-28T09:00:00+09:00')} />)

    expect(screen.getByRole('button', { name: '월' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: '주' }))
    expect(screen.getByRole('button', { name: '주' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: '목록' }))
    expect(screen.getAllByText('1차 면접').length).toBeGreaterThan(0)
    expect(screen.getAllByText('서류 마감').length).toBeGreaterThan(0)
  })

  it('shows multi-day events across each day in month view', () => {
    render(<CalendarPage initialDate={new Date('2026-03-28T09:00:00+09:00')} />)

    expect(screen.getAllByText('오프사이트 워크숍').length).toBeGreaterThan(1)
  })

  it('starts in list view on mobile', async () => {
    vi.mocked(window.matchMedia).mockImplementation((query: string) => ({
      matches: query === '(max-width: 767px)',
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    render(<CalendarPage initialDate={new Date('2026-03-28T09:00:00+09:00')} />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: '목록' })).toHaveAttribute('aria-pressed', 'true')
    })
  })

  it('shows selected date events in the detail panel', async () => {
    const user = userEvent.setup()

    render(<CalendarPage initialDate={new Date('2026-03-28T09:00:00+09:00')} />)

    await user.click(screen.getByRole('button', { name: '캘린더 3월 28일' }))

    expect(screen.getByText('3월 28일')).toBeInTheDocument()
    expect(screen.getAllByText('라인플러스 · 프론트엔드').length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: '지원 상세 보기 →' })[0]).toHaveAttribute('href', '/applications/app-1')
  })

  it('renders notification button and can close the detail panel', async () => {
    const user = userEvent.setup()
    mockMarkAllNotificationsReadMutateAsync.mockResolvedValue({ success: true })
    mockMarkNotificationReadMutateAsync.mockResolvedValue({ success: true })

    render(<CalendarPage initialDate={new Date('2026-03-28T09:00:00+09:00')} />)

    expect(screen.getByRole('button', { name: '알림' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '알림' }))
    expect(screen.getByText('라인플러스 1차 면접이 곧 시작돼요')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '모두 읽음' }))
    await waitFor(() => {
      expect(mockMarkAllNotificationsReadMutateAsync).toHaveBeenCalled()
    })
    await user.click(screen.getByRole('button', { name: '일정 상세 닫기' }))
    expect(screen.getByLabelText('일정 상세 패널')).toHaveClass('w-0')
  })

  it('filters events by stage chips in the header', async () => {
    const user = userEvent.setup()

    render(<CalendarPage initialDate={new Date('2026-03-28T09:00:00+09:00')} />)

    await user.click(screen.getByRole('button', { name: '목록' }))
    expect(screen.getAllByText('1차 면접').length).toBeGreaterThan(0)
    expect(screen.getAllByText('서류 마감').length).toBeGreaterThan(0)
    expect(screen.getAllByText('라인플러스 · 프론트엔드').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: '서류 마감' }))

    expect(screen.queryByText('라인플러스 · 프론트엔드')).not.toBeInTheDocument()
    expect(screen.getAllByText('서류 마감').length).toBeGreaterThan(0)
  })

  it('opens add event modal and creates an event', async () => {
    const user = userEvent.setup()
    mockCreateEventMutateAsync.mockResolvedValue({ success: true })

    render(<CalendarPage initialDate={new Date('2026-03-28T09:00:00+09:00')} />)

    await user.click(screen.getByRole('button', { name: '일정 추가' }))
    await waitFor(() => {
      expect(screen.getByText('지원 항목')).toBeInTheDocument()
    })
    await user.selectOptions(screen.getByLabelText(/지원 항목/), 'app-1')
    await user.selectOptions(screen.getByLabelText(/일정 유형/), 'final_interview')
    fireEvent.change(screen.getByLabelText(/시작 날짜/), { target: { value: '2026-04-10' } })
    fireEvent.change(screen.getByLabelText(/시작 시간/), { target: { value: '15:00' } })
    await user.type(screen.getByLabelText(/메모/), '판교 오피스 방문')
    await user.click(screen.getByRole('button', { name: '저장하기' }))

    await waitFor(() => {
      expect(mockCreateEventMutateAsync).toHaveBeenCalledWith({
        applicationId: 'app-1',
        title: '최종 면접',
        type: 'interview',
        stage: 'final_interview',
        startAt: new Date('2026-04-10T15:00:00').toISOString(),
        endAt: undefined,
        description: '판교 오피스 방문',
      })
    })
  })

  it('opens edit modal and updates an event', async () => {
    const user = userEvent.setup()
    mockUpdateEventMutateAsync.mockResolvedValue({ success: true })

    render(<CalendarPage initialDate={new Date('2026-03-28T09:00:00+09:00')} />)

    await user.click(screen.getAllByRole('button', { name: '수정' })[0]!)

    await waitFor(() => {
      expect(screen.getByLabelText(/지원 항목/)).toBeInTheDocument()
    })
    expect(screen.getByDisplayValue('라인플러스 · 프론트엔드')).toBeInTheDocument()
    expect(screen.getByDisplayValue('1차 면접')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText(/일정 유형/), 'final_interview')
    await user.click(screen.getByRole('button', { name: '저장하기' }))

    await waitFor(() => {
      expect(mockUpdateEventMutateAsync).toHaveBeenCalledWith({
        id: 'event-1',
        input: expect.objectContaining({
          title: '최종 면접',
          stage: 'final_interview',
        }),
      })
    })
  })

  it('deletes an event from the detail panel', async () => {
    const user = userEvent.setup()
    mockDeleteEventMutateAsync.mockResolvedValue({ success: true })

    render(<CalendarPage initialDate={new Date('2026-03-28T09:00:00+09:00')} />)

    await user.click(screen.getAllByRole('button', { name: '삭제' })[0]!)

    await waitFor(() => {
      expect(mockDeleteEventMutateAsync).toHaveBeenCalledWith('event-1')
    })
  })
})
