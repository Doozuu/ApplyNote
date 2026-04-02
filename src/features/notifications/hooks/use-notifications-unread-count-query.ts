'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { getNotificationsUnreadCount } from '../api/get-notifications-unread-count'

export function useNotificationsUnreadCountQuery() {
  return useQuery({
    queryKey: queryKeys.notifications.unreadCount,
    queryFn: getNotificationsUnreadCount,
    staleTime: 5 * 60 * 1000,
  })
}
