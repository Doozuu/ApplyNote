import { SettingsPage } from '@/features/settings/components/settings-page'
import { CaptureFrame, MockApiRuntime } from '@/features/landing-capture/mock-api-runtime'

export default function Page() {
  return (
    <MockApiRuntime>
      <CaptureFrame>
        <SettingsPage
          initialName="김지원"
          email="jiwon@example.com"
          authProvider="google"
          hasSeenDashboardGuide
        />
      </CaptureFrame>
    </MockApiRuntime>
  )
}
