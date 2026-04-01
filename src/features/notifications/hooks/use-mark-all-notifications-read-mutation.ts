'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { markAllNotificationsRead } from '../api/mark-all-notifications-read'
import type { NotificationsResponse } from '../types'

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onSuccess: () => {
      const now = new Date().toISOString()

      queryClient.setQueriesData<NotificationsResponse>(
        { queryKey: ['notifications'] },
        (previous) => {
          if (!previous) {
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

      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}
