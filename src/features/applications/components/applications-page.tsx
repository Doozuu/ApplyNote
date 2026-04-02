'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { toast } from 'sonner'
import { NotificationBell } from '@/features/notifications/components/notification-bell'
import { MobileSidebarToggle } from '@/components/layout/mobile-sidebar-toggle'
import { Skeleton } from '@/components/common/loading-block'
import { useApplicationsQuery } from '../hooks/use-applications-query'
import { useUpdateApplicationStageMutation } from '../hooks/use-update-application-stage-mutation'
import { useDeleteApplicationMutation } from '../hooks/use-delete-application-mutation'
import { useUpdateApplicationMutation } from '../hooks/use-update-application-mutation'
import { ApplicationsTable } from './applications-table'
import { StageChangeDropdown } from './stage-change-dropdown'
import { ResultChangeDropdown } from './result-change-dropdown'
import { CreateApplicationDialog } from './create-application-dialog'
import { SELECTABLE_APPLICATION_STAGES, STAGE_LABELS, RESULT_STATUS_LABELS } from '@/constants/application-stage'
import type { ApplicationStage, ResultStatus } from '@/constants/application-stage'
import type { ApplicationsFilterParams } from '../types'

const SCOPE_OPTIONS = [
  { id: 'all', label: '전체' },
  { id: 'active', label: '진행 중' },
  { id: 'result_followup', label: '결과 확인 필요' },
  { id: 'ended', label: '종료' },
] as const

const FILTER_STAGE_OPTIONS: Array<{ value: ApplicationStage; label: string }> = SELECTABLE_APPLICATION_STAGES.map((stage) => ({
  value: stage,
  label: STAGE_LABELS[stage],
}))

const FILTER_RESULT_OPTIONS: Array<{ value: ResultStatus; label: string }> = (
  Object.entries(RESULT_STATUS_LABELS) as Array<[ResultStatus, string]>
).map(([value, label]) => ({
  value,
  label,
}))

function getResponsivePageSize() {
  if (typeof window === 'undefined') return 10

  const height = window.innerHeight
  const isMobile = window.innerWidth < 768

  if (isMobile) {
    if (height < 760) return 5
    if (height < 900) return 6
    return 7
  }

  if (height < 900) return 10
  if (height < 1080) return 12
  return 14
}

