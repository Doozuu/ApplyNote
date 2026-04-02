'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { NotificationBell } from '@/features/notifications/components/notification-bell'
import { MobileSidebarToggle } from '@/components/layout/mobile-sidebar-toggle'
import { Skeleton } from '@/components/common/loading-block'
import { useAnalyticsMonthlyTrendQuery } from '../hooks/use-analytics-monthly-trend-query'
import { useAnalyticsOverviewQuery } from '../hooks/use-analytics-overview-query'
import { useAnalyticsStagesQuery } from '../hooks/use-analytics-stages-query'
import type { AnalyticsPeriod } from '../types'

function formatDays(value: number | null) {
  if (value === null) return '집계 전'
  return `${Math.round(value)}일`
}

function formatPercent(numerator: number, denominator: number) {
  if (denominator <= 0) return '0%'
  return `${Math.round((numerator / denominator) * 100)}%`
}

function formatPeriodSubtitle(monthLabels: string[]) {
  if (monthLabels.length === 0) {
    return '집계 가능한 지원 데이터가 아직 없습니다.'
  }

  if (monthLabels.length === 1) {
    return `${monthLabels[0]} 기준 · 총 1개월`
  }

  return `${monthLabels[0]} ~ ${monthLabels[monthLabels.length - 1]} · 총 ${monthLabels.length}개월`
}

