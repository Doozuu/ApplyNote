export async function unlinkAssetFromApplications(assetId: string, applicationIds: string[]) {
  await Promise.all(
    applicationIds.map(async (applicationId) => {
      const res = await fetch(`/api/applications/${applicationId}/assets/${assetId}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      const body = await res.json()

      if (!res.ok || !body.success) {
        throw new Error(body?.error?.message ?? 'Failed to unlink asset')
      }
    }),
  )

  return { success: true as const }
}
