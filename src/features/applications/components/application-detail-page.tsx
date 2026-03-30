'use client'

import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'sonner'
import { useApplicationDetailQuery } from '../hooks/use-application-detail-query'
import { useUpdateApplicationStageMutation } from '../hooks/use-update-application-stage-mutation'
import { useUpdateApplicationMutation } from '../hooks/use-update-application-mutation'
import { useCreateApplicationScheduleMutation } from '../hooks/use-create-application-schedule-mutation'
import { StageChangeDropdown } from './stage-change-dropdown'
import { EditApplicationDialog } from './edit-application-dialog'
import {
  STAGE_LABELS,
  STAGE_BADGE_CLASSES,
  RESULT_STATUS_LABELS,
  SOURCE_PLATFORM_LABELS,
  COMPANY_GROUP_LABELS,
} from '@/constants/application-stage'
import type { ApplicationStage } from '@/constants/application-stage'
import { getApplicationDday } from '../utils/get-application-dday'
import { differenceInCalendarDays, format } from 'date-fns'
import { ko } from 'date-fns/locale'

interface Props {
  id: string
}

export function ApplicationDetailPage({ id }: Props) {
  const { data, isLoading, isError } = useApplicationDetailQuery(id)
  const { mutate: changeStage } = useUpdateApplicationStageMutation()
  const { mutateAsync: updateApplication, isPending: isUpdatePending } = useUpdateApplicationMutation()
  const { mutateAsync: createSchedule, isPending: isCreateSchedulePending } = useCreateApplicationScheduleMutation()
  const [stageDropdown, setStageDropdown] = useState<{
    currentStage: ApplicationStage
    anchorRect: DOMRect
  } | null>(null)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [notesDraft, setNotesDraft] = useState<string | null>(null)
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false)
  const [scheduleType, setScheduleType] = useState('coding_test')
  const [scheduleDate, setScheduleDate] = useState('')
  const [scheduleTime, setScheduleTime] = useState('')
  const [schedulePlace, setSchedulePlace] = useState('')
  const [scheduleMemo, setScheduleMemo] = useState('')

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="text-center">
          <p className="text-[15px] font-semibold text-[var(--color-text-primary)]">지원 항목을 찾을 수 없어요</p>
          <p className="mt-1.5 text-[13.5px] text-[var(--color-text-secondary)]">삭제되었거나 잘못된 주소입니다.</p>
          <Link href="/applications" className="mt-4 inline-block text-[13px] text-[var(--color-primary)] hover:underline">
            지원 목록으로 돌아가기
          </Link>
        </div>
      </div>
    )
  }

  const { application, linkedAssets, scheduleEvents } = data
  const currentNotes = notesDraft ?? application.notes ?? ''
  const stageLabel = STAGE_LABELS[application.currentStage]
  const stageBadgeClass = STAGE_BADGE_CLASSES[application.currentStage]
  const resultLabel = RESULT_STATUS_LABELS[application.resultStatus]
  const dday = getApplicationDday(application.deadlineAt)
  const companyInitial = application.companyName.slice(0, 2)

  function formatDate(dateStr: string | null) {
    if (!dateStr) return '—'
    try {
      return format(new Date(dateStr), 'yyyy.MM.dd', { locale: ko })
    } catch {
      return '—'
    }
  }

  function formatDateSub(dateStr: string | null) {
    if (!dateStr) return '—'
    const diff = differenceInCalendarDays(new Date(), new Date(dateStr))
    if (diff === 0) return '오늘'
    if (diff > 0) return `${diff}일 전`
    return `D-${Math.abs(diff)}`
  }

  function formatEventDate(startAt: string, endAt: string | null, allDay: boolean) {
    try {
      if (allDay) {
        return format(new Date(startAt), 'yyyy. M. d', { locale: ko })
      }

      const start = format(new Date(startAt), 'yyyy. M. d HH:mm', { locale: ko })
      if (!endAt) return start
      const end = format(new Date(endAt), 'HH:mm', { locale: ko })
      return `${start} - ${end}`
    } catch {
      return '일정 미정'
    }
  }

  function formatEventDday(startAt: string) {
    const diff = differenceInCalendarDays(new Date(startAt), new Date())
    if (diff < 0) return null
    if (diff === 0) return 'D-Day'
    return `D-${diff}`
  }

  function getAssetTypeLabel(type: string) {
    switch (type) {
      case 'resume':
        return '이력서'
      case 'cover_letter':
        return '자기소개서'
      case 'portfolio':
        return '포트폴리오'
      case 'assignment':
        return '과제'
      case 'interview_note':
        return '면접 노트'
      default:
        return '자료'
    }
  }

  function getScheduleTypeLabel(type: string) {
    switch (type) {
      case 'deadline':
        return '서류 마감'
      case 'assignment':
        return '인적성검사'
      case 'coding_test':
        return '코딩테스트'
      case 'interview':
        return '면접'
      case 'result_expected':
        return '결과 발표'
      default:
        return '일정'
    }
  }

  const handleStageChange = (nextStage: ApplicationStage) => {
    changeStage(
      { id, nextStage },
      {
        onSuccess: () => {
          toast.success(`단계가 "${STAGE_LABELS[nextStage]}"으로 변경되었어요`)
        },
      },
    )
  }

  const hasDirtyNotes = currentNotes !== (application.notes ?? '')

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-[var(--color-surface)]">
      {/* Topbar */}
      <div className="flex h-[56px] shrink-0 items-center gap-2.5 border-b border-[var(--color-border-subtle)] bg-white px-7 sticky top-0 z-40">
        <nav className="flex items-center gap-1.5 text-[13px] text-[var(--color-text-tertiary)]">
          <Link href="/applications" className="text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-primary)]">
            지원 관리
          </Link>
          <span className="text-[12px]">›</span>
          <span className="font-medium text-[var(--color-text-primary)]">
            {application.companyName} · {application.roleName}
          </span>
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsEditOpen(true)}
            className="flex h-8 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
          >
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <path d="M9 2l2 2L4 11H2V9L9 2z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
            </svg>
            편집
          </button>
          <button
            type="button"
            aria-label="알림"
            className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] border border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 1.5A4.5 4.5 0 003.5 6v2.5L2 10.5h12L12.5 8.5V6A4.5 4.5 0 008 1.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
              <path d="M6.5 11.5a1.5 1.5 0 003 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto px-7 py-7">
        {/* Title section */}
        <div className="mb-4 rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white px-7 py-6">
          <div className="mb-3.5 flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-alt)] text-[16px] font-bold text-[var(--color-text-secondary)]">
              {companyInitial}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-[22px] font-bold tracking-tight text-[var(--color-text-primary)]">{application.companyName}</h1>
              <p className="mt-0.5 text-[15px] text-[var(--color-text-secondary)]">{application.roleName}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                setStageDropdown({ currentStage: application.currentStage, anchorRect: rect })
              }}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2.5 py-1 text-[12px] font-semibold transition-all hover:brightness-95 ${stageBadgeClass}`}
            >
              {stageLabel}
              <svg width="8" height="8" viewBox="0 0 8 8" fill="none" className="opacity-50">
                <path d="M1 2.5L4 5.5L7 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            {dday.label && (
              <span className={`rounded-[4px] px-1.5 py-0.5 text-[11.5px] font-semibold ${dday.cssClass}`}>
                {dday.label}
              </span>
            )}
            {application.employmentType && (
              <span className="inline-flex items-center rounded-[6px] bg-[var(--color-surface-alt)] px-2 py-0.5 text-[12px] font-medium text-[var(--color-text-secondary)]">
                {application.employmentType}
              </span>
            )}
            {application.industry && (
              <span className="inline-flex items-center rounded-[6px] bg-[#F9FAFB] px-2 py-0.5 text-[12px] font-medium text-[#9CA3AF]">
                {application.industry}
              </span>
            )}
          </div>

          <div className="mt-4 flex border-t border-[var(--color-border-subtle)] pt-4">
            {[
              { label: '지원일', value: formatDate(application.appliedAt), sub: formatDateSub(application.appliedAt) },
              { label: '서류 마감', value: formatDate(application.deadlineAt), sub: dday.label ?? '—' },
              { label: '현재 단계', value: stageLabel, sub: application.lastActivityAt ? formatDate(application.lastActivityAt) : '—' },
              { label: '결과', value: resultLabel, sub: application.resultAnnouncedAt ? formatDate(application.resultAnnouncedAt) : '—' },
            ].map((item, i) => (
              <div
                key={i}
                className={`flex flex-1 flex-col gap-[3px] px-5 ${i === 0 ? 'pl-0' : ''} ${i < 3 ? 'border-r border-[var(--color-border-subtle)]' : ''}`}
              >
                <span className="text-[11px] font-semibold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">
                  {item.label}
                </span>
                <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                  {item.value}
                </span>
                <span className="text-[11.5px] text-[var(--color-text-tertiary)]">{item.sub}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-[1fr_360px] items-start gap-4">
          {/* Main column */}
          <div className="flex flex-col gap-3.5">
            {/* Job posting info */}
            <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-3.5">
                <h2 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                  <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="text-[var(--color-text-tertiary)]">
                    <rect x="1" y="2" width="13" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
                    <path d="M5 6h5M5 9h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                  </svg>
                  공고 정보
                </h2>
                {application.postingUrl ? (
                  <a
                    href={application.postingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[12.5px] font-medium text-[var(--color-primary)] hover:underline"
                  >
                    공고 원문 보기 ↗
                  </a>
                ) : null}
              </div>
              <div className="px-5 py-[18px]">
                {application.postingUrl ? (
                  <div className="mb-3.5 flex items-center gap-2 rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3.5 py-2.5">
                    <svg width="13" height="13" viewBox="0 0 13 13" fill="none" className="shrink-0 text-[var(--color-text-tertiary)]">
                      <path d="M5 7.5a3 3 0 004.5 0l1.5-1.5a3 3 0 00-4.5-4L5 3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                      <path d="M8 5.5a3 3 0 00-4.5 0L2 7a3 3 0 004.5 4l1-1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                    </svg>
                    <a
                      href={application.postingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 truncate text-[13px] text-[var(--color-primary)] transition-colors hover:underline"
                    >
                      {application.postingUrl}
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!application.postingUrl || !navigator?.clipboard) return
                        await navigator.clipboard.writeText(application.postingUrl)
                        toast.success('URL이 복사되었어요')
                      }}
                      className="shrink-0 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
                    >
                      복사
                    </button>
                  </div>
                ) : null}

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: '마감일', value: formatDate(application.deadlineAt) },
                    { label: '플랫폼', value: application.sourcePlatform ? SOURCE_PLATFORM_LABELS[application.sourcePlatform] : null },
                    { label: '고용형태', value: application.employmentType },
                    { label: '직군', value: application.roleName },
                    { label: '기업규모', value: application.companyGroup ? COMPANY_GROUP_LABELS[application.companyGroup] : null },
                    { label: '지역', value: application.location },
                  ].map((item) => (
                    <div key={item.label} className="flex flex-col gap-[3px]">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">
                        {item.label}
                      </span>
                      <span className={`text-[13.5px] font-medium ${item.value ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'}`}>
                        {item.value ?? '—'}
                      </span>
                    </div>
                  ))}
                </div>

                {application.postingSummary && (
                  <div className="mt-3.5 rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3.5 py-3">
                    <p className="text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                      {application.postingSummary}
                    </p>
                  </div>
                )}
              </div>
            </section>

            <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-3.5">
                <h2 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                  <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="text-[var(--color-text-tertiary)]">
                    <path d="M3 2h6l3 3v8H3V2z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                    <path d="M9 2v3h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  지원 자료
                </h2>
                <button type="button" className="text-[12.5px] font-medium text-[var(--color-primary)] transition-colors hover:underline">
                  + 자료 연결
                </button>
              </div>
              <div className="px-5 py-[18px]">
                {linkedAssets.length === 0 ? (
                  <p className="text-[13px] text-[var(--color-text-tertiary)]">연결된 자료가 없어요.</p>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {linkedAssets.map((asset) => (
                      <div key={asset.id} className="flex items-center gap-3 rounded-[var(--radius)] border border-[var(--color-border-subtle)] px-3.5 py-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--color-surface)] text-[16px]">
                          {asset.type === 'resume' ? '📄' : asset.type === 'cover_letter' ? '✍️' : asset.type === 'portfolio' ? '🗂️' : '📎'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-[var(--color-text-primary)]">{asset.title}</p>
                          <p className="text-[12px] text-[var(--color-text-tertiary)]">{formatDate(asset.linkedAt)} 연결</p>
                        </div>
                        <span className="rounded-full bg-[var(--color-surface)] px-2 py-1 text-[11px] font-medium text-[var(--color-text-secondary)]">
                          {getAssetTypeLabel(asset.type)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-3.5">
                <h2 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                  <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="text-[var(--color-text-tertiary)]">
                    <path d="M2.5 2.5h10v9.5l-2-1.5-2 1.5-2-1.5-2 1.5V2.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                    <path d="M5 6h5M5 8.5h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                  </svg>
                  메모
                </h2>
                {hasDirtyNotes ? (
                  <button
                    type="button"
                    disabled={isUpdatePending}
                    onClick={async () => {
                      await updateApplication({ id, notes: currentNotes || null })
                      toast.success('메모가 저장되었어요')
                    }}
                    className="text-[12.5px] font-medium text-[var(--color-primary)] transition-colors hover:underline disabled:opacity-60"
                  >
                    저장
                  </button>
                ) : null}
              </div>
              <div className="px-5 py-[18px]">
                <textarea
                  value={currentNotes}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="이 지원에 관한 메모를 자유롭게 작성하세요. 지원 동기, 준비 상황, 참고 사항 등을 기록해두면 도움이 됩니다."
                  className="min-h-[180px] w-full resize-none rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-3 text-[13.5px] leading-relaxed text-[var(--color-text-secondary)] outline-none transition-colors focus:border-[var(--color-primary)]"
                />
              </div>
            </section>
          </div>

          <div className="flex flex-col gap-3.5">
            <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-3.5">
                <h2 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                  <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="text-[var(--color-text-tertiary)]">
                    <rect x="1" y="2" width="13" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
                    <path d="M4 1v2M11 1v2M1 6h13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                  </svg>
                  일정 타임라인
                </h2>
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(true)}
                  className="text-[12.5px] font-medium text-[var(--color-primary)] transition-colors hover:underline"
                >
                  + 일정 추가
                </button>
              </div>
              <div className="px-5 py-[18px]">
                {scheduleEvents.length === 0 ? (
                  <p className="text-[13px] text-[var(--color-text-tertiary)]">등록된 일정이 없어요.</p>
                ) : (
                  <div className="flex flex-col">
                    {scheduleEvents.map((event, index) => {
                      const eventDday = formatEventDday(event.startAt)

                      return (
                        <div key={event.id} className={`flex gap-3 py-3 ${index < scheduleEvents.length - 1 ? 'border-b border-[var(--color-border-subtle)]' : ''}`}>
                          <div className="flex w-4 shrink-0 flex-col items-center">
                            <div className={`mt-1 h-2.5 w-2.5 rounded-full ${event.status === 'completed' ? 'bg-[var(--color-primary)]' : eventDday === 'D-Day' || eventDday === 'D-1' ? 'bg-[var(--color-destructive)]' : 'bg-[var(--color-border)]'}`} />
                            {index < scheduleEvents.length - 1 ? <div className="mt-1 w-px flex-1 bg-[var(--color-border-subtle)]" /> : null}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={`text-[13px] font-semibold ${event.status === 'completed' ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-primary)]'}`}>{event.title}</p>
                            <p className="mt-0.5 text-[12px] text-[var(--color-text-secondary)]">
                              {formatEventDate(event.startAt, event.endAt, event.allDay)}
                            </p>
                            {event.description ? (
                              <p className="mt-1 text-[12px] leading-relaxed text-[var(--color-text-tertiary)]">{event.description}</p>
                            ) : null}
                          </div>
                          {eventDday ? (
                            <div className="shrink-0">
                              <span className={`rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold ${eventDday === 'D-Day' || eventDday === 'D-1' ? 'bg-[var(--color-destructive-soft)] text-[var(--color-destructive)]' : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)]'}`}>
                                {eventDday}
                              </span>
                            </div>
                          ) : null}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Stage change dropdown */}
      {stageDropdown && (
        <StageChangeDropdown
          currentStage={stageDropdown.currentStage}
          anchorRect={stageDropdown.anchorRect}
          onSelect={(nextStage) => {
            handleStageChange(nextStage)
            setStageDropdown(null)
          }}
          onClose={() => setStageDropdown(null)}
        />
      )}

      <EditApplicationDialog
        open={isEditOpen}
        application={application}
        onClose={() => setIsEditOpen(false)}
      />

      {isScheduleModalOpen ? (
        <div
          className="fixed inset-0 z-[180] flex items-center justify-center bg-[rgba(15,23,42,0.42)] p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsScheduleModalOpen(false)
            }
          }}
        >
          <div className="w-full max-w-[520px] rounded-[var(--radius-xl)] bg-white shadow-[0_20px_60px_rgba(15,23,42,0.24)]">
            <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-6 py-4">
              <h2 className="text-[18px] font-semibold text-[var(--color-text-primary)]">일정 추가</h2>
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
              >
                ×
              </button>
            </div>
            <div className="grid gap-4 px-6 py-5">
              <label className="grid gap-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                일정 유형
                <select
                  value={scheduleType}
                  onChange={(e) => setScheduleType(e.target.value)}
                  className="h-10 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none"
                >
                  <option value="deadline">서류 마감</option>
                  <option value="assignment">인적성검사</option>
                  <option value="coding_test">코딩테스트</option>
                  <option value="interview">1차 면접</option>
                  <option value="interview">2차 면접</option>
                  <option value="interview">최종 면접</option>
                  <option value="result_expected">결과 발표</option>
                  <option value="custom">기타</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                  날짜
                  <input value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} type="date" className="h-10 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none" />
                </label>
                <label className="grid gap-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                  시간
                  <input value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} type="time" className="h-10 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none" />
                </label>
              </div>
              <label className="grid gap-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                장소 / 방식
                <input value={schedulePlace} onChange={(e) => setSchedulePlace(e.target.value)} type="text" placeholder="예: 온라인, 강남 사무실" className="h-10 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none" />
              </label>
              <label className="grid gap-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                메모
                <textarea value={scheduleMemo} onChange={(e) => setScheduleMemo(e.target.value)} placeholder="준비 사항 등을 기록하세요" className="min-h-[88px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 py-2.5 text-[13.5px] text-[var(--color-text-primary)] outline-none" />
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-[var(--color-border-subtle)] px-6 py-4">
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-4 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)]"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isCreateSchedulePending}
                onClick={async () => {
                  if (!scheduleDate || !scheduleTime) return

                  await createSchedule({
                    applicationId: id,
                    title: getScheduleTypeLabel(scheduleType),
                    type: scheduleType as 'deadline' | 'submission' | 'coding_test' | 'assignment' | 'interview' | 'result_expected' | 'custom',
                    startAt: new Date(`${scheduleDate}T${scheduleTime}:00`).toISOString(),
                    description: [schedulePlace.trim(), scheduleMemo.trim()].filter(Boolean).join(' · ') || undefined,
                    stage: application.currentStage,
                  })
                  toast.success('일정이 추가되었어요')
                  setIsScheduleModalOpen(false)
                  setScheduleDate('')
                  setScheduleTime('')
                  setSchedulePlace('')
                  setScheduleMemo('')
                }}
                className="h-9 rounded-[var(--radius)] bg-[var(--color-primary)] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
              >
                추가
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
