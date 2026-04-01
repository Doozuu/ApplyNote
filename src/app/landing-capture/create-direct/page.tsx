import { CreateApplicationCapture } from '@/features/landing-capture/create-application-capture'
import { CaptureFrame, MockApiRuntime } from '@/features/landing-capture/mock-api-runtime'

const parsedPosting = {
  sourceUrl: 'https://careers.kakao.com/jobs/P-12345',
  companyName: '카카오',
  roleName: '프론트엔드 개발자',
  postingTitle: 'Frontend Engineer',
  postingSummary: '사용자 경험을 개선하는 프론트엔드 개발자를 찾습니다.',
  deadlineAt: '2026-04-05',
  sourcePlatform: 'company_site' as const,
  parserName: 'landing-capture',
}

export default function Page() {
  return (
    <MockApiRuntime>
      <CaptureFrame>
        <div className="relative min-h-[760px] bg-[#F7F8FA]">
          <div className="pointer-events-none absolute inset-0 opacity-80 [background-image:linear-gradient(to_right,#e9edf3_1px,transparent_1px),linear-gradient(to_bottom,#e9edf3_1px,transparent_1px)] [background-size:32px_32px]" />
          <CreateApplicationCapture
            initialStep="direct"
            initialPostingUrlDraft={parsedPosting.sourceUrl}
            initialParsedPosting={parsedPosting}
            initialSelectedAssetIds={['asset-1', 'asset-2']}
          />
        </div>
      </CaptureFrame>
    </MockApiRuntime>
  )
}
