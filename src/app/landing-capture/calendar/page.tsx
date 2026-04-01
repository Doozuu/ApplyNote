import { CalendarPage } from '@/features/events/components/calendar-page'
import { CaptureFrame, MockApiRuntime } from '@/features/landing-capture/mock-api-runtime'

export default function Page() {
  return (
    <MockApiRuntime>
      <CaptureFrame>
        <CalendarPage initialDate={new Date('2026-04-01T09:00:00+09:00')} />
      </CaptureFrame>
    </MockApiRuntime>
  )
}
