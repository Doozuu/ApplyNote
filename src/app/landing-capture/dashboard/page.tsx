import { DashboardPage } from '@/features/dashboard/components/dashboard-page'
import { CaptureFrame, MockApiRuntime } from '@/features/landing-capture/mock-api-runtime'

export default function Page() {
  return (
    <MockApiRuntime>
      <CaptureFrame>
        <DashboardPage userName="김지원" hasSeenDashboardGuide />
      </CaptureFrame>
    </MockApiRuntime>
  )
}
