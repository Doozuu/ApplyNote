'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { markNotificationRead } from '../api/mark-notification-read'
import type { NotificationsResponse } from '../types'

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: (_data, id) => {
      const now = new Date().toISOString()

      queryClient.setQueriesData<NotificationsResponse>(
        { queryKey: ['notifications'] },
        (previous) => {
          if (!previous) {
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

      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}
