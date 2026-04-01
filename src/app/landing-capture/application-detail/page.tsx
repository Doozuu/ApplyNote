import { ApplicationDetailPage } from '@/features/applications/components/application-detail-page'
import { CaptureFrame, MockApiRuntime } from '@/features/landing-capture/mock-api-runtime'

export default function Page() {
  return (
    <MockApiRuntime>
      <CaptureFrame>
        <ApplicationDetailPage id="app-1" />
      </CaptureFrame>
    </MockApiRuntime>
  )
}
