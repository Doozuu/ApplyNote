'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { duplicateAsset } from '../api/duplicate-asset'

export function useDuplicateAssetMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, newTitle, versionLabel }: { id: string; newTitle: string; versionLabel?: string }) =>
      duplicateAsset(id, { newTitle, versionLabel }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.assets.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.updates() })
    },
  })
}
