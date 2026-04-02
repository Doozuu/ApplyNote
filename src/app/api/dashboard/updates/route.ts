import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } },
      { status: 401 },
    )
  }

  const limit = Number(request.nextUrl.searchParams.get('limit') ?? '6')

  const { data, error } = await supabase
    .from('activities')
    .select('id, title, body, type, created_at, application_id, applications(company_name, role_name)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(Number.isFinite(limit) ? limit : 6)

  if (error) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: '활동 내역을 불러오지 못했습니다.' } },
      { status: 500 },
    )
  }

  return NextResponse.json({
    success: true,
    data: (data ?? []).map((activity) => ({
      id: activity.id,
      title: activity.title,
      body: activity.body,
      type: activity.type,
      createdAt: activity.created_at,
      applicationId: activity.application_id,
      companyName: (activity.applications as { company_name?: string } | null)?.company_name ?? null,
      roleName: (activity.applications as { role_name?: string } | null)?.role_name ?? null,
    })),
  })
}
