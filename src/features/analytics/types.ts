export type AnalyticsPeriod = '1m' | '3m' | '6m' | '1y' | 'all'

export interface AnalyticsOverview {
  totalApplications: number
  documentPassOrBeyondCount: number
  interviewOrBeyondCount: number
  offerCount: number
  avgProcessDays: number | null
  availablePeriods: AnalyticsPeriod[]
}

export interface AnalyticsStageOverviewItem {
  key: string
  label: string
  count: number
}

export interface AnalyticsMonthlyTrendItem {
  month: string
  count: number
}
