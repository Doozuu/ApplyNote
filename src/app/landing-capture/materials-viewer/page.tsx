import { MaterialsPage } from '@/features/materials/components/materials-page'
import { CaptureFrame, MockApiRuntime } from '@/features/landing-capture/mock-api-runtime'

export default function Page() {
  return (
    <MockApiRuntime>
      <CaptureFrame>
        <MaterialsPage initialViewerAssetId="asset-2" />
      </CaptureFrame>
    </MockApiRuntime>
  )
}
