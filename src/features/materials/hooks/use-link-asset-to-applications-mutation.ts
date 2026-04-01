'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/query-keys'
import { linkAssetToApplications } from '../api/link-asset-to-applications'
import { unlinkAssetFromApplications } from '../api/unlink-asset-from-applications'

export function useLinkAssetToApplicationsMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      assetId,
      applicationIds,
      unlinkApplicationIds = [],
    }: {
      assetId: string
      applicationIds: string[]
      unlinkApplicationIds?: string[]
    }) => {
      if (applicationIds.length > 0) {
        await linkAssetToApplications(assetId, applicationIds)
      }

      if (unlinkApplicationIds.length > 0) {
        await unlinkAssetFromApplications(assetId, unlinkApplicationIds)
      }

      return { success: true as const }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.assets.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.applications.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.updates() })
    },
  })
}
