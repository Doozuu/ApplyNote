'use client'

import Link from 'next/link'
import type { ApplicationListItemVm } from '../types'

interface Props {
  items: ApplicationListItemVm[]
  onStageClick?: (id: string, currentStage: import('@/constants/application-stage').ApplicationStage, e: React.MouseEvent) => void
  onResultClick?: (id: string, currentResult: import('@/constants/application-stage').ResultStatus, e: React.MouseEvent) => void
  onDeleteClick?: (id: string) => void
}

export function ApplicationsTable({ items, onStageClick, onResultClick, onDeleteClick }: Props) {
  if (items.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-13 w-13 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-alt)] text-[var(--color-text-tertiary)]">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <p className="text-[16px] font-semibold text-[var(--color-text-primary)]">지원 내역이 없어요</p>
          <p className="mt-1.5 text-[13.5px] text-[var(--color-text-secondary)]">새 지원을 추가하거나 필터를 변경해보세요</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="flex flex-col gap-3 p-4 md:hidden">
        {items.map((item) => (
          <article
            key={item.id}
            className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-white p-4 shadow-[0_1px_4px_rgba(15,17,23,0.04)]"
          >
            <Link href={`/applications/${item.id}`} className="flex items-start gap-3 no-underline">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-alt)] text-[12px] font-bold text-[var(--color-text-secondary)]">
                {item.companyInitial}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-[var(--color-text-primary)]">{item.companyName}</p>
                <p className="mt-0.5 truncate text-[12.5px] text-[var(--color-text-secondary)]">{item.roleName}</p>
              </div>
            </Link>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  onStageClick?.(item.id, item.currentStage, e)
                }}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2.5 py-1 text-[12px] font-semibold transition-all hover:brightness-95 ${item.stageBadgeClass}`}
              >
                {item.stageLabel}
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none" className="opacity-50">
                  <path d="M1 2.5L4 5.5L7 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  onResultClick?.(item.id, item.resultStatus, e)
                }}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2 py-0.5 text-[12px] font-medium transition-all hover:brightness-95 ${item.resultBadgeClass}`}
              >
                {item.resultLabel}
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none" className="opacity-50">
                  <path d="M1 2.5L4 5.5L7 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 text-[12px]">
              <div>
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.3px] text-[var(--color-text-tertiary)]">마감일</div>
                {item.deadlineAt ? (
                  <div className="flex flex-wrap items-center gap-1.5 text-[var(--color-text-secondary)]">
                    <span>{item.deadlineLabel}</span>
                    {item.ddayLabel ? (
                      <span className={`rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold ${item.ddayClass}`}>
                        {item.ddayLabel}
                      </span>
                    ) : null}
                  </div>
                ) : (
                  <span className="text-[var(--color-text-tertiary)]">—</span>
                )}
              </div>
              <div>
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.3px] text-[var(--color-text-tertiary)]">수정일</div>
                <div className="text-[var(--color-text-secondary)]">{item.updatedLabel}</div>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                aria-label={`${item.companyName} 삭제`}
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  onDeleteClick?.(item.id)
                }}
                className="flex h-8 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-destructive)]"
              >
                삭제
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-auto md:block">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className="sticky top-0 z-10 h-9 bg-[var(--color-surface)] px-3.5 text-left text-[11.5px] font-semibold uppercase tracking-[0.3px] text-[var(--color-text-tertiary)] border-b border-[var(--color-border-subtle)] pl-4">
              회사 / 직무
            </th>
            <th className="sticky top-0 z-10 h-9 bg-[var(--color-surface)] px-3.5 text-left text-[11.5px] font-semibold uppercase tracking-[0.3px] text-[var(--color-text-tertiary)] border-b border-[var(--color-border-subtle)]">
              전형 단계
            </th>
            <th className="sticky top-0 z-10 h-9 bg-[var(--color-surface)] px-3.5 text-left text-[11.5px] font-semibold uppercase tracking-[0.3px] text-[var(--color-text-tertiary)] border-b border-[var(--color-border-subtle)]">
              결과
            </th>
            <th className="sticky top-0 z-10 h-9 bg-[var(--color-surface)] px-3.5 text-left text-[11.5px] font-semibold uppercase tracking-[0.3px] text-[var(--color-text-tertiary)] border-b border-[var(--color-border-subtle)]">
              마감일
            </th>
            <th className="sticky top-0 z-10 h-9 bg-[var(--color-surface)] px-3.5 text-left text-[11.5px] font-semibold uppercase tracking-[0.3px] text-[var(--color-text-tertiary)] border-b border-[var(--color-border-subtle)]">
              수정일
            </th>
            <th className="sticky top-0 z-10 h-9 bg-[var(--color-surface)] px-3.5 text-left text-[11.5px] font-semibold uppercase tracking-[0.3px] text-[var(--color-text-tertiary)] border-b border-[var(--color-border-subtle)] w-[60px]">
              &nbsp;
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              key={item.id}
              className="group cursor-pointer border-b border-[var(--color-border-subtle)] transition-colors hover:bg-[#FAFBFC] last:border-b-0"
            >
              {/* Company + Role */}
              <td className="h-[52px] px-3.5 pl-4 align-middle">
                <Link href={`/applications/${item.id}`} className="flex items-center gap-2.5 no-underline">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-alt)] text-[11px] font-bold text-[var(--color-text-secondary)]">
                    {item.companyInitial}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-[var(--color-text-primary)]">{item.companyName}</p>
                    <p className="text-[12px] text-[var(--color-text-secondary)]">{item.roleName}</p>
                  </div>
                </Link>
              </td>

              {/* Stage badge — inline editable */}
              <td className="h-[52px] px-3.5 align-middle">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault()
                    onStageClick?.(item.id, item.currentStage, e)
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2.5 py-1 text-[12px] font-semibold transition-all hover:brightness-95 ${item.stageBadgeClass}`}
                >
                  {item.stageLabel}
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none" className="opacity-50">
                    <path d="M1 2.5L4 5.5L7 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </td>

              {/* Result badge */}
              <td className="h-[52px] px-3.5 align-middle">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    onResultClick?.(item.id, item.resultStatus, e)
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2 py-0.5 text-[12px] font-medium transition-all hover:brightness-95 ${item.resultBadgeClass}`}
                >
                  {item.resultLabel}
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none" className="opacity-50">
                    <path d="M1 2.5L4 5.5L7 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </td>

              {/* Deadline + D-day */}
              <td className="h-[52px] px-3.5 align-middle">
                {item.deadlineAt ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] text-[var(--color-text-secondary)]">{item.deadlineLabel}</span>
                    {item.ddayLabel && (
                      <span className={`rounded-[4px] px-1.5 py-0.5 text-[11.5px] font-semibold ${item.ddayClass}`}>
                        {item.ddayLabel}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-[12px] text-[var(--color-text-tertiary)]">—</span>
                )}
              </td>

              <td className="h-[52px] px-3.5 align-middle">
                <span className="text-[13px] text-[var(--color-text-secondary)]">{item.updatedLabel}</span>
              </td>

              {/* Row actions */}
              <td className="h-[52px] px-3.5 align-middle">
                <div className="hidden items-center justify-end gap-1 group-hover:flex">
                  <button
                    type="button"
                    aria-label={`${item.companyName} 삭제`}
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      onDeleteClick?.(item.id)
                    }}
                    className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-destructive)]"
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M2 4h10M5 4V2.5h4V4M5.5 6.5v4M8.5 6.5v4M3 4l.8 7.5h6.4L11 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </>
  )
}
