'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { useApplicationDetailQuery } from '../hooks/use-application-detail-query'
import { useUpdateApplicationStageMutation } from '../hooks/use-update-application-stage-mutation'
import { useDeleteApplicationMutation } from '../hooks/use-delete-application-mutation'
import { StageChangeDropdown } from './stage-change-dropdown'
import { EditApplicationDialog } from './edit-application-dialog'
import {
  STAGE_LABELS,
  STAGE_BADGE_CLASSES,
  RESULT_STATUS_LABELS,
  RESULT_STATUS_CLASSES,
  SOURCE_PLATFORM_LABELS,
  COMPANY_GROUP_LABELS,
  ENDED_STAGES,
} from '@/constants/application-stage'
import type { ApplicationStage } from '@/constants/application-stage'
import { getApplicationDday } from '../utils/get-application-dday'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'

interface Props {
  id: string
}

export function ApplicationDetailPage({ id }: Props) {
  const router = useRouter()
  const { data, isLoading, isError } = useApplicationDetailQuery(id)
  const { mutate: changeStage } = useUpdateApplicationStageMutation()
  const { mutateAsync: deleteApplication, isPending: isDeletePending } = useDeleteApplicationMutation()
  const [stageDropdown, setStageDropdown] = useState<{
    currentStage: ApplicationStage
    anchorRect: DOMRect
  } | null>(null)
  const [isEditOpen, setIsEditOpen] = useState(false)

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

  const { application, stageHistories } = data
  const stageLabel = STAGE_LABELS[application.currentStage]
  const stageBadgeClass = STAGE_BADGE_CLASSES[application.currentStage]
  const resultLabel = RESULT_STATUS_LABELS[application.resultStatus]
  const resultBadgeClass = RESULT_STATUS_CLASSES[application.resultStatus]
  const dday = getApplicationDday(application.deadlineAt)
  const companyInitial = application.companyName.slice(0, 2)
  const isEnded = ENDED_STAGES.includes(application.currentStage)

  function formatDate(dateStr: string | null) {
    if (!dateStr) return '—'
    try {
      return format(new Date(dateStr), 'yyyy.MM.dd', { locale: ko })
    } catch {
      return '—'
    }
  }

  function formatDateTime(dateStr: string | null) {
    if (!dateStr) return '—'
    try {
      return format(new Date(dateStr), 'yyyy.MM.dd HH:mm', { locale: ko })
    } catch {
      return '—'
    }
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-[var(--color-surface)]">
      {/* Topbar */}
      <div className="flex h-[56px] shrink-0 items-center gap-2.5 border-b border-[var(--color-border-subtle)] bg-white px-7 sticky top-0 z-40">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-[13px] text-[var(--color-text-tertiary)]">
          <Link href="/applications" className="text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-primary)]">
            지원 관리
          </Link>
          <span className="text-[12px]">/</span>
          <span className="font-medium text-[var(--color-text-primary)]">
            {application.companyName}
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

          {/* Badge row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`inline-flex items-center rounded-[6px] px-2.5 py-1 text-[12px] font-semibold ${stageBadgeClass}`}>
              {stageLabel}
            </span>
            <span className={`inline-flex items-center rounded-[6px] px-2 py-0.5 text-[12px] font-medium ${resultBadgeClass}`}>
              {resultLabel}
            </span>
            {dday.label && (
              <span className={`rounded-[4px] px-1.5 py-0.5 text-[11.5px] font-semibold ${dday.cssClass}`}>
                {dday.label}
              </span>
            )}
            {application.sourcePlatform && (
              <span className="inline-flex items-center rounded-[6px] bg-[var(--color-surface-alt)] px-2 py-0.5 text-[12px] font-medium text-[var(--color-text-secondary)]">
                {SOURCE_PLATFORM_LABELS[application.sourcePlatform]}
              </span>
            )}
            {isEnded && (
              <span className="inline-flex items-center rounded-[6px] bg-[#F9FAFB] px-2 py-0.5 text-[12px] font-medium text-[#9CA3AF]">
                종료
              </span>
            )}
          </div>

          {/* Summary strip */}
          <div className="mt-4 flex border-t border-[var(--color-border-subtle)] pt-4">
            {[
              { label: '지원일', value: formatDate(application.appliedAt) },
              { label: '마감일', value: formatDate(application.deadlineAt) },
              { label: '최근 활동', value: formatDate(application.lastActivityAt) },
              { label: '등록일', value: formatDate(application.createdAt) },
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
              </div>
              <div className="px-5 py-[18px]">
                {application.postingUrl ? (
                  <div className="mb-3.5 flex items-center gap-2 rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3.5 py-2.5">
                    <svg width="13" height="13" viewBox="0 0 13 13" fill="none" className="shrink-0 text-[var(--color-text-tertiary)]">
                      <path d="M5 3H2.5a1 1 0 00-1 1v6.5a1 1 0 001 1H9a1 1 0 001-1V9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                      <path d="M7 1.5h4.5V6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M5.5 7.5L11.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                    </svg>
                    <a
                      href={application.postingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 truncate text-[13px] text-[var(--color-primary)] transition-colors hover:underline"
                    >
                      {application.postingUrl}
                    </a>
                  </div>
                ) : null}

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: '산업군', value: application.industry },
                    { label: '기업규모', value: application.companyGroup ? COMPANY_GROUP_LABELS[application.companyGroup] : null },
                    { label: '고용형태', value: application.employmentType },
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

            {/* Notes */}
            <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-3.5">
                <h2 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                  <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="text-[var(--color-text-tertiary)]">
                    <path d="M3 3.5h9M3 6.5h9M3 9.5h5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                  </svg>
                  메모
                </h2>
              </div>
              <div className="px-5 py-[18px]">
                <p className="min-h-[60px] whitespace-pre-wrap text-[13.5px] leading-relaxed text-[var(--color-text-secondary)]">
                  {application.notes ?? '메모가 없어요.'}
                </p>
              </div>
            </section>

            {/* Stage history */}
            {stageHistories.length > 0 && (
              <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
                <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-3.5">
                  <h2 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="text-[var(--color-text-tertiary)]">
                      <circle cx="7.5" cy="7.5" r="6" stroke="currentColor" strokeWidth="1.3"/>
                      <path d="M7.5 4v3.5l2.5 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    단계 이력
                  </h2>
                </div>
                <div className="px-5 py-[18px]">
                  <div className="flex flex-col">
                    {stageHistories.map((h, i) => (
                      <div
                        key={h.id}
                        className={`flex items-start gap-3 py-2.5 ${i < stageHistories.length - 1 ? 'border-b border-[var(--color-border-subtle)]' : ''} ${i === 0 ? 'pt-0' : ''}`}
                      >
                        <div className="mt-[5px] h-2 w-2 shrink-0 rounded-full bg-[var(--color-primary)]" />
                        <div className="flex-1">
                          <p className="text-[13px] leading-snug text-[var(--color-text-primary)]">
                            <span className="font-semibold">
                              {h.previousStage ? STAGE_LABELS[h.previousStage as ApplicationStage] : '—'}
                            </span>
                            <span className="mx-1.5 text-[var(--color-text-tertiary)]">→</span>
                            <span className="font-semibold">
                              {STAGE_LABELS[h.nextStage as ApplicationStage] ?? h.nextStage}
                            </span>
                          </p>
                          {h.memo && (
                            <p className="mt-1 text-[12.5px] text-[var(--color-text-secondary)]">{h.memo}</p>
                          )}
                          <p className="mt-[2px] text-[11.5px] text-[var(--color-text-tertiary)]">
                            {formatDateTime(h.changedAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Side column */}
          <div className="flex flex-col gap-3.5">
            {/* Metadata */}
            <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
              <div className="border-b border-[var(--color-border-subtle)] px-5 py-3.5">
                <h2 className="text-[13.5px] font-semibold text-[var(--color-text-primary)]">상세 정보</h2>
              </div>
              <div className="px-5 py-[18px]">
                <dl className="flex flex-col">
                  {[
                    { key: '현재 단계', value: stageLabel },
                    { key: '결과', value: resultLabel },
                    { key: '플랫폼', value: application.sourcePlatform ? SOURCE_PLATFORM_LABELS[application.sourcePlatform] : '—' },
                    { key: '산업군', value: application.industry ?? '—' },
                    { key: '기업규모', value: application.companyGroup ? COMPANY_GROUP_LABELS[application.companyGroup] : '—' },
                    { key: '고용형태', value: application.employmentType ?? '—' },
                    { key: '지원일', value: formatDate(application.appliedAt) },
                    { key: '마감일', value: formatDate(application.deadlineAt) },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between border-b border-[var(--color-border-subtle)] py-2.5 text-[13px] last:border-b-0 last:pb-0 first:pt-0"
                    >
                      <dt className="font-medium text-[var(--color-text-secondary)]">{item.key}</dt>
                      <dd className="font-medium text-[var(--color-text-primary)]">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>

            {/* Quick actions */}
            <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
              <div className="border-b border-[var(--color-border-subtle)] px-5 py-3.5">
                <h2 className="text-[13.5px] font-semibold text-[var(--color-text-primary)]">빠른 액션</h2>
              </div>
              <div className="flex flex-col gap-1.5 px-5 py-[18px]">
                <button
                  type="button"
                  onClick={(e) => {
                    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                    setStageDropdown({ currentStage: application.currentStage, anchorRect: rect })
                  }}
                  className="flex h-[38px] w-full items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-border)] bg-white text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
                >
                  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                    <path d="M6.5 1.5v10M1.5 6.5h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                  </svg>
                  단계 변경
                </button>
                <button
                  type="button"
                  disabled={isDeletePending}
                  onClick={async () => {
                    const confirmed = window.confirm('이 지원을 삭제하시겠어요? 삭제된 데이터는 복구할 수 없어요.')
                    if (!confirmed) return

                    await deleteApplication({ id })
                    toast.success('지원이 삭제되었어요')
                    router.push('/applications')
                  }}
                  className="flex h-[38px] w-full items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-border)] bg-white text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-destructive)] hover:bg-[var(--color-destructive-soft)] hover:text-[var(--color-destructive)] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                    <path d="M2.5 3.5h8M5 1.75h3M4 5.25v4.5M6.5 5.25v4.5M9 5.25v4.5M3.5 3.5l.4 6.13A1 1 0 004.9 10.6h3.2a1 1 0 001-.97l.4-6.13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  삭제
                </button>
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
            changeStage({ id, nextStage })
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
    </div>
  )
}
