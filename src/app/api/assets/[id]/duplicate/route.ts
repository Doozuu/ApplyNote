import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const duplicateAssetSchema = z.object({
  newTitle: z.string().min(1, '새 제목을 입력해주세요'),
  versionLabel: z.string().min(1, '버전 라벨을 입력해주세요').optional(),
})

function unauthorized() {
  return NextResponse.json(
    { success: false, error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } },
    { status: 401 },
  )
}

function mapAsset(row: Record<string, unknown>) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    fileUrl: row.file_url,
    externalUrl: row.external_url,
    contentText: row.content_text,
    versionLabel: row.version_label,
    sourceAssetId: row.source_asset_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    tags: [],
  }
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return unauthorized()
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: '올바른 JSON 형식이 아닙니다.' } },
      { status: 400 },
    )
  }

  const parsed = duplicateAssetSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Validation failed' } },
      { status: 400 },
    )
  }

  const { id } = await context.params
  const { data: sourceAsset, error: sourceError } = await supabase
    .from('assets')
    .select('id, user_id, type, title, file_url, external_url, content_text, version_label')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (sourceError || !sourceAsset) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '지원 자료를 찾을 수 없습니다.' } },
      { status: 404 },
    )
  }

  const { data, error } = await supabase
    .from('assets')
    .insert({
      user_id: user.id,
      type: sourceAsset.type,
      title: parsed.data.newTitle.trim(),
      file_url: sourceAsset.file_url,
      external_url: sourceAsset.external_url,
      content_text: sourceAsset.content_text,
      version_label: parsed.data.versionLabel?.trim() ? parsed.data.versionLabel : sourceAsset.version_label,
      source_asset_id: sourceAsset.id,
    })
    .select('id, type, title, file_url, external_url, content_text, version_label, source_asset_id, created_at, updated_at')

  const asset = data?.[0]

  if (error || !asset) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: error?.message ?? 'Failed to duplicate asset' } },
      { status: 500 },
    )
  }

  await supabase.from('activities').insert({
    user_id: user.id,
    type: 'asset_created',
    title: '지원 자료가 복제됐어요',
    asset_id: asset.id,
  })

  return NextResponse.json(
    {
      success: true,
      data: mapAsset(asset as Record<string, unknown>),
    },
    { status: 201 },
  )
}
