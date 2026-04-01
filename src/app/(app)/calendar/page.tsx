import { CalendarPage } from '@/features/events/components/calendar-page'

export const metadata = { title: '캘린더 — ApplyNote' }

interface PageProps {
  searchParams?: Promise<{ date?: string }>
}

export default async function Page({ searchParams }: PageProps) {
  const params = searchParams ? await searchParams : undefined
  const initialDate = params?.date ? new Date(`${params.date}T00:00:00`) : undefined

  return <CalendarPage initialDate={initialDate} />
}
