import type { ApplicationsFilterParams } from '@/features/applications/types'

export const queryKeys = {
  applications: {
    all: ['applications'] as const,
    list: (params: ApplicationsFilterParams) => ['applications', 'list', params] as const,
    detail: (id: string) => ['applications', 'detail', id] as const,
  },
  dashboard: {
    overview: ['dashboard', 'overview'] as const,
    today: ['dashboard', 'today'] as const,
    updates: (limit?: number) => ['dashboard', 'updates', limit] as const,
  },
  events: {
    list: (params?: { from?: string; to?: string }) => ['events', 'list', params] as const,
  },
  activities: (params?: { page?: number; pageSize?: number; type?: string }) =>
    ['activities', params] as const,
  analytics: {
    overview: ['analytics', 'overview'] as const,
    stages: ['analytics', 'stages'] as const,
    monthlyTrend: ['analytics', 'monthly-trend'] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    list: (params?: { unreadOnly?: boolean; page?: number; pageSize?: number; sync?: boolean }) =>
      ['notifications', 'list', params] as const,
    unreadCount: ['notifications', 'unread-count'] as const,
  },
  assets: {
    all: ['assets'] as const,
    list: (params?: { type?: string; q?: string; sortBy?: string; order?: string }) =>
      ['assets', 'list', params] as const,
    detail: (id: string) => ['assets', 'detail', id] as const,
  },
}
