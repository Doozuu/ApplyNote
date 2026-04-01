'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createEvent } from '../api/create-event'
import type { CreateEventInput } from '../types'

export function useCreateEventMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateEventInput) => createEvent(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'overview'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'today'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'updates'] })
    },
  })
}
