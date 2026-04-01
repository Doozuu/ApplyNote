import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const assetTypes = ['resume', 'cover_letter', 'portfolio', 'assignment', 'interview_note', 'document'] as const
const sortFields = ['updated_at', 'title'] as const

const getAssetsQuerySchema = z.object({
  type: z.enum(assetTypes).optional(),
  q: z.string().optional(),
  sortBy: z.enum(sortFields).optional().default('updated_at'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(20),
})

const createAssetSchema = z.object({
  type: z.enum(assetTypes),
  title: z.string().min(1, '제목을 입력해주세요'),
  fileUrl: z.string().min(1).optional(),
  externalUrl: z.string().url().optional(),
  contentText: z.string().optional(),
  versionLabel: z.string().optional(),
  tags: z.array(z.string().min(1)).optional(),
  linkedApplicationIds: z.array(z.string().min(1)).optional(),
  coverLetterItems: z.array(z.object({
    question: z.string().min(1, '질문을 입력해주세요'),
    answer: z.string().min(1, '답변을 입력해주세요'),
  })).optional(),
}).superRefine((data, ctx) => {
  const hasContent = Boolean(data.fileUrl || data.externalUrl || data.contentText?.trim())
  if (!hasContent && data.type !== 'cover_letter') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'contentText, fileUrl, externalUrl 중 하나는 필요합니다.',
      path: ['contentText'],
    })
  }
})

function mapAsset(row: Record<string, unknown>) {
  const links = row.application_asset_links as Array<Record<string, unknown>> | null | undefined
  const tagLinks = row.asset_tag_links as Array<Record<string, unknown>> | null | undefined

  return {
    id: row.id,
    type: row.type,
    title: row.title,
    fileUrl: row.file_url,
    externalUrl: row.external_url,
    versionLabel: row.version_label,
    updatedAt: row.updated_at,
    usedCount: links?.length ?? 0,
    tags: (tagLinks ?? [])
      .map((link) => {
        const tag = link.tag as Record<string, unknown> | null
        return typeof tag?.name === 'string' ? tag.name : null
      })
      .filter((tag): tag is string => Boolean(tag)),
  }
}

function mapCreatedAsset(row: Record<string, unknown>) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    fileUrl: row.file_url,
    externalUrl: row.external_url,
    contentText: row.content_text,
    versionLabel: row.version_label,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    tags: [],
  }
}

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

  const parsed = getAssetsQuerySchema.safeParse({
    type: request.nextUrl.searchParams.get('type') ?? undefined,
    q: request.nextUrl.searchParams.get('q') ?? undefined,
    sortBy: request.nextUrl.searchParams.get('sortBy') ?? undefined,
    order: request.nextUrl.searchParams.get('order') ?? undefined,
    page: request.nextUrl.searchParams.get('page') ?? undefined,
    pageSize: request.nextUrl.searchParams.get('pageSize') ?? undefined,
  })

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Invalid query params' } },
      { status: 400 },
    )
  }

  const { type, q, sortBy, order, page, pageSize } = parsed.data
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let query = supabase
    .from('assets')
    .select('id, type, title, file_url, external_url, version_label, updated_at, application_asset_links(id), asset_tag_links(tag:tags(name))', { count: 'exact' })
    .eq('user_id', user.id)

  if (type) query = query.eq('type', type)
  if (q) query = query.ilike('title', `%${q}%`)

  const { data, error, count } = await query
    .order(sortBy, { ascending: order === 'asc' })
    .range(from, to)

  if (error) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } },
      { status: 500 },
    )
  }

  return NextResponse.json({
    success: true,
    data: (data ?? []).map((asset) => mapAsset(asset as Record<string, unknown>)),
    meta: {
      page,
      pageSize,
      total: count ?? 0,
    },
  })
}

export async function POST(request: NextRequest) {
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

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: '올바른 JSON 형식이 아닙니다.' } },
      { status: 400 },
    )
  }

  const parsed = createAssetSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Validation failed' } },
      { status: 400 },
    )
  }

  const input = parsed.data

  const { data, error } = await supabase
    .from('assets')
    .insert({
      user_id: user.id,
      type: input.type,
      title: input.title.trim(),
      file_url: input.fileUrl ?? null,
      external_url: input.externalUrl ?? null,
      content_text: input.contentText?.trim() ? input.contentText : null,
      version_label: input.versionLabel?.trim() ? input.versionLabel : null,
    })
    .select('id, type, title, file_url, external_url, content_text, version_label, created_at, updated_at')

  const asset = data?.[0]

  if (error || !asset) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: error?.message ?? 'Failed to create asset' } },
      { status: 500 },
    )
  }

  const normalizedTags = [...new Set((input.tags ?? []).map((tag) => tag.trim()).filter(Boolean))]

  if (normalizedTags.length > 0) {
    const { data: insertedTags, error: tagError } = await supabase
      .from('tags')
      .upsert(
        normalizedTags.map((name) => ({
          user_id: user.id,
          name,
          category: 'asset',
        })),
        {
          onConflict: 'user_id,name,category',
        },
      )
      .select('id, name')

    if (tagError) {
      return NextResponse.json(
        { success: false, error: { code: 'INTERNAL_ERROR', message: tagError.message } },
        { status: 500 },
      )
    }

    if ((insertedTags ?? []).length > 0) {
      const { error: tagLinkError } = await supabase.from('asset_tag_links').insert(
        insertedTags!.map((tag) => ({
          asset_id: asset.id,
          tag_id: tag.id,
        })),
      )

      if (tagLinkError) {
        return NextResponse.json(
          { success: false, error: { code: 'INTERNAL_ERROR', message: tagLinkError.message } },
          { status: 500 },
        )
      }
    }
  }

  if (input.type === 'cover_letter' && (input.coverLetterItems?.length ?? 0) > 0) {
    const { error: coverLetterItemsError } = await supabase.from('cover_letter_items').insert(
      input.coverLetterItems!.map((item, index) => ({
        asset_id: asset.id,
        question: item.question.trim(),
        answer: item.answer.trim(),
        sort_order: index,
      })),
    )

    if (coverLetterItemsError) {
      return NextResponse.json(
        { success: false, error: { code: 'INTERNAL_ERROR', message: coverLetterItemsError.message } },
        { status: 500 },
      )
    }
  }

  if ((input.linkedApplicationIds?.length ?? 0) > 0) {
    const applicationIds = [...new Set(input.linkedApplicationIds)]
    const { error: linkError } = await supabase.from('application_asset_links').insert(
      applicationIds.map((applicationId) => ({
        application_id: applicationId,
        asset_id: asset.id,
        usage_type: 'submitted' as const,
      })),
    )

    if (linkError) {
      return NextResponse.json(
        { success: false, error: { code: 'INTERNAL_ERROR', message: linkError.message } },
        { status: 500 },
      )
    }
  }

  await supabase.from('activities').insert({
    user_id: user.id,
    type: 'asset_created',
    title: '지원 자료가 생성됐어요',
    asset_id: asset.id,
  })

  return NextResponse.json(
    {
      success: true,
      data: mapCreatedAsset(asset as Record<string, unknown>),
    },
    { status: 201 },
  )
}
