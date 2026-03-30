import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function PATCH(request: Request) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } }, { status: 401 })
  }

  const body = await request.json()
  const { targetRoles, targetIndustries } = body

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (Array.isArray(targetRoles)) updates.target_roles = targetRoles
  if (Array.isArray(targetIndustries)) updates.target_industries = targetIndustries

  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', user.id)

  if (error) {
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
