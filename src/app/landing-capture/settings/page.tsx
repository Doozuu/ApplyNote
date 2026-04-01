import { SettingsPage } from '@/features/settings/components/settings-page'
import { CaptureFrame, MockApiRuntime } from '@/features/landing-capture/mock-api-runtime'

export default function Page() {
  return (
    <MockApiRuntime>
      <CaptureFrame>
        <SettingsPage
          initialName="김지원"
          email="jiwon@example.com"
          authProvider="email_link"
          targetRoles={['프론트엔드 개발자', '풀스택 개발자']}
          targetIndustries={['플랫폼 / 인터넷 서비스']}
          hasSeenDashboardGuide
        />
      </CaptureFrame>
    </MockApiRuntime>
  )
}
