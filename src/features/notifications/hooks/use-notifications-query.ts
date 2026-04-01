'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { getNotifications } from '../api/get-notifications'

export function useNotificationsQuery(params: { unreadOnly?: boolean; page?: number; pageSize?: number } = {}) {
  return useQuery({
    queryKey: queryKeys.notifications(params),
    queryFn: () => getNotifications(params),
  })
}
