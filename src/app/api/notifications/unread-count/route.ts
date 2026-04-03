import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { syncNotifications } from '../_shared'

export async function GET() {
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

  try {
    await syncNotifications(supabase, user.id)
  } catch {
    // Fail open so the badge can still reflect existing unread notifications
    // even when reminder sync hits a transient error.
  }

  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .is('read_at', null)

  if (error) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: '읽지 않은 알림 수를 불러오지 못했습니다.' } },
      { status: 500 },
    )
  }

  return NextResponse.json({
    success: true,
    data: {
      unreadCount: count ?? 0,
    },
  })
}
