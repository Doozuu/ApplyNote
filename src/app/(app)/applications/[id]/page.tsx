import { ApplicationDetailPage } from '@/features/applications/components/application-detail-page'

interface Props {
  params: Promise<{ id: string }>
}

export default async function Page({ params }: Props) {
  const { id } = await params
  return <ApplicationDetailPage id={id} />
}
