'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { getEvents } from '../api/get-events'

interface UseEventsQueryParams {
  from?: string
  to?: string
}

export function useEventsQuery(params: UseEventsQueryParams = {}) {
  return useQuery({
    queryKey: queryKeys.events.list(params),
    queryFn: () => getEvents(params),
  })
}
