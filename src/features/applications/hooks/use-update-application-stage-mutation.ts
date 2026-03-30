'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { updateApplicationStage } from '../api/update-application-stage'
import type { ApplicationStage } from '@/constants/application-stage'

export function useUpdateApplicationStageMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, nextStage, memo }: { id: string; nextStage: ApplicationStage; memo?: string }) =>
      updateApplicationStage(id, nextStage, memo),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.applications.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.applications.detail(variables.id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.updates() })
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.overview })
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.stages })
    },
  })
}
