import { CreateApplicationCapture } from '@/features/landing-capture/create-application-capture'
import { CaptureFrame, MockApiRuntime } from '@/features/landing-capture/mock-api-runtime'

export default function Page() {
  return (
    <MockApiRuntime>
      <CaptureFrame>
        <div className="relative min-h-[760px] bg-[#F7F8FA]">
          <div className="pointer-events-none absolute inset-0 opacity-80 [background-image:linear-gradient(to_right,#e9edf3_1px,transparent_1px),linear-gradient(to_bottom,#e9edf3_1px,transparent_1px)] [background-size:32px_32px]" />
          <CreateApplicationCapture
            initialStep="url"
            initialPostingUrlDraft="https://careers.kakao.com/jobs/P-12345"
          />
        </div>
      </CaptureFrame>
    </MockApiRuntime>
  )
}
