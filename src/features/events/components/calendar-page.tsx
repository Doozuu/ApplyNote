'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { addDays, endOfMonth, endOfWeek, format, isSameDay, isToday, parseISO, startOfDay, startOfMonth, startOfWeek } from 'date-fns'
import { ko } from 'date-fns/locale'
import { toast } from 'sonner'
import { useApplicationsQuery } from '@/features/applications/hooks/use-applications-query'
import { NotificationBell } from '@/features/notifications/components/notification-bell'
import { MobileSidebarToggle } from '@/components/layout/mobile-sidebar-toggle'
import { useEscapeClose } from '@/hooks/use-escape-close'
import { Skeleton } from '@/components/common/loading-block'
import { ResponsiveModal, ResponsiveModalBody, ResponsiveModalFooter } from '@/components/common/responsive-modal'
import { SCHEDULE_FORM_OPTIONS, getScheduleFormOption, type ScheduleFormOptionId } from '../constants/schedule-form-options'
import { useEventsQuery } from '../hooks/use-events-query'
import { useCreateEventMutation } from '../hooks/use-create-event-mutation'
import { useUpdateEventMutation } from '../hooks/use-update-event-mutation'
import { useDeleteEventMutation } from '../hooks/use-delete-event-mutation'
import type { EventItem } from '../types'

type CalendarView = 'month' | 'week' | 'list'

const typeLabels: Record<EventItem['type'], string> = {
  deadline: '서류 마감',
  submission: '지원 제출',
  coding_test: '코딩테스트',
  assignment: '과제',
  interview: '면접',
  result_expected: '결과 발표',
  custom: '일정',
}

const typeClasses: Record<EventItem['type'], string> = {
  deadline: 'bg-[var(--color-destructive-soft)] text-[var(--color-destructive)]',
  submission: 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]',
  coding_test: 'bg-[var(--color-success-soft)] text-[var(--color-success)]',
  assignment: 'bg-[var(--color-success-soft)] text-[var(--color-success)]',
  interview: 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]',
  result_expected: 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]',
  custom: 'bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)]',
}

function formatMonthLabel(date: Date) {
  return format(date, 'yyyy년 M월', { locale: ko })
}

function formatWeekLabel(date: Date) {
  const start = startOfWeek(date, { weekStartsOn: 1 })
  const end = addDays(start, 6)
  return `${format(start, 'M월 d일', { locale: ko })} - ${format(end, 'M월 d일', { locale: ko })}`
}

function formatDateKey(date: Date) {
  return format(date, 'yyyy-MM-dd')
}

function getEventRangeDates(event: Pick<EventItem, 'startAt' | 'endAt'>) {
  const start = startOfDay(parseISO(event.startAt))
  const end = startOfDay(parseISO(event.endAt ?? event.startAt))
  const dates: Date[] = []
  let cursor = start

  while (cursor <= end) {
    dates.push(cursor)
    cursor = addDays(cursor, 1)
  }

  return dates
}

function formatTimeLabel(event: EventItem) {
  if (event.allDay) return '종일'
  return format(parseISO(event.startAt), 'HH:mm', { locale: ko })
}

function formatEventMeta(event: EventItem) {
  return [event.companyName, event.roleName].filter(Boolean).join(' · ')
}

interface CalendarPageProps {
  initialDate?: Date
}

