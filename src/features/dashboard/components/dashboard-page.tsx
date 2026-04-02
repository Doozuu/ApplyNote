'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { differenceInCalendarDays, format, isToday, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import { CreateApplicationDialog } from '@/features/applications/components/create-application-dialog'
import { NotificationBell } from '@/features/notifications/components/notification-bell'
import { MobileSidebarToggle } from '@/components/layout/mobile-sidebar-toggle'
import { useEscapeClose } from '@/hooks/use-escape-close'
import { useDashboardOverviewQuery } from '../hooks/use-dashboard-overview-query'
import { useDashboardTodayQuery } from '../hooks/use-dashboard-today-query'
import { useDashboardUpdatesQuery } from '../hooks/use-dashboard-updates-query'
import type { DashboardScheduleItem, DashboardTodayAction } from '../types'

const guideSteps = [
  {
    icon: '📋',
    iconBg: 'var(--color-primary-soft)',
    title: '공고를 추가하고 정리를 시작해요',
    body: 'URL만 넣으면 회사명, 직무, 마감일을 자동으로 가져와요. 직접 입력해도 좋아요.',
    illustration: [
      { color: '#4F46E5', text: 'URL 붙여넣기 → 공고 불러오기' },
      { color: '#059669', text: '회사 · 직무 · 마감일 자동 입력됨' },
      { color: '#9DA3AE', text: '일정과 자료도 함께 연결' },
    ],
  },
  {
    icon: '📅',
    iconBg: 'var(--color-warning-soft)',
    title: '일정과 진행 상황을 한눈에 봐요',
    body: '면접, 코딩테스트, 서류 마감을 등록하면 캘린더와 대시보드에서 놓치지 않고 확인할 수 있어요.',
    illustration: [
      { color: '#D97706', text: 'D-2 코딩테스트 — 카카오' },
      { color: '#4F46E5', text: '오늘 오후 2:00 1차 면접 — 라인플러스' },
      { color: '#3B82F6', text: '3/30 서류 마감 — 토스' },
    ],
  },
  {
    icon: '📄',
    iconBg: 'var(--color-success-soft)',
    title: '자료를 한번 정리하면 계속 활용해요',
    body: '자기소개서, 면접 답변, 이력서를 지원 자료에 저장해두면 다음 지원 때 바로 불러와서 쓸 수 있어요.',
    illustration: [
      { color: '#059669', text: '자기소개서 · 면접 노트 보관' },
      { color: '#4F46E5', text: '질문 단위로 검색하고 재사용' },
      { color: '#9DA3AE', text: '이력서 · 포트폴리오 파일 연결' },
    ],
  },
] as const

function formatRelativeTimeLabel(dateString: string) {
  const date = parseISO(dateString)
  const diff = differenceInCalendarDays(new Date(), date)

  if (diff <= 0) return '오늘'
  if (diff === 1) return '어제'
  return `${diff}일 전`
}

function getUpdateDotClass(type: string) {
  switch (type) {
    case 'stage_changed':
      return 'bg-[var(--color-success)]'
    case 'event_created':
    case 'event_updated':
      return 'bg-[var(--color-primary)]'
    case 'application_created':
      return 'bg-[#3B82F6]'
    case 'result_changed':
      return 'bg-[var(--color-warning)]'
    default:
      return 'bg-[var(--color-text-tertiary)]'
  }
}

function getActionChip(taskType: DashboardTodayAction['taskType']) {
  switch (taskType) {
    case 'deadline':
      return {
        bar: 'bg-[var(--color-destructive)]',
        chip: 'bg-[var(--color-destructive-soft)] text-[var(--color-destructive)]',
        label: '서류 마감',
      }
    case 'interview':
      return {
        bar: 'bg-[var(--color-primary)]',
        chip: 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]',
        label: '면접',
      }
    case 'test':
      return {
        bar: 'bg-[var(--color-success)]',
        chip: 'bg-[var(--color-success-soft)] text-[var(--color-success)]',
        label: '코딩테스트',
      }
    case 'result':
    case 'result_followup':
      return {
        bar: 'bg-[var(--color-warning)]',
        chip: 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]',
        label: '결과 대기',
      }
    default:
      return {
        bar: 'bg-[var(--color-text-tertiary)]',
        chip: 'bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)]',
        label: '일정',
      }
  }
}

