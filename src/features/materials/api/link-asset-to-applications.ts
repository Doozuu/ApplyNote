import { linkApplicationAssets } from '@/features/applications/api/link-application-assets'

export async function linkAssetToApplications(assetId: string, applicationIds: string[]) {
  await Promise.all(
    applicationIds.map((applicationId) => linkApplicationAssets(applicationId, [assetId])),
  )

  return { success: true as const }
}
