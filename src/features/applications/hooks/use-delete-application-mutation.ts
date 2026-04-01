'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { deleteApplication } from '../api/delete-application'

export function useDeleteApplicationMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id }: { id: string }) => deleteApplication(id),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.applications.all })
      queryClient.removeQueries({ queryKey: queryKeys.applications.detail(variables.id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.updates() })
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.overview })
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.stages })
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.monthlyTrend })
    },
  })
}
