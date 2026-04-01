'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteEvent } from '../api/delete-event'

export function useDeleteEventMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteEvent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'overview'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'today'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'updates'] })
    },
  })
}
