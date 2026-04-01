'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { createApplicationSchedule, type CreateApplicationScheduleInput } from '../api/create-application-schedule'

export function useCreateApplicationScheduleMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateApplicationScheduleInput) => createApplicationSchedule(input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.applications.detail(variables.applicationId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.today })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.updates() })
    },
  })
}