export function CalendarPage({ initialDate }: CalendarPageProps = {}) {
  const today = initialDate ?? new Date()
  const [currentDate, setCurrentDate] = useState(today)
  const [selectedDate, setSelectedDate] = useState(today)
  const [view, setView] = useState<CalendarView>('month')
  const [isDetailOpen, setIsDetailOpen] = useState(true)
  const [isMobile, setIsMobile] = useState(false)
  const [activeScheduleFilter, setActiveScheduleFilter] = useState<ScheduleFormOptionId | null>(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isSavingEvent, setIsSavingEvent] = useState(false)
  const [editingEventId, setEditingEventId] = useState<string | null>(null)
  const [selectedApplicationId, setSelectedApplicationId] = useState('')
  const [scheduleOptionId, setScheduleOptionId] = useState<ScheduleFormOptionId>('deadline')
  const [startDate, setStartDate] = useState(formatDateKey(today))
  const [endDate, setEndDate] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [note, setNote] = useState('')

  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const from = startOfWeek(monthStart, { weekStartsOn: 1 }).toISOString()
  const to = endOfWeek(monthEnd, { weekStartsOn: 1 }).toISOString()

  const eventsQuery = useEventsQuery({ from, to })
  const applicationsQuery = useApplicationsQuery({ pageSize: 100 })
  const createEventMutation = useCreateEventMutation()
  const updateEventMutation = useUpdateEventMutation()
  const deleteEventMutation = useDeleteEventMutation()
  const isLoading = eventsQuery.isLoading || applicationsQuery.isLoading
  const applications = applicationsQuery.data?.items ?? []
  const rawEvents = useMemo(() => eventsQuery.data ?? [], [eventsQuery.data])

  const matchesScheduleFilter = (event: EventItem, filterId: ScheduleFormOptionId) => {
    const option = getScheduleFormOption(filterId)

    if (filterId === 'custom') {
      return event.type === 'custom'
    }

    if (filterId === 'result_expected') {
      return event.type === 'result_expected'
    }

    if (filterId === 'first_interview' || filterId === 'second_interview' || filterId === 'final_interview') {
      return event.type === 'interview' && event.stage === option.stage
    }

    if (filterId === 'aptitude_test') {
      return event.type === 'assignment' && event.stage === option.stage
    }

    if (filterId === 'coding_test') {
      return event.type === option.eventType && event.stage === option.stage
    }

    return event.type === option.eventType
  }

  const visibleEvents = useMemo(
    () => rawEvents.filter((event) => (activeScheduleFilter ? matchesScheduleFilter(event, activeScheduleFilter) : true)),
    [activeScheduleFilter, rawEvents],
  )

  const eventsByDate = useMemo(() => {
    return visibleEvents.reduce<Record<string, EventItem[]>>((acc, event) => {
      for (const date of getEventRangeDates(event)) {
        const key = formatDateKey(date)
        acc[key] = [...(acc[key] ?? []), event]
      }
      return acc
    }, {})
  }, [visibleEvents])

  const listEventsByDate = useMemo(() => {
    return visibleEvents.reduce<Record<string, EventItem[]>>((acc, event) => {
      const key = formatDateKey(parseISO(event.startAt))
      acc[key] = [...(acc[key] ?? []), event]
      return acc
    }, {})
  }, [visibleEvents])

  const selectedEvents = eventsByDate[formatDateKey(selectedDate)] ?? []

  const monthDays = useMemo(() => {
    const start = startOfWeek(monthStart, { weekStartsOn: 1 })
    const end = endOfWeek(monthEnd, { weekStartsOn: 1 })
    const days: Date[] = []
    let cursor = start
    while (cursor <= end) {
      days.push(cursor)
      cursor = addDays(cursor, 1)
    }
    return days
  }, [monthEnd, monthStart])

  const weekDays = useMemo(() => {
    const start = startOfWeek(selectedDate, { weekStartsOn: 1 })
    return Array.from({ length: 7 }, (_, index) => addDays(start, index))
  }, [selectedDate])

  function resetForm() {
    const now = new Date()
    setEditingEventId(null)
    setSelectedApplicationId('')
    setScheduleOptionId('deadline')
    setStartDate(formatDateKey(now))
    setEndDate('')
    setStartTime(format(now, 'HH:mm'))
    setEndTime('')
    setNote('')
  }

  function openCreateModal(targetDate: Date) {
    resetForm()
    setSelectedDate(targetDate)
    setStartDate(formatDateKey(targetDate))
    setIsAddModalOpen(true)
  }

  function openEditModal(event: EventItem) {
    setEditingEventId(event.id)
    setSelectedApplicationId(event.applicationId ?? '')
    setScheduleOptionId(
      SCHEDULE_FORM_OPTIONS.find((option) => option.eventType === event.type && option.title === event.title)?.id ??
      SCHEDULE_FORM_OPTIONS.find((option) => option.eventType === event.type)?.id ??
      'custom',
    )
    setStartDate(formatDateKey(parseISO(event.startAt)))
    setEndDate(event.endAt ? formatDateKey(parseISO(event.endAt)) : '')
    setStartTime(event.allDay ? '' : format(parseISO(event.startAt), 'HH:mm'))
    setEndTime(event.endAt && !event.allDay ? format(parseISO(event.endAt), 'HH:mm') : '')
    setNote(event.description ?? '')
    setIsAddModalOpen(true)
  }

  async function handleSaveEvent() {
    if (isSavingEvent || createEventMutation.isPending || updateEventMutation.isPending) {
      return
    }

    if (!selectedApplicationId || !startDate) {
      return
    }

    if (endDate && endDate < startDate) {
      toast.error('종료 날짜는 시작 날짜보다 빠를 수 없어요')
      return
    }

    const startAt = new Date(`${startDate}T${startTime || '09:00'}:00`).toISOString()
    const resolvedEndDate = endDate || (endTime ? startDate : '')
    const resolvedEndTime = endTime || (endDate ? (startTime || '09:00') : '')
    const endAt = resolvedEndDate && resolvedEndTime
      ? new Date(`${resolvedEndDate}T${resolvedEndTime}:00`).toISOString()
      : editingEventId
        ? null
        : undefined

    if (endAt && new Date(endAt) < new Date(startAt)) {
      toast.error('종료 시점은 시작 시점보다 빠를 수 없어요')
      return
    }

    const scheduleOption = getScheduleFormOption(scheduleOptionId)
    const input = {
      applicationId: selectedApplicationId,
      title: scheduleOption.title,
      type: scheduleOption.eventType,
      stage: scheduleOption.stage,
      startAt,
      endAt,
      description: note.trim() || undefined,
    }

    setIsSavingEvent(true)
    try {
      if (editingEventId) {
        await updateEventMutation.mutateAsync({
          id: editingEventId,
          input,
        })
        toast.success('일정이 수정되었어요')
      } else {
        await createEventMutation.mutateAsync(input)
        toast.success('일정이 추가되었어요')
      }

      setIsAddModalOpen(false)
      resetForm()
    } finally {
      setIsSavingEvent(false)
    }
  }

  async function handleDeleteEvent(eventId: string) {
    if (!window.confirm('이 일정을 삭제할까요?')) {
      return
    }

    await deleteEventMutation.mutateAsync(eventId)
    toast.success('일정이 삭제되었어요')
  }

  function toggleScheduleFilter(filterId: ScheduleFormOptionId) {
    setActiveScheduleFilter((prev) => (prev === filterId ? null : filterId))
  }

  function handleSelectDate(date: Date) {
    setSelectedDate(date)
    setIsDetailOpen(true)
  }

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }

    const mediaQuery = window.matchMedia('(max-width: 767px)')

    const updateMobile = (event?: MediaQueryListEvent) => {
      const nextIsMobile = event?.matches ?? mediaQuery.matches
      setIsMobile(nextIsMobile)
    }

    updateMobile()
    mediaQuery.addEventListener?.('change', updateMobile)

    return () => {
      mediaQuery.removeEventListener?.('change', updateMobile)
    }
  }, [])

  useEffect(() => {
    if (isMobile) {
      setView((prev) => (prev === 'month' ? 'list' : prev))
      setIsDetailOpen(false)
    }
  }, [isMobile])

  useEscapeClose(isAddModalOpen, () => setIsAddModalOpen(false))

  const calendarTitle = view === 'week' || (isMobile && view === 'list') ? formatWeekLabel(currentDate) : formatMonthLabel(currentDate)
  const navigationOffset = view === 'month' ? 30 : 7

  return (
    <>
      <div className="sticky top-0 z-40 flex flex-wrap items-center gap-x-2.5 gap-y-2 border-b border-[var(--color-border-subtle)] bg-white px-4 py-3 md:h-[var(--height-topbar)] md:flex-nowrap md:px-6 md:py-0">
        <div className="flex shrink-0 items-center gap-1.5">
          <MobileSidebarToggle />
          <button type="button" onClick={() => setCurrentDate((prev) => addDays(prev, -navigationOffset))} className="flex h-[30px] w-[30px] items-center justify-center rounded-[var(--radius)] border border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)]" aria-label="이전">
            ‹
          </button>
          <button type="button" onClick={() => setCurrentDate((prev) => addDays(prev, navigationOffset))} className="flex h-[30px] w-[30px] items-center justify-center rounded-[var(--radius)] border border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)]" aria-label="다음">
            ›
          </button>
          <span className="min-w-[140px] text-[14px] font-bold tracking-[-0.3px] text-[var(--color-text-primary)] md:min-w-[130px] md:text-[17px]">{calendarTitle}</span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => { setCurrentDate(today); setSelectedDate(today) }} className="h-8 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3.5 text-[13px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)]">
            오늘
          </button>

          <div className="flex overflow-hidden rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-alt)]">
            {(['month', 'week', 'list'] as CalendarView[]).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={view === option}
                onClick={() => setView(option)}
                className={`px-3 py-1.5 text-[13px] font-medium whitespace-nowrap md:px-3.5 ${view === option ? 'bg-white text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'}`}
              >
                {option === 'month' ? '월' : option === 'week' ? '주' : '목록'}
              </button>
            ))}
          </div>
        </div>

        <div className="order-4 -mx-1 flex basis-full items-center gap-1 overflow-x-auto px-1 pb-0.5 md:order-none md:mx-0 md:ml-1 md:basis-auto md:min-w-0 md:max-w-[520px] md:px-0 md:pr-1">
          {SCHEDULE_FORM_OPTIONS.map((option) => {
            const isActive = activeScheduleFilter === option.id

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => toggleScheduleFilter(option.id)}
                className={`inline-flex h-6 items-center gap-1 rounded-[20px] border px-2 text-[11px] font-medium whitespace-nowrap transition-opacity md:h-7 md:gap-1.5 md:px-2.5 md:text-[12px] ${
                  isActive
                    ? option.eventType === 'deadline'
                      ? 'border-[#FCA5A5] bg-[var(--color-destructive-soft)] text-[var(--color-destructive)]'
                      : option.eventType === 'interview'
                        ? 'border-[#BFDBFE] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                        : option.eventType === 'result_expected'
                          ? 'border-[#FDE68A] bg-[var(--color-warning-soft)] text-[var(--color-warning)]'
                          : option.eventType === 'custom'
                            ? 'border-[var(--color-border)] bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)]'
                            : 'border-[#BBF7D0] bg-[var(--color-success-soft)] text-[var(--color-success)]'
                    : 'border-[var(--color-border-subtle)] text-[var(--color-text-tertiary)] opacity-40'
                }`}
              >
                <span className="h-[7px] w-[7px] rounded-full bg-current" />
                {option.label}
              </button>
            )
          })}
        </div>

        <div className="flex w-full shrink-0 items-center justify-end gap-2 md:ml-auto md:w-auto">
          <button type="button" onClick={() => openCreateModal(selectedDate)} className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius)] bg-[var(--color-primary)] px-3.5 text-[13px] font-semibold whitespace-nowrap text-white hover:bg-[var(--color-primary-hover)] md:px-4 md:text-[13.5px]">
            일정 추가
          </button>
          <NotificationBell buttonClassName="relative flex h-9 w-9 items-center justify-center rounded-[var(--radius)] border border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)]" />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 overflow-hidden bg-white">
        {isLoading ? (
          <>
            <aside className="hidden w-[220px] shrink-0 overflow-y-auto border-r border-[var(--color-border-subtle)] bg-white p-4 md:block">
              <Skeleton className="mb-4 h-4 w-[110px]" />
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: 35 }).map((_, index) => (
                  <Skeleton key={index} className="h-[26px] w-[26px] rounded-full" />
                ))}
              </div>
              <div className="mt-6 space-y-3">
                <Skeleton className="h-4 w-[80px]" />
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <Skeleton className="h-4 w-[92px]" />
                    <Skeleton className="h-4 w-6" />
                  </div>
                ))}
              </div>
            </aside>
            <main className="flex min-w-0 flex-1 flex-col overflow-hidden p-4">
              <div className="grid min-w-[700px] flex-1 grid-cols-7 gap-3 md:min-w-0">
                {Array.from({ length: 35 }).map((_, index) => (
                  <div key={index} className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-white p-3">
                    <Skeleton className="mb-3 h-6 w-6 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-[80%]" />
                    </div>
                  </div>
                ))}
              </div>
            </main>
            <aside className="hidden w-[280px] shrink-0 border-l border-[var(--color-border-subtle)] bg-white p-5 md:block">
              <Skeleton className="mb-2 h-7 w-[96px]" />
              <Skeleton className="mb-6 h-4 w-[120px]" />
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="flex gap-3">
                    <Skeleton className="w-[3px]" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-[72px]" />
                      <Skeleton className="h-5 w-[80%]" />
                      <Skeleton className="h-4 w-[60%]" />
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          </>
        ) : (
        <>
        <aside className="hidden w-[220px] shrink-0 overflow-y-auto border-r border-[var(--color-border-subtle)] bg-white md:block">
          <div className="p-4">
            <div className="mb-3 text-[13px] font-semibold text-[var(--color-text-primary)]">{format(currentDate, 'yyyy년 M월', { locale: ko })}</div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {['월', '화', '수', '목', '금', '토', '일'].map((day) => (
                <div key={day} className="pb-1 text-[10.5px] font-semibold text-[var(--color-text-tertiary)]">{day}</div>
              ))}
              {monthDays.map((day) => {
                const key = formatDateKey(day)
                const hasEvent = (eventsByDate[key] ?? []).length > 0
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectDate(day)}
                    className={`relative flex h-[26px] w-[26px] items-center justify-center rounded-full text-[12px] ${
                      isToday(day)
                        ? 'bg-[var(--color-primary)] font-bold text-white'
                        : isSameDay(day, selectedDate)
                          ? 'bg-[var(--color-primary-soft)] font-semibold text-[var(--color-primary)]'
                          : 'text-[var(--color-text-primary)] hover:bg-[var(--color-surface-alt)]'
                    } ${day.getMonth() !== currentDate.getMonth() ? 'text-[var(--color-text-tertiary)]' : ''}`}
                    aria-label={`미니 캘린더 ${day.getDate()}일`}
                  >
                    {day.getDate()}
                    {hasEvent ? <span className={`absolute bottom-0.5 h-1 w-1 rounded-full ${isToday(day) ? 'bg-white' : 'bg-[var(--color-primary)]'}`} /> : null}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="border-t border-[var(--color-border-subtle)] p-4">
            <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.6px] text-[var(--color-text-tertiary)]">이번 달 일정</div>
            <div className="space-y-1.5 text-[12.5px]">
              {SCHEDULE_FORM_OPTIONS.map((option) => (
                <div key={option.id} className="flex items-center justify-between">
                  <span className="text-[var(--color-text-secondary)]">{option.label}</span>
                  <span className="font-semibold text-[var(--color-text-primary)]">
                    {visibleEvents.filter((event) => matchesScheduleFilter(event, option.id) && parseISO(event.startAt).getMonth() === currentDate.getMonth()).length}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {view === 'month' ? (
            <div className="grid min-w-[560px] flex-1 grid-cols-7 grid-rows-[auto_repeat(5,minmax(0,1fr))] overflow-hidden md:min-w-0">
              {['월', '화', '수', '목', '금', '토', '일'].map((day) => (
                <div key={day} className="border-b border-[var(--color-border-subtle)] px-2 py-2 text-center text-[10.5px] font-semibold text-[var(--color-text-tertiary)] md:px-3 md:text-[11.5px]">{day}</div>
              ))}
              {monthDays.map((day) => {
                const key = formatDateKey(day)
                const dayEvents = eventsByDate[key] ?? []
                return (
                  <div
                    key={key}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectDate(day)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        handleSelectDate(day)
                      }
                    }}
                    aria-label={`캘린더 ${format(day, 'M월 d일', { locale: ko })}`}
                    className={`group relative flex min-h-0 cursor-pointer flex-col items-start overflow-hidden border-r border-b border-[var(--color-border-subtle)] px-1.5 pt-1.5 pb-2 text-left align-top last:border-r-0 hover:bg-[#FAFBFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] md:px-2.5 ${isSameDay(day, selectedDate) ? 'bg-[var(--color-primary-soft)]' : isToday(day) ? 'bg-[#FAFBFF]' : ''}`}
                  >
                    <button
                      type="button"
                      aria-label={`${format(day, 'M월 d일', { locale: ko })}에 일정 추가`}
                      onClick={(event) => {
                        event.stopPropagation()
                        openCreateModal(day)
                      }}
                      className="absolute top-1.5 right-1.5 hidden h-6 w-6 items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-white text-[14px] font-semibold text-[var(--color-text-secondary)] shadow-sm transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)] group-hover:inline-flex focus:inline-flex md:top-2 md:right-2"
                    >
                      +
                    </button>
                    <span className={`mb-1 inline-flex h-[20px] w-[20px] shrink-0 items-center justify-center self-start rounded-full text-[11.5px] md:h-[24px] md:w-[24px] md:text-[13px] ${isToday(day) ? 'bg-[var(--color-primary)] font-bold text-white' : day.getMonth() !== currentDate.getMonth() ? 'text-[var(--color-text-tertiary)]' : 'text-[var(--color-text-primary)]'}`}>
                      {day.getDate()}
                    </span>
                    <div className="w-full space-y-1">
                      {dayEvents.slice(0, isMobile ? 2 : 3).map((event) => {
                        const rangeStart = startOfDay(parseISO(event.startAt))
                        const rangeEnd = startOfDay(parseISO(event.endAt ?? event.startAt))
                        const isRangeStart = isSameDay(rangeStart, day)
                        const isRangeEnd = isSameDay(rangeEnd, day)
                        const isMultiDay = !isSameDay(rangeStart, rangeEnd)
                        const shapeClass = !isMultiDay
                          ? 'rounded-[4px]'
                          : isRangeStart
                            ? 'rounded-l-[4px] rounded-r-[1px]'
                            : isRangeEnd
                              ? 'rounded-l-[1px] rounded-r-[4px]'
                              : 'rounded-none'

                        return (
                          <div key={`${event.id}-${key}`} className={`truncate px-1 py-0.5 text-[10px] font-medium md:px-1.5 md:text-[11.5px] ${typeClasses[event.type]} ${shapeClass}`}>
                            {isRangeStart && !event.allDay ? `${formatTimeLabel(event)} ` : ''}
                            {event.title}
                          </div>
                        )
                      })}
                      {isMobile && dayEvents.length > 2 ? (
                        <div className="truncate px-1 text-[10px] font-medium text-[var(--color-text-tertiary)]">
                          +{dayEvents.length - 2}개 더보기
                        </div>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : view === 'week' ? (
            <div className="flex-1 overflow-auto px-4 py-4">
              {isMobile ? (
                <div className="space-y-3">
                  {weekDays.map((day) => (
                    <button
                      key={formatDateKey(day)}
                      type="button"
                      onClick={() => handleSelectDate(day)}
                      className={`block w-full rounded-[var(--radius-lg)] border px-4 py-3 text-left ${isSameDay(day, selectedDate) ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]' : 'border-[var(--color-border-subtle)] bg-white'}`}
                    >
                      <div className="mb-2 flex items-center gap-3">
                        <div className={`flex h-8 w-8 items-center justify-center rounded-full text-[13px] font-semibold ${isToday(day) ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface)] text-[var(--color-text-primary)]'}`}>
                          {format(day, 'd')}
                        </div>
                        <div>
                          <div className="text-[12px] font-semibold uppercase text-[var(--color-text-tertiary)]">{format(day, 'EEE', { locale: ko })}</div>
                          <div className="text-[13px] font-semibold text-[var(--color-text-primary)]">{format(day, 'M월 d일', { locale: ko })}</div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        {(eventsByDate[formatDateKey(day)] ?? []).length > 0 ? (
                          (eventsByDate[formatDateKey(day)] ?? []).slice(0, 3).map((event) => (
                            <div key={event.id} className={`rounded-[var(--radius-sm)] border-l-2 px-2 py-1.5 text-[11.5px] font-semibold ${typeClasses[event.type]} border-current`}>
                              <div className="truncate">{event.title}</div>
                              <div className="truncate text-[10.5px] opacity-80">{formatEventMeta(event) || '연결된 지원 없음'}</div>
                            </div>
                          ))
                        ) : (
                          <div className="text-[12px] text-[var(--color-text-tertiary)]">등록된 일정이 없어요</div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid min-w-[700px] grid-cols-7 gap-3 md:min-w-0">
                  {weekDays.map((day) => (
                    <div key={formatDateKey(day)} className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-white p-3">
                      <div className="mb-2 text-center">
                        <div className="text-[11px] font-semibold uppercase text-[var(--color-text-tertiary)]">{format(day, 'EEE', { locale: ko })}</div>
                        <div className={`mx-auto mt-1 flex h-7 w-7 items-center justify-center rounded-full text-[14px] ${isToday(day) ? 'bg-[var(--color-primary)] text-white' : isSameDay(day, selectedDate) ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]' : 'text-[var(--color-text-primary)]'}`}>
                          {format(day, 'd')}
                        </div>
                      </div>
                      <div className="space-y-2">
                        {(eventsByDate[formatDateKey(day)] ?? []).map((event) => (
                          <button key={event.id} type="button" onClick={() => handleSelectDate(day)} className={`block w-full rounded-[var(--radius-sm)] border-l-2 px-2 py-1.5 text-left text-[11.5px] font-semibold ${typeClasses[event.type]} border-current`}>
                            <div className="truncate">{event.title}</div>
                            <div className="truncate text-[10.5px] opacity-80">{formatEventMeta(event) || '연결된 지원 없음'}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto px-4 pb-6 md:px-7 md:pb-8">
              {Object.entries(listEventsByDate).map(([key, dayEvents]) => (
                <div key={key} className="mt-6">
                  <div className="mb-2 flex items-center gap-3">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-full text-[16px] font-bold ${key === formatDateKey(today) ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface)] text-[var(--color-text-primary)]'}`}>
                      {format(parseISO(dayEvents[0].startAt), 'd')}
                    </div>
                    <div>
                      <div className="text-[13.5px] font-semibold text-[var(--color-text-primary)]">{format(parseISO(dayEvents[0].startAt), 'M월 d일', { locale: ko })}</div>
                      <div className="text-[11.5px] text-[var(--color-text-tertiary)]">{format(parseISO(dayEvents[0].startAt), 'yyyy년 · EEEE', { locale: ko })}</div>
                    </div>
                  </div>
                  <div className="ml-[46px] border-l-2 border-[var(--color-border-subtle)] pl-4">
                    {dayEvents.map((event) => (
                      <button key={event.id} type="button" onClick={() => handleSelectDate(parseISO(event.startAt))} className="mx-[-8px] flex w-[calc(100%+16px)] items-center gap-3 rounded-[var(--radius-sm)] border-b border-[var(--color-border-subtle)] px-2 py-2.5 text-left last:border-b-0 hover:bg-[var(--color-surface)]">
                        <div className="w-11 shrink-0 text-right text-[12px] text-[var(--color-text-tertiary)]">{formatTimeLabel(event)}</div>
                        <div className="h-8 w-[3px] shrink-0 rounded-[2px] bg-current text-transparent" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[13.5px] font-semibold text-[var(--color-text-primary)]">{event.title}</div>
                          <div className="text-[12px] text-[var(--color-text-secondary)]">{formatEventMeta(event) || '연결된 지원 없음'}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>

        <aside aria-label="일정 상세 패널" className={`fixed inset-x-0 bottom-0 z-30 h-[55vh] overflow-hidden border-t bg-white transition-[transform,opacity,border-color] duration-300 ease-out md:static md:z-auto md:h-auto md:shrink-0 md:border-t-0 md:border-l ${isDetailOpen ? 'w-full translate-y-0 border-[var(--color-border-subtle)] opacity-100 md:w-[280px]' : 'w-0 translate-y-full border-transparent opacity-0 md:w-0'}`}>
          <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-4">
            <div>
              <div className="text-[22px] font-bold tracking-[-0.5px] text-[var(--color-text-primary)]">{format(selectedDate, 'M월 d일', { locale: ko })}</div>
              <div className="mt-0.5 text-[12.5px] text-[var(--color-text-tertiary)]">{format(selectedDate, 'yyyy · EEEE', { locale: ko })}{isToday(selectedDate) ? ' · 오늘' : ''}</div>
            </div>
            <button
              type="button"
              aria-label="일정 상세 닫기"
              onClick={() => setIsDetailOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[18px] text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface)]"
            >
              ×
            </button>
          </div>
          <div className="flex-1 overflow-y-auto py-3">
            {selectedEvents.length > 0 ? selectedEvents.map((event) => (
              <div key={event.id} className="flex gap-3 px-5 py-3 hover:bg-[var(--color-surface)]">
                <div className={`w-[3px] shrink-0 rounded-[2px] ${event.type === 'deadline' ? 'bg-[var(--color-destructive)]' : event.type === 'submission' || event.type === 'interview' ? 'bg-[var(--color-primary)]' : event.type === 'coding_test' || event.type === 'assignment' ? 'bg-[var(--color-success)]' : event.type === 'result_expected' ? 'bg-[var(--color-warning)]' : 'bg-[var(--color-text-tertiary)]'}`} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">{typeLabels[event.type]}</div>
                  <div className="text-[14px] font-semibold text-[var(--color-text-primary)]">{event.title}</div>
                  <div className="mt-0.5 text-[12.5px] text-[var(--color-text-secondary)]">{formatEventMeta(event) || '연결된 지원 없음'}</div>
                  <div className="mt-1 text-[12px] text-[var(--color-text-tertiary)]">{event.allDay ? '종일' : `${formatTimeLabel(event)}${event.endAt ? ` – ${format(parseISO(event.endAt), 'HH:mm')}` : ''}`}</div>
                  {event.applicationId ? <Link href={`/applications/${event.applicationId}`} className="mt-1.5 inline-flex text-[12px] font-medium text-[var(--color-primary)] hover:underline">지원 상세 보기 →</Link> : null}
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(event)}
                      className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)]"
                    >
                      수정
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteEvent(event.id)}
                      className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--color-destructive)] hover:bg-[var(--color-destructive-soft)]"
                    >
                      삭제
                    </button>
                  </div>
                </div>
              </div>
            )) : (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center text-[var(--color-text-tertiary)]">
                <div className="mb-2 text-[28px]">📭</div>
                <div className="text-[13px]">이 날은 등록된 일정이 없어요</div>
              </div>
            )}
          </div>
        </aside>
        </>
        )}
      </div>

      {isAddModalOpen ? (
        <ResponsiveModal
          onClose={() => setIsAddModalOpen(false)}
          overlayClassName="z-[200] bg-[rgba(15,17,23,0.5)] backdrop-blur-[4px]"
          panelClassName="shadow-[0_24px_64px_rgba(0,0,0,0.18)] md:w-[480px] md:rounded-[var(--radius-xl)]"
          dialogClassName="relative flex flex-1 flex-col"
          ariaLabel={editingEventId ? '일정 수정' : '일정 추가'}
        >
            <button type="button" onClick={() => setIsAddModalOpen(false)} className="absolute top-3 right-3 z-10 flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[18px] text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface)] md:top-4 md:right-4">
              ×
            </button>
            <div className="px-4 pt-4 pb-3 text-[18px] font-bold tracking-[-0.3px] text-[var(--color-text-primary)] md:px-6 md:pt-6">{editingEventId ? '일정 수정' : '일정 추가'}</div>

            <ResponsiveModalBody className="px-4 py-0 md:px-6">
            <div className="mb-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="event-application" className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                  지원 항목 <span className="text-[var(--color-destructive)]">*</span>
                </label>
                <select id="event-application" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" value={selectedApplicationId} onChange={(event) => setSelectedApplicationId(event.target.value)}>
                  <option value="">선택</option>
                  {applications.map((application) => (
                    <option key={application.id} value={application.id}>
                      {application.companyName} · {application.roleName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="event-type" className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                  일정 유형 <span className="text-[var(--color-destructive)]">*</span>
                </label>
                <select id="event-type" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" value={scheduleOptionId} onChange={(event) => setScheduleOptionId(event.target.value as ScheduleFormOptionId)}>
                  {SCHEDULE_FORM_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>{option.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="event-date" className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                  시작 날짜 <span className="text-[var(--color-destructive)]">*</span>
                </label>
                <input id="event-date" type="date" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="event-end-date" className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                  종료 날짜 (선택)
                </label>
                <div className="relative">
                  <input
                    id="event-end-date"
                    type="date"
                    className={`h-[38px] w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px] ${endDate ? 'pr-9' : ''}`}
                    value={endDate}
                    onChange={(event) => setEndDate(event.target.value)}
                  />
                  {endDate ? (
                    <button
                      type="button"
                      aria-label="종료 날짜 삭제"
                      onClick={() => setEndDate('')}
                      className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[12px] text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
                    >
                      ×
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="mb-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="event-time" className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                  시작 시간 <span className="text-[var(--color-destructive)]">*</span>
                </label>
                <input id="event-time" type="time" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="event-end-time" className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                  종료 시간 (선택)
                </label>
                <div className="relative">
                  <input
                    id="event-end-time"
                    type="time"
                    min={!endDate || endDate === startDate ? (startTime || '09:00') : undefined}
                    className={`h-[38px] w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px] ${endTime ? 'pr-9' : ''}`}
                    value={endTime}
                    onChange={(event) => setEndTime(event.target.value)}
                  />
                  {endTime ? (
                    <button
                      type="button"
                      aria-label="종료 시간 삭제"
                      onClick={() => setEndTime('')}
                      className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[12px] text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
                    >
                      ×
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="event-note" className="text-[12px] font-medium text-[var(--color-text-secondary)]">메모 (선택)</label>
              <input id="event-note" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" value={note} onChange={(event) => setNote(event.target.value)} />
            </div>
            </ResponsiveModalBody>

            <ResponsiveModalFooter className="flex justify-end gap-2 border-t border-[var(--color-border-subtle)] px-4 pt-3 md:px-6">
              <button type="button" onClick={() => setIsAddModalOpen(false)} className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-4 text-[13px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)]">취소</button>
              <button type="button" disabled={!selectedApplicationId || !startDate || !startTime || isSavingEvent || createEventMutation.isPending || updateEventMutation.isPending} onClick={handleSaveEvent} className="h-[38px] rounded-[var(--radius)] bg-[var(--color-primary)] px-5 text-[13.5px] font-semibold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60">{isSavingEvent || createEventMutation.isPending || updateEventMutation.isPending ? '저장 중...' : '저장하기'}</button>
            </ResponsiveModalFooter>
        </ResponsiveModal>
      ) : null}
    </>
  )
}
