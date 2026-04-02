import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createApplicationSchema, applicationFilterSchema } from '@/features/applications/schemas/application-form-schema'
import { ENDED_RESULT_STATUSES, ENDED_STAGES, isEndedApplication } from '@/constants/application-stage'
import type { ApplicationStage } from '@/constants/application-stage'

function mapRow(row: Record<string, unknown>) {
  return {
    id: row.id,
    companyName: row.company_name,
    roleName: row.role_name,
    companyGroup: row.company_group,
    industry: row.industry,
    sourcePlatform: row.source_platform,
    currentStage: row.current_stage,
    resultStatus: row.result_status,
    appliedAt: row.applied_at,
    deadlineAt: row.deadline_at,
    lastActivityAt: row.last_activity_at,
    endedAt: row.ended_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } },
      { status: 401 }
    )
  }

  const { searchParams } = new URL(request.url)
  const filterParsed = applicationFilterSchema.safeParse({
    q: searchParams.get('q') ?? undefined,
    companyName: searchParams.get('companyName') ?? undefined,
    roleName: searchParams.get('roleName') ?? undefined,
    currentStage: searchParams.get('currentStage') ?? undefined,
    currentStages: searchParams.getAll('currentStages').length > 0 ? searchParams.getAll('currentStages') : undefined,
    resultStatus: searchParams.get('resultStatus') ?? undefined,
    resultStatuses: searchParams.getAll('resultStatuses').length > 0 ? searchParams.getAll('resultStatuses') : undefined,
    industry: searchParams.get('industry') ?? undefined,
    sourcePlatform: searchParams.get('sourcePlatform') ?? undefined,
    scope: searchParams.get('scope') ?? undefined,
    sortBy: searchParams.get('sortBy') ?? undefined,
    order: searchParams.get('order') ?? undefined,
    page: searchParams.get('page') ?? undefined,
    pageSize: searchParams.get('pageSize') ?? undefined,
  })

  if (!filterParsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: filterParsed.error.issues[0]?.message ?? 'Invalid query params' } },
      { status: 400 }
    )
  }

  const {
    q,
    companyName,
    roleName,
    currentStage,
    currentStages,
    resultStatus,
    resultStatuses,
    industry,
    sourcePlatform,
    scope,
    sortBy = 'updated_at',
    order = 'desc',
    page = 1,
    pageSize = 20,
  } = filterParsed.data

  let query = supabase
    .from('applications')
    .select(
      'id, company_name, role_name, company_group, industry, source_platform, current_stage, result_status, applied_at, deadline_at, last_activity_at, ended_at, created_at, updated_at',
      { count: 'exact' }
    )
    .eq('user_id', user.id)

  if (q) {
    query = query.ilike('company_name', `%${q}%`)
  }
  if (companyName) {
    query = query.ilike('company_name', `%${companyName}%`)
  }
  if (roleName) {
    query = query.ilike('role_name', `%${roleName}%`)
  }
  if (currentStage) {
    query = query.eq('current_stage', currentStage as ApplicationStage)
  } else if (currentStages && currentStages.length > 0) {
    query = query.in('current_stage', currentStages as ApplicationStage[])
  }
  if (resultStatus) {
    query = query.eq('result_status', resultStatus)
  } else if (resultStatuses && resultStatuses.length > 0) {
    query = query.in('result_status', resultStatuses)
  }
  if (industry) {
    query = query.eq('industry', industry)
  }
  if (sourcePlatform) {
    query = query.eq('source_platform', sourcePlatform)
  }

  // Scope filters
  if (scope === 'active') {
    query = query
      .not('current_stage', 'in', `(${ENDED_STAGES.join(',')})`)
      .not('result_status', 'in', `(${ENDED_RESULT_STATUSES.join(',')})`)
  } else if (scope === 'ended') {
    query = query.or(
      `current_stage.in.(${ENDED_STAGES.join(',')}),result_status.in.(${ENDED_RESULT_STATUSES.join(',')})`
    )
  } else if (scope === 'result_followup') {
    query = query
      .eq('result_status', 'pending')
      .not('current_stage', 'in', `(${ENDED_STAGES.join(',')})`)
      .not('result_status', 'in', `(${ENDED_RESULT_STATUSES.join(',')})`)
  }

  // Sorting
  const sortColumn =
    sortBy === 'company_name' ? 'company_name'
    : sortBy === 'deadline_at' ? 'deadline_at'
    : sortBy === 'created_at' ? 'created_at'
    : 'updated_at'

  query = query.order(sortColumn, { ascending: order === 'asc' })

  // Pagination
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  query = query.range(from, to)

  const { data, error, count } = await query

  if (error) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: '지원 목록을 불러오지 못했습니다.' } },
      { status: 500 }
    )
  }

  return NextResponse.json({
    success: true,
    data: (data ?? []).map(mapRow),
    meta: { page, pageSize, total: count ?? 0 },
  })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } },
      { status: 401 }
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: '올바른 JSON 형식이 아닙니다.' } },
      { status: 400 }
    )
  }

  const parsed = createApplicationSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Validation failed' } },
      { status: 400 }
    )
  }

  const input = parsed.data
  const now = new Date().toISOString()

  const insertData: Record<string, unknown> = {
    user_id: user.id,
    company_name: input.companyName,
    role_name: input.roleName,
    current_stage: (input.currentStage as ApplicationStage) ?? 'planned',
    result_status: input.resultStatus ?? 'pending',
    source_platform: input.sourcePlatform ?? 'other',
    last_activity_at: now,
  }

  if (input.companyGroup != null) insertData.company_group = input.companyGroup
  if (input.industry != null) insertData.industry = input.industry
  if (input.employmentType != null) insertData.employment_type = input.employmentType
  if (input.postingUrl) insertData.posting_url = input.postingUrl
  if (input.postingTitle) insertData.posting_title = input.postingTitle
  if (input.postingSummary) insertData.posting_summary = input.postingSummary
  if (input.appliedAt) insertData.applied_at = input.appliedAt
  if (input.deadlineAt) insertData.deadline_at = input.deadlineAt
  if (input.notes) insertData.notes = input.notes
  if (isEndedApplication(insertData.current_stage as ApplicationStage, insertData.result_status as import('@/constants/application-stage').ResultStatus)) {
    insertData.ended_at = now
  }

  const { data: rows, error: insertError } = await supabase
    .from('applications')
    .insert(insertData as never)
    .select('id, company_name, role_name, company_group, industry, source_platform, current_stage, result_status, applied_at, deadline_at, last_activity_at, ended_at, created_at, updated_at')

  if (insertError || !rows?.[0]) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: insertError?.message ?? 'Failed to create application' } },
      { status: 500 }
    )
  }

  const created = rows[0]

  // Insert activity (non-blocking)
  await supabase.from('activities').insert({
    user_id: user.id,
    type: 'application_created',
    title: `${input.companyName} ${input.roleName} 지원이 추가됐어요`,
    application_id: created.id,
  })

  return NextResponse.json(
    { success: true, data: mapRow(created as Record<string, unknown>) },
    { status: 201 }
  )
}
