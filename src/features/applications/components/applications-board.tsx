'use client'

import { useRouter } from 'next/navigation'
import { KANBAN_COLUMNS } from '@/constants/application-stage'
import type { ApplicationListItemVm } from '../types'
import type { ApplicationStage } from '@/constants/application-stage'

interface Props {
  items: ApplicationListItemVm[]
  onStageClick?: (id: string, currentStage: ApplicationStage, e: React.MouseEvent) => void
  onAddClick?: () => void
}

export function ApplicationsBoard({ items, onStageClick, onAddClick }: Props) {
  return (
    <div className="flex flex-1 gap-3.5 overflow-x-auto overflow-y-hidden px-7 py-5">
      {KANBAN_COLUMNS.map((col) => {
        const colItems = items.filter((item) =>
          (col.stages as readonly string[]).includes(item.currentStage)
        )
        return (
          <div key={col.id} className="flex w-[240px] shrink-0 flex-col">
            {/* Column header */}
            <div className="mb-2 flex items-center gap-1.5 px-1 py-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ background: col.dotColor }}
              />
              <span className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">
                {col.label}
              </span>
              <span className="rounded-full bg-[var(--color-surface-alt)] px-1.5 py-[1px] text-[11px] font-semibold text-[var(--color-text-tertiary)]">
                {colItems.length}
              </span>
              <button
                type="button"
                onClick={onAddClick}
                className="ml-auto flex h-5 w-5 items-center justify-center rounded-full text-[14px] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-text-primary)]"
                aria-label={`${col.label}에 지원 추가`}
              >
                +
              </button>
            </div>

            {/* Cards */}
            <div className="flex flex-col gap-2">
              {colItems.length === 0 ? (
                <div className="rounded-[var(--radius-lg)] border-[1.5px] border-dashed border-[var(--color-border)] px-5 py-5 text-center text-[12px] text-[var(--color-text-tertiary)]">
                  지원 항목이 없어요
                </div>
              ) : (
                colItems.map((item) => (
                  <KanbanCard
                    key={item.id}
                    item={item}
                    onStageClick={onStageClick}
                  />
                ))
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

interface KanbanCardProps {
  item: ApplicationListItemVm
  onStageClick?: (id: string, currentStage: ApplicationStage, e: React.MouseEvent) => void
}

function KanbanCard({ item, onStageClick }: KanbanCardProps) {
  const router = useRouter()

  // Check for "urgent" (D-day, D-1) or "warning" (D-2..D-7)
  const ddayUrgent = item.ddayLabel === 'D-Day' || item.ddayLabel === 'D-1'
  const ddayWarning = !ddayUrgent && item.ddayLabel && !item.ddayLabel.startsWith('D+') && item.ddayLabel !== 'D-Day'

  const leftBorder = ddayUrgent
    ? 'border-l-[3px] border-l-[#DC2626]'
    : ddayWarning
      ? 'border-l-[3px] border-l-[#D97706]'
      : ''

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => router.push(`/applications/${item.id}`)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          router.push(`/applications/${item.id}`)
        }
      }}
      className={`group relative rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-white p-3.5 transition-all hover:border-[var(--color-border)] hover:shadow-[0_4px_16px_rgba(0,0,0,0.08)] ${leftBorder}`}
    >
      {/* Top row: logo + name + role */}
      <div className="mb-2 flex items-start gap-2">
        <div className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-alt)] text-[10px] font-bold text-[var(--color-text-secondary)]">
          {item.companyInitial}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold leading-snug text-[var(--color-text-primary)]">
            {item.companyName}
          </p>
          <p className="truncate text-[11.5px] text-[var(--color-text-secondary)]">
            {item.roleName}
          </p>
        </div>
      </div>

      {/* Stage badge */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          onStageClick?.(item.id, item.currentStage, e)
        }}
        className={`mb-2 inline-flex cursor-pointer items-center gap-1 rounded-[5px] px-2 py-[3px] text-[11px] font-semibold transition-all hover:brightness-95 ${item.stageBadgeClass}`}
      >
        {item.stageLabel}
        <svg width="7" height="7" viewBox="0 0 8 8" fill="none" className="opacity-50">
          <path d="M1 2.5L4 5.5L7 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>

      {/* Bottom: D-day + deadline */}
      <div className="flex items-center gap-1.5">
        {item.ddayLabel && (
          <span className={`rounded-[4px] px-1.5 py-[2px] text-[11px] font-bold ${item.ddayClass}`}>
            {item.ddayLabel}
          </span>
        )}
        {item.deadlineAt ? (
          <span className="text-[11px] text-[var(--color-text-tertiary)]">{item.deadlineLabel}</span>
        ) : (
          <span className="text-[11px] text-[var(--color-text-tertiary)]">다음 일정 없음</span>
        )}
      </div>
    </div>
  )
}
