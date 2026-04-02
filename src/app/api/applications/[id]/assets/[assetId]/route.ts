import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type RouteContext = { params: Promise<{ id: string; assetId: string }> }

export async function DELETE(_request: Request, context: RouteContext) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } },
      { status: 401 },
    )
  }

  const { id, assetId } = await context.params

  const { data: application, error: applicationError } = await supabase
    .from('applications')
    .select('id')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (applicationError || !application) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '지원 항목을 찾을 수 없습니다.' } },
      { status: 404 },
    )
  }

  const { data, error } = await supabase
    .from('application_asset_links')
    .delete()
    .eq('application_id', id)
    .eq('asset_id', assetId)
    .select('id')

  if (error) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: '자료 연결을 해제하지 못했습니다.' } },
      { status: 500 },
    )
  }

  return NextResponse.json({
    success: true,
    data: {
      removedCount: data?.length ?? 0,
    },
  })
}
