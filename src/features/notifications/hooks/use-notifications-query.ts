'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { getNotifications } from '../api/get-notifications'

export function useNotificationsQuery(
  params: { unreadOnly?: boolean; page?: number; pageSize?: number; sync?: boolean } = {},
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.notifications.list(params),
    queryFn: () => getNotifications(params),
    staleTime: 5 * 60 * 1000,
    enabled,
  })
}
