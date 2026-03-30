'use client'

import { useState, useCallback } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useApplicationsQuery } from '../hooks/use-applications-query'
import { useUpdateApplicationStageMutation } from '../hooks/use-update-application-stage-mutation'
import { ApplicationsTable } from './applications-table'
import { StageChangeDropdown } from './stage-change-dropdown'
import { CreateApplicationDialog } from './create-application-dialog'
import type { ApplicationStage } from '@/constants/application-stage'
import type { ApplicationsFilterParams } from '../types'

type ViewMode = 'list' | 'kanban'

const SCOPE_OPTIONS = [
  { id: 'all', label: '전체' },
  { id: 'active', label: '진행 중' },
  { id: 'this_week', label: '이번 주' },
  { id: 'result_followup', label: '결과 확인 필요' },
  { id: 'ended', label: '종료' },
] as const

export function ApplicationsPage() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [viewMode] = useState<ViewMode>('list')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [stageDropdown, setStageDropdown] = useState<{
    id: string
    currentStage: ApplicationStage
    anchorRect: DOMRect
  } | null>(null)

  // Read filter state from URL
  const scope = (searchParams.get('scope') ?? 'all') as ApplicationsFilterParams['scope']
  const q = searchParams.get('q') ?? undefined
  const sortBy = (searchParams.get('sortBy') as ApplicationsFilterParams['sortBy']) ?? 'updated_at'
  const order = (searchParams.get('order') as 'asc' | 'desc') ?? 'desc'
  const page = Number(searchParams.get('page') ?? '1')

  const params: ApplicationsFilterParams = { scope, q, sortBy, order, page, pageSize: 20 }

  const { data, isLoading, isError } = useApplicationsQuery(params)
  const { mutate: changeStage } = useUpdateApplicationStageMutation()

  const updateParam = useCallback((key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams.toString())
    if (value === null || value === '') {
      next.delete(key)
    } else {
      next.set(key, value)
    }
    if (key !== 'page') next.delete('page')
    router.push(`${pathname}?${next.toString()}`)
  }, [router, pathname, searchParams])

  const handleStageClick = (id: string, currentStage: ApplicationStage, e: React.MouseEvent) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    setStageDropdown({ id, currentStage, anchorRect: rect })
  }

  const handleStageSelect = (id: string, nextStage: ApplicationStage) => {
    changeStage({ id, nextStage })
    setStageDropdown(null)
  }

  const total = data?.meta.total ?? 0
  const items = data?.items ?? []

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Topbar */}
      <div className="flex h-[64px] shrink-0 items-center justify-between border-b border-[var(--color-border-subtle)] bg-white px-7">
        <h1 className="text-[15px] font-semibold text-[var(--color-text-primary)]">지원 관리</h1>
        <div className="flex items-center gap-3">
          {/* View toggle */}
          <div className="flex overflow-hidden rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-alt)]">
            <button
              type="button"
              onClick={() => {}}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-medium transition-colors ${viewMode === 'list' ? 'bg-white font-semibold text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'}`}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M1 3h12M1 7h12M1 11h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              목록
            </button>
            <button
              type="button"
              onClick={() => {}}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-medium transition-colors ${viewMode === 'kanban' ? 'bg-white font-semibold text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'}`}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="1" y="1" width="3.5" height="12" rx="1" fill="currentColor" opacity="0.7"/>
                <rect x="5.25" y="1" width="3.5" height="8" rx="1" fill="currentColor" opacity="0.7"/>
                <rect x="9.5" y="1" width="3.5" height="10" rx="1" fill="currentColor" opacity="0.7"/>
              </svg>
              칸반
            </button>
          </div>

          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="flex h-[38px] items-center gap-1.5 rounded-[var(--radius)] bg-[var(--color-primary)] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)]"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
            새 지원 추가
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-[var(--color-border-subtle)] bg-white px-7">
        {/* Quick scope tabs */}
        <div className="flex gap-0.5">
          {SCOPE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => updateParam('scope', opt.id === 'all' ? null : opt.id)}
              className={`rounded-[6px] px-3 py-[5px] text-[13px] font-medium whitespace-nowrap transition-colors ${
                scope === opt.id || (opt.id === 'all' && !scope)
                  ? 'bg-[var(--color-primary-soft)] font-semibold text-[var(--color-primary)]'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="mx-1 h-5 w-px bg-[var(--color-border-subtle)]" />

        {/* Search */}
        <div className="relative flex items-center">
          <svg className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--color-text-tertiary)]" viewBox="0 0 14 14" fill="none">
            <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.3"/>
            <path d="M10 10l2.5 2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
          <input
            type="text"
            placeholder="회사명 검색"
            defaultValue={q}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                updateParam('q', (e.target as HTMLInputElement).value)
              }
            }}
            className="h-[34px] w-[200px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white pl-8 pr-3 text-[13px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] outline-none transition-all focus:w-[260px] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
          />
        </div>

        {/* Total count */}
        <span className="ml-auto text-[12px] text-[var(--color-text-tertiary)] whitespace-nowrap">
          총 {total.toLocaleString()}건
        </span>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col overflow-auto bg-white">
        {isLoading ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
          </div>
        ) : isError ? (
          <div className="flex flex-1 items-center justify-center">
            <p className="text-[13.5px] text-[var(--color-text-secondary)]">데이터를 불러오는 데 실패했습니다.</p>
          </div>
        ) : (
          <ApplicationsTable
            items={items}
            onStageClick={handleStageClick}
          />
        )}
      </div>

      {/* Stage change dropdown (portal-like fixed overlay) */}
      {stageDropdown && (
        <StageChangeDropdown
          currentStage={stageDropdown.currentStage}
          anchorRect={stageDropdown.anchorRect}
          onSelect={(nextStage) => handleStageSelect(stageDropdown.id, nextStage)}
          onClose={() => setStageDropdown(null)}
        />
      )}

      {/* Create dialog */}
      <CreateApplicationDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
      />
    </div>
  )
}
