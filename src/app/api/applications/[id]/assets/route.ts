import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

type RouteContext = { params: Promise<{ id: string }> }

const linkAssetsSchema = z.object({
  assetIds: z.array(z.string().min(1)).min(1),
})

export async function POST(request: Request, context: RouteContext) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } },
      { status: 401 },
    )
  }

  const { id } = await context.params

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: '올바른 JSON 형식이 아닙니다.' } },
      { status: 400 },
    )
  }

  const parsed = linkAssetsSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Validation failed' } },
      { status: 400 },
    )
  }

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

  const assetIds = [...new Set(parsed.data.assetIds)]

  const { data: assets, error: assetsError } = await supabase
    .from('assets')
    .select('id')
    .eq('user_id', user.id)
    .in('id', assetIds)

  if (assetsError || (assets ?? []).length !== assetIds.length) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '연결할 자료를 찾을 수 없습니다.' } },
      { status: 404 },
    )
  }

  const rows = assetIds.map((assetId) => ({
    application_id: id,
    asset_id: assetId,
    usage_type: 'submitted' as const,
  }))

  const { error: insertError } = await supabase
    .from('application_asset_links')
    .insert(rows)

  if (insertError) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: insertError.message } },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}