export function ApplicationsPage() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [searchValue, setSearchValue] = useState(searchParams.get('q') ?? '')
  const [stageDropdown, setStageDropdown] = useState<{
    id: string
    currentStage: ApplicationStage
    anchorRect: DOMRect
    anchorEl: HTMLElement
  } | null>(null)
  const [resultDropdown, setResultDropdown] = useState<{
    id: string
    currentResult: ResultStatus
    anchorRect: DOMRect
    anchorEl: HTMLElement
  } | null>(null)
  const [companyFilter, setCompanyFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [selectedStages, setSelectedStages] = useState<ApplicationStage[]>([])
  const [selectedResults, setSelectedResults] = useState<ResultStatus[]>([])
  const [pageSize, setPageSize] = useState(10)
  const filterWrapRef = useRef<HTMLDivElement>(null)

  // Read filter state from URL
  const scope = (searchParams.get('scope') ?? 'all') as ApplicationsFilterParams['scope']
  const q = searchParams.get('q') ?? undefined
  const companyName = searchParams.get('companyName') ?? undefined
  const roleName = searchParams.get('roleName') ?? undefined
  const currentStages = searchParams.getAll('currentStages') as ApplicationStage[]
  const resultStatuses = searchParams.getAll('resultStatuses') as ResultStatus[]
  const currentStagesKey = currentStages.join(',')
  const resultStatusesKey = resultStatuses.join(',')
  const sortBy = (searchParams.get('sortBy') as ApplicationsFilterParams['sortBy']) ?? 'updated_at'
  const order = (searchParams.get('order') as 'asc' | 'desc') ?? 'desc'
  const page = Number(searchParams.get('page') ?? '1')

  const params: ApplicationsFilterParams = {
    scope,
    q,
    companyName,
    roleName,
    currentStages,
    resultStatuses,
    sortBy,
    order,
    page,
    pageSize,
  }

  const { data, isLoading, isError } = useApplicationsQuery(params)
  const { mutate: changeStage } = useUpdateApplicationStageMutation()
  const { mutateAsync: deleteApplication } = useDeleteApplicationMutation()
  const { mutate: updateApplication } = useUpdateApplicationMutation()

  useEffect(() => {
    setSearchValue(q ?? '')
    setCompanyFilter(companyName ?? '')
    setRoleFilter(roleName ?? '')
    setSelectedStages(currentStagesKey ? (currentStagesKey.split(',') as ApplicationStage[]) : [])
    setSelectedResults(resultStatusesKey ? (resultStatusesKey.split(',') as ResultStatus[]) : [])
  }, [q, companyName, roleName, currentStagesKey, resultStatusesKey])

  useEffect(() => {
    if (!filterOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (filterWrapRef.current && !filterWrapRef.current.contains(event.target as Node)) {
        setFilterOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [filterOpen])

  useEffect(() => {
    const updatePageSize = () => {
      setPageSize((prev) => {
        const next = getResponsivePageSize()
        return prev === next ? prev : next
      })
    }

    updatePageSize()
    window.addEventListener('resize', updatePageSize)

    return () => window.removeEventListener('resize', updatePageSize)
  }, [])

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
    const anchorEl = e.currentTarget as HTMLElement
    const rect = anchorEl.getBoundingClientRect()
    setStageDropdown((prev) =>
      prev?.id === id ? null : { id, currentStage, anchorRect: rect, anchorEl }
    )
  }

  const handleResultClick = (id: string, currentResult: ResultStatus, e: React.MouseEvent) => {
    const anchorEl = e.currentTarget as HTMLElement
    const rect = anchorEl.getBoundingClientRect()
    setResultDropdown((prev) =>
      prev?.id === id ? null : { id, currentResult, anchorRect: rect, anchorEl }
    )
  }

  const handleStageSelect = (id: string, nextStage: ApplicationStage) => {
    changeStage({ id, nextStage })
    setStageDropdown(null)
  }

  const handleResultSelect = (id: string, resultStatus: ResultStatus) => {
    updateApplication(
      { id, resultStatus },
      {
        onSuccess: () => {
          toast.success(`결과가 "${RESULT_STATUS_LABELS[resultStatus]}"로 변경되었어요`)
        },
      },
    )
    setResultDropdown(null)
  }

  const handleDeleteClick = async (id: string) => {
    const shouldDelete = window.confirm('지원을 삭제할까요?')
    if (!shouldDelete) return

    try {
      await deleteApplication({ id })
      toast.success('지원이 삭제되었어요')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '지원을 삭제하지 못했습니다.')
    }
  }

  const hasActiveFilters =
    Boolean(companyName) ||
    Boolean(roleName) ||
    currentStages.length > 0 ||
    resultStatuses.length > 0

  const toggleStageFilter = (stage: ApplicationStage) => {
    setSelectedStages((prev) =>
      prev.includes(stage) ? prev.filter((value) => value !== stage) : [...prev, stage]
    )
  }

  const toggleResultFilter = (result: ResultStatus) => {
    setSelectedResults((prev) =>
      prev.includes(result) ? prev.filter((value) => value !== result) : [...prev, result]
    )
  }

  const applyFilters = () => {
    const next = new URLSearchParams(searchParams.toString())
    next.delete('companyName')
    next.delete('roleName')
    next.delete('currentStages')
    next.delete('resultStatuses')
    next.delete('page')

    if (companyFilter) next.set('companyName', companyFilter)
    if (roleFilter) next.set('roleName', roleFilter)
    selectedStages.forEach((stage) => next.append('currentStages', stage))
    selectedResults.forEach((result) => next.append('resultStatuses', result))

    router.push(`${pathname}?${next.toString()}`)
    setFilterOpen(false)
  }

  const resetFilters = () => {
    setCompanyFilter('')
    setRoleFilter('')
    setSelectedStages([])
    setSelectedResults([])

    const next = new URLSearchParams(searchParams.toString())
    next.delete('companyName')
    next.delete('roleName')
    next.delete('currentStages')
    next.delete('resultStatuses')
    next.delete('page')

    router.push(`${pathname}?${next.toString()}`)
  }

  const total = data?.meta.total ?? 0
  const currentPageSize = data?.meta.pageSize ?? pageSize
  const items = data?.items ?? []
  const totalPages = Math.max(1, Math.ceil(total / currentPageSize))

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      {/* Topbar */}
      <div className="flex h-auto shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] bg-white px-4 py-3 md:h-[64px] md:px-7 md:py-0">
        <div className="flex items-center gap-2.5">
          <MobileSidebarToggle />
          <h1 className="text-[15px] font-semibold text-[var(--color-text-primary)]">지원 관리</h1>
        </div>
        <div className="flex items-center gap-3">
          <NotificationBell buttonClassName="flex h-9 w-9 items-center justify-center rounded-[var(--radius)] border border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]" />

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
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-[var(--color-border-subtle)] bg-white px-4 py-3 md:h-12 md:flex-nowrap md:px-7 md:py-0">
        {/* Quick scope tabs */}
        <div className="flex max-w-full gap-0.5 overflow-x-auto md:flex-none">
          {SCOPE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                const isActive = scope === opt.id || (opt.id === 'all' && !scope)
                updateParam('scope', isActive || opt.id === 'all' ? null : opt.id)
              }}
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

        <div className="mx-1 hidden h-5 w-px bg-[var(--color-border-subtle)] md:block" />

        {/* Search */}
        <div className="order-3 relative flex min-w-0 basis-full items-center md:order-none md:basis-auto md:flex-1 md:flex-none">
          <svg className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--color-text-tertiary)]" viewBox="0 0 14 14" fill="none">
            <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.3"/>
            <path d="M10 10l2.5 2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
          <input
            type="text"
            placeholder="회사명 검색"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                updateParam('q', searchValue)
              }
            }}
            className="h-[34px] w-full min-w-0 rounded-[var(--radius)] border border-[var(--color-border)] bg-white pl-8 pr-8 text-[13px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] outline-none transition-all focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10 md:w-[200px] md:focus:w-[260px]"
          />
          {searchValue ? (
            <button
              type="button"
              aria-label="검색어 삭제"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setSearchValue('')
                updateParam('q', null)
              }}
              className="absolute right-2 flex h-5 w-5 items-center justify-center rounded-full text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-text-secondary)]"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M3 3l6 6M9 3L3 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
            </button>
          ) : null}
        </div>

        <div ref={filterWrapRef} className="relative">
          <button
            type="button"
            onClick={() => setFilterOpen((prev) => !prev)}
            className={`flex h-[34px] items-center gap-1.5 rounded-[var(--radius)] border px-3 text-[13px] font-medium transition-colors ${
              hasActiveFilters
                ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                : 'border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <path d="M1 3h11M3 6.5h7M5 10h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
            필터
            <span className={`h-1.5 w-1.5 rounded-full bg-current ${hasActiveFilters ? 'inline-block' : 'hidden'}`} />
          </button>

          {filterOpen && (
            <div className="absolute left-0 top-[calc(100%+6px)] z-[200] w-[560px] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.1)]">
              <div className="flex flex-col gap-3.5 p-4">
                <div className="flex gap-4">
                  <div className="flex flex-1 flex-col gap-1.5">
                    <label htmlFor="applications-filter-company" className="text-[11.5px] font-semibold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">
                      회사명
                    </label>
                    <div className="relative">
                      <input
                        id="applications-filter-company"
                        value={companyFilter}
                        onChange={(e) => setCompanyFilter(e.target.value)}
                        placeholder="예: 카카오"
                        className="h-8 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2.5 pr-8 text-[13px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
                      />
                      {companyFilter ? (
                        <button
                          type="button"
                          aria-label="회사명 필터 삭제"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => setCompanyFilter('')}
                          className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-text-secondary)]"
                        >
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                            <path d="M3 3l6 6M9 3L3 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                          </svg>
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5">
                    <label htmlFor="applications-filter-role" className="text-[11.5px] font-semibold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">
                      직무명
                    </label>
                    <div className="relative">
                      <input
                        id="applications-filter-role"
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                        placeholder="예: 백엔드"
                        className="h-8 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2.5 pr-8 text-[13px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
                      />
                      {roleFilter ? (
                        <button
                          type="button"
                          aria-label="직무명 필터 삭제"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => setRoleFilter('')}
                          className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-text-secondary)]"
                        >
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                            <path d="M3 3l6 6M9 3L3 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                          </svg>
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex flex-1 flex-col gap-1.5">
                    <span className="text-[11.5px] font-semibold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">단계</span>
                    <div className="flex flex-wrap gap-[5px]">
                      {FILTER_STAGE_OPTIONS.map((option) => {
                        const selected = selectedStages.includes(option.value)
                        return (
                          <label
                            key={`${option.value}-${option.label}`}
                            className={`flex cursor-pointer items-center gap-1 rounded-[20px] border px-[9px] py-[3px] text-[12px] font-medium transition-colors ${
                              selected
                                ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] font-semibold text-[var(--color-primary)]'
                                : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              className="sr-only"
                              checked={selected}
                              onChange={() => toggleStageFilter(option.value)}
                            />
                            {option.label}
                          </label>
                        )
                      })}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col gap-1.5">
                    <span className="text-[11.5px] font-semibold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">결과</span>
                    <div className="flex flex-wrap gap-[5px]">
                      {FILTER_RESULT_OPTIONS.map((option) => {
                        const selected = selectedResults.includes(option.value)
                        return (
                          <label
                            key={option.value}
                            className={`flex cursor-pointer items-center gap-1 rounded-[20px] border px-[9px] py-[3px] text-[12px] font-medium transition-colors ${
                              selected
                                ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] font-semibold text-[var(--color-primary)]'
                                : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              className="sr-only"
                              checked={selected}
                              onChange={() => toggleResultFilter(option.value)}
                            />
                            {option.label}
                          </label>
                        )
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-[var(--color-border-subtle)] pt-1">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="h-[30px] rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-transparent px-3 text-[12.5px] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)]"
                  >
                    초기화
                  </button>
                  <button
                    type="button"
                    onClick={applyFilters}
                    className="h-[30px] rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)]"
                  >
                    적용
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Total count */}
        <span className="order-4 ml-auto text-[12px] text-[var(--color-text-tertiary)] whitespace-nowrap md:order-none">
          총 {total.toLocaleString()}건
        </span>
      </div>

      {/* Content */}
      <div className="flex min-h-0 flex-1 flex-col bg-white">
        {isLoading ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-auto p-4 md:p-6">
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-white">
              <div className="grid grid-cols-[1.2fr_1.2fr_0.8fr_0.8fr_0.8fr_56px] gap-4 border-b border-[var(--color-border-subtle)] px-5 py-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-4 w-full" />
                ))}
              </div>
              <div className="space-y-3 px-5 py-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div key={index} className="grid grid-cols-[1.2fr_1.2fr_0.8fr_0.8fr_0.8fr_56px] items-center gap-4">
                    <Skeleton className="h-5 w-[85%]" />
                    <Skeleton className="h-5 w-[80%]" />
                    <Skeleton className="h-8 w-[90px]" />
                    <Skeleton className="h-8 w-[84px]" />
                    <Skeleton className="h-4 w-[72px]" />
                    <Skeleton className="ml-auto h-8 w-8 rounded-full" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : isError ? (
          <div className="flex flex-1 items-center justify-center">
            <p className="text-[13.5px] text-[var(--color-text-secondary)]">데이터를 불러오는 데 실패했습니다.</p>
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-auto">
            <ApplicationsTable
              items={items}
              onStageClick={handleStageClick}
              onResultClick={handleResultClick}
              onDeleteClick={handleDeleteClick}
            />
          </div>
        )}
        {!isLoading && !isError && total > currentPageSize ? (
          <div className="mt-auto flex shrink-0 items-center justify-center gap-2 bg-white px-4 py-4 md:justify-end md:px-7">
            <button
              type="button"
              onClick={() => updateParam('page', page > 1 ? String(page - 1) : '1')}
              disabled={page <= 1}
              className="h-9 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-3 text-[13px] font-medium text-[var(--color-text-secondary)] disabled:cursor-default disabled:opacity-50"
            >
              이전
            </button>
            <div className="min-w-[84px] text-center text-[13px] font-medium text-[var(--color-text-secondary)]">
              {page} / {totalPages}
            </div>
            <button
              type="button"
              onClick={() => updateParam('page', page < totalPages ? String(page + 1) : String(totalPages))}
              disabled={page >= totalPages}
              className="h-9 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-3 text-[13px] font-medium text-[var(--color-text-secondary)] disabled:cursor-default disabled:opacity-50"
            >
              다음
            </button>
          </div>
        ) : null}
      </div>

      {/* Stage change dropdown (portal-like fixed overlay) */}
      {stageDropdown && (
        <StageChangeDropdown
          currentStage={stageDropdown.currentStage}
          anchorRect={stageDropdown.anchorRect}
          anchorEl={stageDropdown.anchorEl}
          onSelect={(nextStage) => handleStageSelect(stageDropdown.id, nextStage)}
          onClose={() => setStageDropdown(null)}
        />
      )}

      {resultDropdown && (
        <ResultChangeDropdown
          currentResult={resultDropdown.currentResult}
          anchorRect={resultDropdown.anchorRect}
          anchorEl={resultDropdown.anchorEl}
          onSelect={(nextResult) => handleResultSelect(resultDropdown.id, nextResult)}
          onClose={() => setResultDropdown(null)}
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