function formatActionWhen(action: DashboardTodayAction) {
  if (action.startAt) {
    const date = parseISO(action.startAt)
    const dayDiff = differenceInCalendarDays(date, new Date())
    if (isToday(date)) {
      return { label: `오늘 ${format(date, 'HH:mm')}`, urgent: true }
    }
    return {
      label: `${format(date, 'M/d HH:mm')} · D-${dayDiff}`,
      urgent: false,
    }
  }

  if (action.updatedAt) {
    const diff = differenceInCalendarDays(new Date(), parseISO(action.updatedAt))
    return { label: `${Math.max(diff, 1)}일째 대기 중`, urgent: false }
  }

  return { label: '', urgent: false }
}

function getScheduleBadge(type: string) {
  switch (type) {
    case 'interview':
      return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
    case 'coding_test':
    case 'assignment':
      return 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
    case 'deadline':
      return 'bg-[var(--color-destructive-soft)] text-[var(--color-destructive)]'
    case 'result_expected':
      return 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]'
    default:
      return 'bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)]'
  }
}

function getScheduleBadgeLabel(type: string) {
  switch (type) {
    case 'interview':
      return '면접'
    case 'coding_test':
    case 'assignment':
      return '코딩테스트'
    case 'deadline':
      return '마감'
    case 'result_expected':
      return '결과'
    default:
      return '일정'
  }
}

function formatScheduleDate(item: DashboardScheduleItem) {
  const date = parseISO(item.startAt)
  return {
    month: format(date, 'MMM', { locale: ko }).toUpperCase(),
    day: format(date, 'd', { locale: ko }),
    time: item.allDay ? '하루 종일' : format(date, 'a h:mm', { locale: ko }),
    isToday: isToday(date),
  }
}

async function markDashboardGuideSeen() {
  await fetch('/api/profile', {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hasSeenDashboardGuide: true }),
  })
}

interface Props {
  userName: string
  hasSeenDashboardGuide: boolean
}

