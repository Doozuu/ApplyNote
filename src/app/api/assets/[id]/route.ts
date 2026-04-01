import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const assetTypes = ['resume', 'cover_letter', 'portfolio', 'assignment', 'interview_note', 'document'] as const

const updateAssetSchema = z.object({
  type: z.enum(assetTypes).optional(),
  title: z.string().min(1, '제목을 입력해주세요').optional(),
  fileUrl: z.string().url().nullable().optional(),
  externalUrl: z.string().url().nullable().optional(),
  contentText: z.string().nullable().optional(),
  versionLabel: z.string().nullable().optional(),
  coverLetterItems: z.array(z.object({
    question: z.string().min(1, '질문을 입력해주세요'),
    answer: z.string().min(1, '답변을 입력해주세요'),
  })).optional(),
})

function unauthorized() {
  return NextResponse.json(
    { success: false, error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } },
    { status: 401 },
  )
}

function mapAsset(row: Record<string, unknown>) {
  const tagLinks = row.asset_tag_links as Array<Record<string, unknown>> | null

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
    tags: (tagLinks ?? [])
      .map((link) => {
        const tag = link.tag as Record<string, unknown> | null
        return typeof tag?.name === 'string' ? tag.name : null
      })
      .filter((tag): tag is string => Boolean(tag)),
  }
}

function mapLinkedApplication(row: Record<string, unknown>) {
  const application = row.application as Record<string, unknown> | null

  return {
    applicationId: application?.id ?? null,
    companyName: application?.company_name ?? null,
    roleName: application?.role_name ?? null,
    usageType: row.usage_type ?? null,
  }
}

function mapCoverLetterItem(row: Record<string, unknown>) {
  return {
    id: row.id,
    question: row.question,
    answer: row.answer,
    sortOrder: row.sort_order,
  }
}

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return unauthorized()
  }

  const { id } = await context.params
  const { data, error } = await supabase
    .from('assets')
    .select(`
      id,
      type,
      title,
      file_url,
      external_url,
      content_text,
      version_label,
      source_asset_id,
      created_at,
      updated_at,
      asset_tag_links(tag:tags(name)),
      application_asset_links(
        usage_type,
        application:applications(id, company_name, role_name)
      ),
      cover_letter_items(id, question, answer, sort_order)
    `)
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (error || !data) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '지원 자료를 찾을 수 없습니다.' } },
      { status: 404 },
    )
  }

  const row = data as Record<string, unknown>
  const linkedApplications = ((row.application_asset_links as Array<Record<string, unknown>> | null) ?? []).map(mapLinkedApplication)
  const coverLetterItems = ((row.cover_letter_items as Array<Record<string, unknown>> | null) ?? []).map(mapCoverLetterItem)

  return NextResponse.json({
    success: true,
    data: {
      asset: mapAsset(row),
      linkedApplications,
      coverLetterItems,
    },
  })
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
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

  const parsed = updateAssetSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Validation failed' } },
      { status: 400 },
    )
  }

  const { id } = await context.params
  const input = parsed.data
  const updates = Object.fromEntries(
    Object.entries({
      type: input.type,
      title: input.title?.trim(),
      file_url: input.fileUrl,
      external_url: input.externalUrl,
      content_text: input.contentText?.trim() ? input.contentText : input.contentText === null ? null : undefined,
      version_label: input.versionLabel?.trim() ? input.versionLabel : input.versionLabel === null ? null : undefined,
    }).filter(([, value]) => value !== undefined),
  )

  const { data, error } = await supabase
    .from('assets')
    .update(updates)
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id, type, title, file_url, external_url, content_text, version_label, source_asset_id, created_at, updated_at')

  const asset = data?.[0]

  if (error || !asset) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '지원 자료를 찾을 수 없습니다.' } },
      { status: 404 },
    )
  }

  if (input.coverLetterItems) {
    const { error: deleteCoverLetterItemsError } = await supabase
      .from('cover_letter_items')
      .delete()
      .eq('asset_id', id)

    if (deleteCoverLetterItemsError) {
      return NextResponse.json(
        { success: false, error: { code: 'INTERNAL_ERROR', message: deleteCoverLetterItemsError.message } },
        { status: 500 },
      )
    }

    if (input.coverLetterItems.length > 0) {
      const { error: insertCoverLetterItemsError } = await supabase.from('cover_letter_items').insert(
        input.coverLetterItems.map((item, index) => ({
          asset_id: id,
          question: item.question.trim(),
          answer: item.answer.trim(),
          sort_order: index,
        })),
      )

      if (insertCoverLetterItemsError) {
        return NextResponse.json(
          { success: false, error: { code: 'INTERNAL_ERROR', message: insertCoverLetterItemsError.message } },
          { status: 500 },
        )
      }
    }
  }

  return NextResponse.json({
    success: true,
    data: mapAsset(asset as Record<string, unknown>),
  })
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return unauthorized()
  }

  const { id } = await context.params
  const { data, error } = await supabase
    .from('assets')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id')

  if (error || !data?.[0]) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '지원 자료를 찾을 수 없습니다.' } },
      { status: 404 },
    )
  }

  return NextResponse.json({
    success: true,
    data: {
      id: data[0].id,
    },
  })
}
