'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateEvent } from '../api/update-event'
import type { UpdateEventInput } from '../types'

export function useUpdateEventMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateEventInput }) => updateEvent(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'overview'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'today'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'updates'] })
    },
  })
}
