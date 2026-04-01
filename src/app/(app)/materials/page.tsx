import { MaterialsPage } from '@/features/materials/components/materials-page'

interface MaterialsRouteProps {
  searchParams?: Promise<{ asset?: string }>
}

export default async function MaterialsRoute({ searchParams }: MaterialsRouteProps) {
  const params = searchParams ? await searchParams : undefined

  return <MaterialsPage initialViewerAssetId={params?.asset ?? null} />
}
