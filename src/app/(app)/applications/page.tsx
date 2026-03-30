import { Suspense } from 'react'
import { ApplicationsPage } from '@/features/applications/components/applications-page'

export const metadata = { title: '지원 관리 — ApplyNote' }

export default function Page() {
  return (
    <Suspense>
      <ApplicationsPage />
    </Suspense>
  )
}
