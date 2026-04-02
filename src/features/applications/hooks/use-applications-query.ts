'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { getApplications } from '../api/get-applications'
import { mapApplicationToVm } from '../mappers/application.mapper'
import type { ApplicationsFilterParams } from '../types'

export function useApplicationsQuery(params: ApplicationsFilterParams = {}) {
  return useQuery({
    queryKey: queryKeys.applications.list(params),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = await getApplications(params)
      return {
        items: res.data.map(mapApplicationToVm),
        meta: res.meta,
      }
    },
  })
}