export function AnalyticsPage() {
  const [period, setPeriod] = useState<AnalyticsPeriod>('6m')
  const overviewQuery = useAnalyticsOverviewQuery(period)
  const stagesQuery = useAnalyticsStagesQuery(period)
  const monthlyTrendQuery = useAnalyticsMonthlyTrendQuery(period)

  const overview = overviewQuery.data
  const stages = stagesQuery.data ?? []
  const monthlyTrend = monthlyTrendQuery.data ?? []
  const maxStageCount = Math.max(...stages.map((item) => item.count), 1)
  const maxMonthlyCount = Math.max(...monthlyTrend.map((item) => item.count), 1)
  const isLoading = overviewQuery.isLoading || stagesQuery.isLoading || monthlyTrendQuery.isLoading
  const isError = overviewQuery.isError || stagesQuery.isError || monthlyTrendQuery.isError
  const totalApplications = overview?.totalApplications ?? 0
  const documentPassOrBeyondCount = overview?.documentPassOrBeyondCount ?? 0
  const interviewOrBeyondCount = overview?.interviewOrBeyondCount ?? 0
  const offerCount = overview?.offerCount ?? 0
  const documentPassRate = formatPercent(documentPassOrBeyondCount, totalApplications)
  const interviewPassRate = formatPercent(interviewOrBeyondCount, documentPassOrBeyondCount)
  const offerRate = formatPercent(offerCount, totalApplications)
  const showLowSampleWarning = totalApplications <= 3
  const periodSubtitle = formatPeriodSubtitle(monthlyTrend.map((item) => item.month))
  const periodOptions = useMemo(
    () =>
      ([
        ['1m', '1개월'],
        ['3m', '3개월'],
        ['6m', '6개월'],
        ['1y', '1년'],
        ['all', '전체'],
      ] as Array<[AnalyticsPeriod, string]>).filter(([value]) => overview?.availablePeriods?.includes(value) ?? true),
    [overview?.availablePeriods],
  )

  useEffect(() => {
    if (!overview?.availablePeriods?.length) {
      return
    }

    if (!overview.availablePeriods.includes(period)) {
      setPeriod(overview.availablePeriods[0])
    }
  }, [overview?.availablePeriods, period])

  const stageRows = [
    {
      key: 'applied',
      label: '지원 완료',
      count: stages.find((item) => item.key === 'applied')?.count ?? 0,
      rate: '100%',
      color: 'bg-[#E0E7FF] text-[#4338CA]',
    },
    {
      key: 'document_pass',
      label: '서류 합격',
      count: stages.find((item) => item.key === 'document_pass')?.count ?? 0,
      rate: formatPercent(stages.find((item) => item.key === 'document_pass')?.count ?? 0, stages.find((item) => item.key === 'applied')?.count ?? 0),
      color: 'bg-[#C7D2FE] text-[#4338CA]',
    },
    {
      key: 'test_or_assignment',
      label: '과제·테스트',
      count: stages.find((item) => item.key === 'test_or_assignment')?.count ?? 0,
      rate: formatPercent(stages.find((item) => item.key === 'test_or_assignment')?.count ?? 0, stages.find((item) => item.key === 'document_pass')?.count ?? 0),
      color: 'bg-[#A5B4FC] text-[#312E81]',
    },
    {
      key: 'interview',
      label: '면접 진행',
      count: stages.find((item) => item.key === 'interview')?.count ?? 0,
      rate: formatPercent(stages.find((item) => item.key === 'interview')?.count ?? 0, stages.find((item) => item.key === 'test_or_assignment')?.count ?? 0),
      color: 'bg-[#818CF8] text-white',
    },
    {
      key: 'offer',
      label: '최종 합격',
      count: stages.find((item) => item.key === 'offer')?.count ?? 0,
      rate: formatPercent(stages.find((item) => item.key === 'offer')?.count ?? 0, stages.find((item) => item.key === 'interview')?.count ?? 0),
      color: 'bg-[#4F46E5] text-white',
    },
  ]

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-auto bg-[var(--color-surface)]">
      <div className="flex h-auto shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] bg-white px-4 py-3 md:h-[64px] md:px-8 md:py-0">
        <MobileSidebarToggle />
        <div className="flex-1 text-[15px] font-semibold text-[var(--color-text-primary)]">분석</div>
        <NotificationBell />
      </div>

      <div className="min-w-0 flex-1 px-4 py-4 md:px-8 md:py-8">
        {isLoading ? (
          <div className="max-w-[1080px] space-y-6">
            <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="space-y-2">
                <Skeleton className="h-8 w-[100px]" />
                <Skeleton className="h-4 w-[240px]" />
              </div>
              <div className="flex gap-1">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-8 w-[68px]" />
                ))}
              </div>
            </section>
            <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <article key={index} className="rounded-[12px] border border-[var(--color-border-subtle)] bg-white p-5">
                  <Skeleton className="mb-3 h-4 w-[96px]" />
                  <Skeleton className="h-9 w-[120px]" />
                  <Skeleton className="mt-3 h-4 w-[140px]" />
                </article>
              ))}
            </section>
            <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <article className="rounded-[12px] border border-[var(--color-border-subtle)] bg-white p-6">
                <Skeleton className="mb-2 h-5 w-[140px]" />
                <Skeleton className="mb-6 h-4 w-[180px]" />
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <Skeleton className="h-4 w-[88px]" />
                      <Skeleton className="h-7 flex-1" />
                      <Skeleton className="h-4 w-[28px]" />
                    </div>
                  ))}
                </div>
              </article>
              <article className="rounded-[12px] border border-[var(--color-border-subtle)] bg-white p-6">
                <Skeleton className="mb-2 h-5 w-[120px]" />
                <Skeleton className="mb-6 h-4 w-[160px]" />
                <div className="flex h-[184px] items-end gap-2">
                  {(['h-[70px]', 'h-[82px]', 'h-[94px]', 'h-[106px]', 'h-[118px]', 'h-[130px]'] as const).map((heightClass, index) => (
                    <div key={index} className="flex flex-1 flex-col items-center justify-end gap-2">
                      <Skeleton className="h-4 w-6" />
                      <Skeleton className={`w-full ${heightClass}`} />
                      <Skeleton className="h-3 w-8" />
                    </div>
                  ))}
                </div>
              </article>
            </section>
          </div>
        ) : isError ? (
          <section className="flex flex-col items-center gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white px-8 py-20 text-center">
            <div className="text-[40px]">⚠️</div>
            <div className="text-[16px] font-bold text-[var(--color-text-primary)]">분석 데이터를 불러오지 못했습니다</div>
            <div className="max-w-[320px] text-[13px] leading-7 text-[var(--color-text-tertiary)]">
              잠시 후 다시 시도해 주세요.
            </div>
          </section>
        ) : totalApplications === 0 ? (
          <section className="flex flex-col items-center gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white px-8 py-20 text-center">
            <div className="text-[40px]">📊</div>
            <div className="text-[16px] font-bold text-[var(--color-text-primary)]">아직 분석할 데이터가 없습니다</div>
            <div className="max-w-[320px] text-[13px] leading-7 text-[var(--color-text-tertiary)]">
              지원서를 추가하면 진행 현황과 통과율 등 다양한 분석을 확인할 수 있습니다.
            </div>
            <Link
              href="/applications"
              className="mt-2 inline-flex h-10 items-center gap-2 rounded-[var(--radius)] bg-[var(--color-primary)] px-5 text-[13.5px] font-semibold text-white hover:bg-[var(--color-primary-hover)]"
            >
              지원 추가하러 가기
            </Link>
          </section>
        ) : (
          <div className="max-w-[1080px] space-y-6">
            <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="text-[22px] font-bold tracking-[-0.4px] text-[var(--color-text-primary)]">분석</h1>
                <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">{periodSubtitle}</p>
              </div>
              <div className="flex gap-1">
                {periodOptions.map(([value, label]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setPeriod(value)}
                    className={`rounded-[6px] border px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                      period === value
                        ? 'border-[var(--color-text-primary)] bg-[var(--color-text-primary)] text-white'
                        : 'border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>

            {showLowSampleWarning ? (
              <section className="flex items-start gap-2 rounded-[var(--radius)] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-[12.5px] text-[var(--color-warning)]">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="mt-0.5 shrink-0">
                  <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M7 4.5v3M7 9.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <div>지원 건수가 적어 통계 정확도가 낮을 수 있습니다. 지원을 더 추가하면 더 정확한 분석을 볼 수 있습니다.</div>
              </section>
            ) : null}

            <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {[
                { label: '총 지원 수', value: totalApplications, unit: '건', sub: `평균 전형 기간 ${formatDays(overview?.avgProcessDays ?? null)}` },
                { label: '서류 통과율', value: documentPassRate, unit: '', sub: `${documentPassOrBeyondCount}건 서류 통과` },
                { label: '면접 통과율', value: interviewPassRate, unit: '', sub: `${interviewOrBeyondCount}건 면접 진행` },
                { label: '최종 합격률', value: offerRate, unit: '', sub: `${offerCount}건 최종 합격` },
              ].map((item) => (
                <article key={item.label} className="rounded-[12px] border border-[var(--color-border-subtle)] bg-white p-5">
                  <div className="mb-2 text-[12px] font-medium text-[var(--color-text-tertiary)]">{item.label}</div>
                  <div className="text-[28px] font-extrabold leading-none tracking-[-1px] text-[var(--color-text-primary)]">
                    {item.value}
                    {item.unit ? <span className="ml-0.5 text-[14px] font-semibold text-[var(--color-text-secondary)]">{item.unit}</span> : null}
                  </div>
                  <div className="mt-1.5 text-[12px] text-[var(--color-text-tertiary)]">{item.sub}</div>
                </article>
              ))}
            </section>

            <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <article className="rounded-[12px] border border-[var(--color-border-subtle)] bg-white p-6">
                <div className="mb-1 text-[14px] font-bold tracking-[-0.2px] text-[var(--color-text-primary)]">전형 단계별 현황</div>
                <div className="mb-5 text-[12px] text-[var(--color-text-tertiary)]">각 전형 단계를 통과한 지원 수와 통과율</div>

                <div className="space-y-2.5">
                  {stageRows.map((item) => (
                    <div key={item.key} className="flex items-center gap-3">
                      <div className="w-[90px] shrink-0 text-right text-[12.5px] font-medium text-[var(--color-text-secondary)]">{item.label}</div>
                      <div className="relative h-7 flex-1 overflow-hidden rounded-[6px] bg-[var(--color-surface)]">
                        <div
                          className={`flex h-full min-w-[32px] items-center rounded-[6px] pl-2.5 text-[12px] font-bold ${item.color}`}
                          style={{ width: `${Math.max((item.count / maxStageCount) * 100, item.count > 0 ? 10 : 0)}%` }}
                        >
                          {item.count > 0 ? item.count : ''}
                        </div>
                      </div>
                      <div className="w-8 shrink-0 text-right text-[12px] font-semibold text-[var(--color-text-secondary)]">{item.count}</div>
                      <div className="w-11 shrink-0 text-[11.5px] text-[var(--color-text-tertiary)]">{item.rate}</div>
                    </div>
                  ))}
                </div>
              </article>

              <article className="rounded-[12px] border border-[var(--color-border-subtle)] bg-white p-6">
                <div className="mb-1 text-[14px] font-bold tracking-[-0.2px] text-[var(--color-text-primary)]">월별 지원 추이</div>
                <div className="mb-5 text-[12px] text-[var(--color-text-tertiary)]">월별 신규 지원 및 결과 현황</div>

                {monthlyTrend.length === 0 ? (
                  <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-subtle)] px-6 py-16 text-center text-[13px] text-[var(--color-text-tertiary)]">
                    아직 집계할 지원 데이터가 없어요.
                  </div>
                ) : (
                  <div className="relative pl-8">
                    {[0.25, 0.5, 0.75, 1].map((step) => (
                      <div
                        key={step}
                        className="pointer-events-none absolute left-8 right-0 border-t border-dashed border-[var(--color-border-subtle)]"
                        style={{ bottom: `${24 + 136 * step}px` }}
                      />
                    ))}
                    {[0.25, 0.5, 0.75, 1].map((step) => (
                      <div
                        key={`label-${step}`}
                        className="pointer-events-none absolute left-0 text-[10px] text-[var(--color-text-tertiary)]"
                        style={{ bottom: `${24 + 136 * step - 6}px` }}
                      >
                        {Math.round(maxMonthlyCount * step)}
                      </div>
                    ))}
                    <div className="flex h-[184px] items-end gap-1.5 border-b border-[var(--color-border-subtle)] pb-6">
                      {monthlyTrend.map((item) => (
                        <div key={item.month} className="flex flex-1 cursor-pointer flex-col items-center justify-end gap-1">
                          <div className="text-[10.5px] font-semibold text-[var(--color-text-secondary)]">{item.count}</div>
                          <div className="flex h-[136px] w-full items-end">
                            <div
                              className="w-full rounded-t-[3px] bg-[linear-gradient(180deg,#818CF8_0%,#4F46E5_100%)]"
                              style={{ height: `${Math.max((item.count / maxMonthlyCount) * 100, 6)}%` }}
                            />
                          </div>
                          <div className="mt-1 text-[11px] text-[var(--color-text-tertiary)]">{item.month}</div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-4">
                      <div className="flex items-center gap-1.5 text-[12px] text-[var(--color-text-secondary)]">
                        <span className="h-2.5 w-2.5 rounded-[3px] bg-[#4F46E5]" />
                        월별 지원 건수
                      </div>
                    </div>
                  </div>
                )}
              </article>
            </section>

          </div>
        )}
      </div>
    </div>
  )
}
