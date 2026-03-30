'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { createApplication } from '../api/create-application'
import type { CreateApplicationInput } from '../types'

export function useCreateApplicationMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateApplicationInput) => createApplication(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.applications.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.updates() })
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.overview })
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.stages })
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.monthlyTrend })
    },
  })
}