export function DashboardPage({ userName, hasSeenDashboardGuide }: Props) {
  const router = useRouter()
  const overviewQuery = useDashboardOverviewQuery()
  const todayQuery = useDashboardTodayQuery()
  const updatesQuery = useDashboardUpdatesQuery(6)

  const [isGuideOpen, setIsGuideOpen] = useState(!hasSeenDashboardGuide)
  const [guideStep, setGuideStep] = useState(0)
  const [isActivityPanelOpen, setIsActivityPanelOpen] = useState(false)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isGuideSaved, setIsGuideSaved] = useState(hasSeenDashboardGuide)

  const overview = overviewQuery.data
  const todayData = todayQuery.data
  const updates = updatesQuery.data ?? []

  const isLoading = overviewQuery.isLoading || todayQuery.isLoading || updatesQuery.isLoading
  const isError = overviewQuery.isError || todayQuery.isError || updatesQuery.isError
  const isEmpty = !isLoading &&
    (overview?.activeApplications ?? 0) === 0 &&
    (todayData?.todayActions.length ?? 0) === 0 &&
    (todayData?.weekSchedule.length ?? 0) === 0

  useEffect(() => {
    if (isGuideOpen || isGuideSaved) return
    setIsGuideSaved(true)
    void markDashboardGuideSeen()
  }, [isGuideOpen, isGuideSaved])

  const topUpdates = updates.slice(0, 3)

  function handleOpenGuide() {
    setGuideStep(0)
    setIsGuideOpen(true)
  }

  function handleCloseGuide() {
    setIsGuideOpen(false)
  }

  useEscapeClose(isGuideOpen, handleCloseGuide)
  useEscapeClose(isActivityPanelOpen, () => setIsActivityPanelOpen(false))

  function handleNextGuide() {
    if (guideStep < guideSteps.length - 1) {
      setGuideStep((prev) => prev + 1)
      return
    }
    setIsGuideOpen(false)
    setIsCreateDialogOpen(true)
  }

  function navigateToApplication(applicationId: string | null) {
    if (!applicationId) return
    router.push(`/applications/${applicationId}`)
  }

  return (
    <>
      <div className="sticky top-0 z-40 flex h-auto flex-wrap items-center gap-2.5 border-b border-[var(--color-border-subtle)] bg-white px-4 py-3 md:h-[var(--height-topbar)] md:flex-nowrap md:px-8 md:py-0">
        <MobileSidebarToggle />
        <div className="flex-1 text-[15px] font-semibold text-[var(--color-text-primary)]">대시보드</div>
        <NotificationBell />

        <button
          type="button"
          title="사용 가이드"
          onClick={handleOpenGuide}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border)] bg-white text-[13px] font-semibold text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-secondary)]"
        >
          ?
        </button>
      </div>

      <div className="min-w-0 flex-1 overflow-auto px-4 py-4 md:px-8 md:py-8">
        <div className="max-w-[1100px]">
          {isError ? (
            <div className="mb-7 rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white px-6 py-10 text-center">
              <div className="text-[16px] font-bold text-[var(--color-text-primary)]">대시보드 데이터를 불러오지 못했습니다</div>
              <div className="mt-2 text-[13px] text-[var(--color-text-secondary)]">잠시 후 다시 시도해 주세요.</div>
            </div>
          ) : null}

          <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-[22px] font-bold tracking-[-0.4px] text-[var(--color-text-primary)]">
                안녕하세요, {userName}님
              </div>
              <div className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
                {isEmpty ? '첫 지원을 추가하고 취업 준비를 시작해봐요' : '오늘도 차근차근 준비해봐요'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsCreateDialogOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-[var(--color-primary)] px-[18px] text-[13.5px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)]"
            >
              <svg viewBox="0 0 15 15" fill="none" className="h-[15px] w-[15px]">
                <path d="M7.5 1v13M1 7.5h13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              새 지원 추가
            </button>
          </div>

          {!isError ? (
            <>
          <div className="mb-7 grid grid-cols-1 gap-[14px] md:grid-cols-3">
            <div className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-white px-[22px] py-5">
              <div className="text-[12px] font-medium text-[var(--color-text-tertiary)]">진행 중 지원</div>
              <div className="text-[30px] leading-none font-bold tracking-[-0.8px] text-[var(--color-primary)]">{overview?.activeApplications ?? 0}</div>
              <div className="text-[12px] text-[var(--color-text-tertiary)]">
                <span className="font-medium text-[var(--color-primary)]">+{overview?.newApplicationsThisWeek ?? 0}</span> 이번 주 새로 추가
              </div>
            </div>
            <div className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-white px-[22px] py-5">
              <div className="text-[12px] font-medium text-[var(--color-text-tertiary)]">이번 주 일정</div>
              <div className="text-[30px] leading-none font-bold tracking-[-0.8px] text-[var(--color-warning)]">{overview?.thisWeekEventsCount ?? 0}</div>
              <div className="text-[12px] text-[var(--color-text-tertiary)]">
                {todayData?.weekSchedule[0]?.startAt
                  ? <><span className="font-medium text-[var(--color-warning)]">D-{Math.max(differenceInCalendarDays(parseISO(todayData.weekSchedule[0].startAt), new Date()), 0)}</span> 가장 빠른 일정</>
                  : '아직 없어요'}
              </div>
            </div>
            <div className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-white px-[22px] py-5">
              <div className="text-[12px] font-medium text-[var(--color-text-tertiary)]">결과 확인 필요</div>
              <div className="text-[30px] leading-none font-bold tracking-[-0.8px] text-[var(--color-text-primary)]">{overview?.resultFollowupNeededCount ?? 0}</div>
              <div className="text-[12px] text-[var(--color-text-tertiary)]">결과 업데이트가 없는 지원</div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
            <div className="flex flex-col gap-5">
              <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-white">
                <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-4">
                  <div className="text-[13.5px] font-semibold text-[var(--color-text-primary)]">오늘의 할 일</div>
                  <Link href="/applications" className="text-[12px] font-medium text-[var(--color-primary)] hover:underline">전체 보기</Link>
                </div>
                {(todayData?.todayActions.length ?? 0) > 0 ? (
                  <div className="px-5 py-4">
                    <div className="flex flex-col">
                      {todayData?.todayActions.map((action) => {
                        const chip = getActionChip(action.taskType)
                        const when = formatActionWhen(action)
                        return (
                          <button
                            key={`${action.kind}-${action.id}`}
                            type="button"
                            onClick={() => navigateToApplication(action.applicationId)}
                            className="mx-[-4px] flex cursor-pointer items-stretch overflow-hidden rounded-[var(--radius-sm)] border-b border-[var(--color-border-subtle)] text-left transition-colors last:border-b-0 hover:bg-[var(--color-surface)]"
                          >
                            <div className={`w-[3px] shrink-0 self-stretch ${chip.bar}`} />
                            <div className="min-w-0 flex-1 px-[10px] py-[11px]">
                              <div className="truncate text-[13.5px] font-medium text-[var(--color-text-primary)]">
                                {action.companyName ? `${action.companyName} ${action.title}` : action.title}
                              </div>
                              <div className={`mt-0.5 text-[12px] ${when.urgent ? 'font-semibold text-[var(--color-destructive)]' : 'text-[var(--color-text-tertiary)]'}`}>
                                {when.label}
                              </div>
                            </div>
                            <span className={`mr-[10px] mt-[11px] h-fit rounded-[4px] px-[7px] py-[2px] text-[11px] font-medium ${chip.chip}`}>
                              {chip.label}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
                    <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-alt)] text-[var(--color-text-tertiary)]">
                      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                        <path d="M7 11h8M7 7h8M7 15h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        <rect x="1.5" y="1.5" width="19" height="19" rx="3" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    </div>
                    <div className="text-[14px] font-semibold text-[var(--color-text-primary)]">할 일이 없어요</div>
                    <div className="max-w-[240px] text-[13px] leading-5 text-[var(--color-text-tertiary)]">지원서를 추가하면 일정과 할 일이 여기에 표시돼요</div>
                    <button type="button" onClick={() => setIsCreateDialogOpen(true)} className="mt-1 inline-flex h-9 items-center gap-1.5 rounded-[var(--radius)] bg-[var(--color-primary)] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)]">
                      첫 지원 추가하기
                    </button>
                  </div>
                )}
              </section>

              <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-white">
                <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-4">
                  <div className="text-[13.5px] font-semibold text-[var(--color-text-primary)]">최근 활동</div>
                  <button type="button" onClick={() => setIsActivityPanelOpen(true)} className="text-[12px] font-medium text-[var(--color-primary)] hover:underline">
                    전체 활동 보기 →
                  </button>
                </div>
                <div className="px-5 py-4">
                  <div className="flex flex-col">
                    {topUpdates.length > 0 ? topUpdates.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateToApplication(item.applicationId)}
                        className="flex items-center gap-2.5 border-b border-[var(--color-border-subtle)] py-[9px] text-left transition-opacity first:pt-0 last:border-b-0 last:pb-0 hover:opacity-75"
                      >
                        <div className={`h-[7px] w-[7px] shrink-0 rounded-full ${getUpdateDotClass(item.type)}`} />
                        <span className="flex-1 text-[12.5px] leading-[1.4] text-[var(--color-text-secondary)]">
                          <strong className="font-semibold text-[var(--color-text-primary)]">{item.companyName ?? '지원'}</strong> {item.body ?? item.title}
                        </span>
                        <span className="shrink-0 text-[11px] text-[var(--color-text-tertiary)]">{formatRelativeTimeLabel(item.createdAt)}</span>
                      </button>
                    )) : <div className="text-[13px] text-[var(--color-text-tertiary)]">아직 활동이 없어요.</div>}
                  </div>
                </div>
              </section>
            </div>

            <div className="flex flex-col gap-5">
              <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-white">
                <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-4">
                  <div className="text-[13.5px] font-semibold text-[var(--color-text-primary)]">이번 주 일정</div>
                  <Link href="/calendar" className="text-[12px] font-medium text-[var(--color-primary)] hover:underline">캘린더 보기</Link>
                </div>
                {(todayData?.weekSchedule.length ?? 0) > 0 ? (
                  <div className="px-5 py-4">
                    <div className="flex flex-col gap-0">
                      {todayData?.weekSchedule.map((item) => {
                        const date = formatScheduleDate(item)
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => navigateToApplication(item.applicationId)}
                            className="mx-[-4px] flex cursor-pointer items-start gap-3 rounded-[var(--radius-sm)] border-b border-[var(--color-border-subtle)] px-1 py-[11px] text-left transition-colors first:pt-0 last:border-b-0 last:pb-0 hover:bg-[var(--color-surface)]"
                          >
                            <div className="w-9 shrink-0 text-center">
                              <div className="text-[10px] uppercase tracking-[0.3px] text-[var(--color-text-tertiary)]">{date.month}</div>
                              <div className={`text-[18px] leading-[1.2] font-bold ${date.isToday ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-primary)]'}`}>{date.day}</div>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-[13px] font-semibold text-[var(--color-text-primary)]">{item.title}</div>
                              <div className="mt-px text-[12px] text-[var(--color-text-secondary)]">{item.companyName} · {item.roleName}</div>
                              <div className="mt-px text-[11px] text-[var(--color-text-tertiary)]">{date.time}</div>
                            </div>
                            <span className={`mt-0.5 shrink-0 rounded-[4px] px-[7px] py-[2px] text-[10px] font-semibold ${getScheduleBadge(item.type)}`}>
                              {getScheduleBadgeLabel(item.type)}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
                    <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-alt)] text-[var(--color-text-tertiary)]">
                      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                        <rect x="1.5" y="3.5" width="19" height="17" rx="2" stroke="currentColor" strokeWidth="1.5" />
                        <path d="M6 2v3M16 2v3M1.5 9h19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </div>
                    <div className="text-[14px] font-semibold text-[var(--color-text-primary)]">이번 주 일정이 없어요</div>
                    <div className="max-w-[240px] text-[13px] leading-5 text-[var(--color-text-tertiary)]">면접, 코딩테스트, 마감일 등을 여기서 확인해요</div>
                  </div>
                )}
              </section>
            </div>
          </div>
            </>
          ) : null}
        </div>
      </div>

      {isActivityPanelOpen ? (
        <>
          <button type="button" className="fixed inset-0 z-[899] bg-transparent" onClick={() => setIsActivityPanelOpen(false)} />
          <div className="fixed top-0 right-0 z-[900] flex h-screen w-full flex-col border-l border-[var(--color-border)] bg-white shadow-[-4px_0_24px_rgba(0,0,0,0.08)] md:w-[360px]">
            <div className="flex h-14 items-center justify-between border-b border-[var(--color-border)] px-5">
              <div className="text-[14px] font-semibold text-[var(--color-text-primary)]">최근 활동</div>
              <button type="button" onClick={() => setIsActivityPanelOpen(false)} className="flex h-7 w-7 items-center justify-center rounded-[5px] text-[18px] text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]">
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-2">
              {updates.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToApplication(item.applicationId)}
                  className="flex w-full items-start gap-3 border-b border-[var(--color-border-subtle)] py-3 text-left transition-opacity last:border-b-0 hover:opacity-75"
                >
                  <div className={`mt-1 h-[7px] w-[7px] shrink-0 rounded-full ${getUpdateDotClass(item.type)}`} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] leading-[1.45] text-[var(--color-text-primary)]">
                      <strong className="font-semibold">{item.companyName ?? '지원'}</strong> {item.body ?? item.title}
                    </div>
                    <div className="mt-1 text-[11px] text-[var(--color-text-tertiary)]">{formatRelativeTimeLabel(item.createdAt)}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : null}

      {isGuideOpen ? (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[rgba(15,17,23,0.5)] backdrop-blur-[4px]">
          <div className="relative flex h-[100dvh] w-full flex-col rounded-none bg-white px-4 pt-8 pb-6 shadow-[0_24px_64px_rgba(0,0,0,0.18),0_4px_16px_rgba(0,0,0,0.08)] md:h-auto md:w-[520px] md:rounded-[var(--radius-xl)] md:px-10 md:pt-9 md:pb-8">
            <button type="button" onClick={handleCloseGuide} className="absolute top-4 right-4 flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[18px] text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-secondary)]">
              ×
            </button>

            <div className="mb-7 flex gap-1.5">
              {guideSteps.map((_, index) => (
                <div key={index} className={`h-[3px] rounded-[2px] ${index <= guideStep ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border-subtle)]'}`} style={{ width: index === guideStep ? 24 : 8 }} />
              ))}
            </div>

            <div className="min-h-[160px] flex-1">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-[var(--radius-lg)] text-[22px]" style={{ background: guideSteps[guideStep].iconBg }}>
                {guideSteps[guideStep].icon}
              </div>
              <div className="mb-2 text-[20px] font-bold tracking-[-0.4px] text-[var(--color-text-primary)]">{guideSteps[guideStep].title}</div>
              <div className="mb-5 text-[14px] leading-[1.6] text-[var(--color-text-secondary)]">{guideSteps[guideStep].body}</div>
              <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-3.5">
                {guideSteps[guideStep].illustration.map((item) => (
                  <div key={item.text} className="flex items-center gap-2 py-1 text-[12px] text-[var(--color-text-secondary)]">
                    <div className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: item.color }} />
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[var(--color-border-subtle)] pt-5">
              <div className="text-[12px] text-[var(--color-text-tertiary)]">{guideStep + 1} / {guideSteps.length}</div>
              <div className="flex gap-2">
                <button type="button" onClick={handleCloseGuide} className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] px-3.5 text-[13px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)]">
                  {guideStep === guideSteps.length - 1 ? '닫기' : '건너뛰기'}
                </button>
                <button type="button" onClick={handleNextGuide} className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius)] bg-[var(--color-primary)] px-[18px] text-[13px] font-semibold text-white hover:bg-[var(--color-primary-hover)]">
                  {guideStep === guideSteps.length - 1 ? '지원 추가하기' : '다음'}
                  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                    <path d="M3 6.5h7M7 3.5l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <CreateApplicationDialog open={isCreateDialogOpen} onClose={() => setIsCreateDialogOpen(false)} />
    </>
  )
}
