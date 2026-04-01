'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { completeEvent } from '../api/complete-event'

export function useCompleteEventMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => completeEvent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.events.list() })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.today })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.updates() })
    },
  })
}
