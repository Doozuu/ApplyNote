import { ApplicationsPage } from '@/features/applications/components/applications-page'
import { CaptureFrame, MockApiRuntime } from '@/features/landing-capture/mock-api-runtime'

export default function Page() {
  return (
    <MockApiRuntime>
      <CaptureFrame>
        <ApplicationsPage />
      </CaptureFrame>
    </MockApiRuntime>
  )
}
