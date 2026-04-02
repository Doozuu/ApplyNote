import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type RouteContext = { params: Promise<{ id: string }> }

export async function POST(_request: NextRequest, context: RouteContext) {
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

  const { id } = await context.params

  const { data: notification, error: notificationError } = await supabase
    .from('notifications')
    .select('id')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (notificationError || !notification) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '알림을 찾을 수 없습니다.' } },
      { status: 404 },
    )
  }

  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: '알림을 읽음 처리하지 못했습니다.' } },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}
