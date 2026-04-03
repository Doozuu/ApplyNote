'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { markAllNotificationsRead } from '../api/mark-all-notifications-read'
import type { NotificationsResponse, NotificationsUnreadCountResponse } from '../types'

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onSuccess: () => {
      const now = new Date().toISOString()

      queryClient.setQueriesData<NotificationsResponse>(
        { queryKey: queryKeys.notifications.all },
        (previous) => {
          if (!previous || !Array.isArray(previous.data)) {
            return previous
          }

          return {
            ...previous,
            data: previous.data.map((notification) => ({
              ...notification,
              readAt: notification.readAt ?? now,
            })),
          }
        },
      )

      queryClient.setQueryData<NotificationsUnreadCountResponse>(
        queryKeys.notifications.unreadCount,
        { unreadCount: 0 },
      )

      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
    },
  })
}
