'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { markNotificationRead } from '../api/mark-notification-read'
import type { NotificationsResponse, NotificationsUnreadCountResponse } from '../types'

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: (_data, id) => {
      const now = new Date().toISOString()

      queryClient.setQueriesData<NotificationsResponse>(
        { queryKey: queryKeys.notifications.all },
        (previous) => {
          if (!previous || !Array.isArray(previous.data)) {
            return previous
          }

          return {
            ...previous,
            data: previous.data.map((notification) =>
              notification.id === id
                ? { ...notification, readAt: notification.readAt ?? now }
                : notification,
            ),
          }
        },
      )

      queryClient.setQueryData<NotificationsUnreadCountResponse>(
        queryKeys.notifications.unreadCount,
        (previous) => {
          if (!previous) {
            return previous
          }

          return {
            unreadCount: Math.max(previous.unreadCount - 1, 0),
          }
        },
      )

      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
    },
  })
}
