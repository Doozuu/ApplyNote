import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createApplicationSchema } from '@/features/applications/schemas/application-form-schema'
import { isEndedApplication } from '@/constants/application-stage'
import type { ApplicationStage, ResultStatus } from '@/constants/application-stage'

type RouteContext = { params: Promise<{ id: string }> }

function mapDetailRow(row: Record<string, unknown>) {
  return {
    id: row.id,
    companyName: row.company_name,
    roleName: row.role_name,
    companyGroup: row.company_group,
    industry: row.industry,
    employmentType: row.employment_type,
    sourcePlatform: row.source_platform,
    postingUrl: row.posting_url,
    postingTitle: row.posting_title,
    postingSummary: row.posting_summary,
    location: row.location,
    salaryInfo: row.salary_info,
    currentStage: row.current_stage,
    resultStatus: row.result_status,
    appliedAt: row.applied_at,
    resultAnnouncedAt: row.result_announced_at,
    lastActivityAt: row.last_activity_at,
    endedAt: row.ended_at,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapLinkedAssetRow(row: Record<string, unknown>) {
  const asset = (row.assets ?? {}) as Record<string, unknown>

  return {
    id: asset.id,
    title: asset.title,
    type: asset.type,
    externalUrl: asset.external_url,
    fileUrl: asset.file_url,
    linkedAt: row.created_at,
    usageType: row.usage_type,
  }
}

function mapScheduleEventRow(row: Record<string, unknown>) {
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    startAt: row.start_at,
    endAt: row.end_at,
    description: row.description,
    status: row.status,
    allDay: row.all_day,
    stage: row.stage,
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } },
      { status: 401 }
    )
  }

  const { id } = await context.params

  const { data, error } = await supabase
    .from('applications')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (error || !data) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '지원 항목을 찾을 수 없습니다.' } },
      { status: 404 }
    )
  }

  const [{ data: histories }, { data: assetLinks }, { data: scheduleEvents }] = await Promise.all([
    supabase
      .from('application_stage_histories')
      .select('id, previous_stage, next_stage, memo, changed_at')
      .eq('application_id', id)
      .order('changed_at', { ascending: false }),
    supabase
      .from('application_asset_links')
      .select('id, usage_type, created_at, assets(id, title, type, external_url, file_url)')
      .eq('application_id', id),
    supabase
      .from('schedule_events')
      .select('id, title, type, start_at, end_at, description, status, all_day, stage')
      .eq('application_id', id)
      .order('start_at', { ascending: true }),
  ])

  const stageHistories = (histories ?? []).map((h) => ({
    id: h.id,
    previousStage: h.previous_stage,
    nextStage: h.next_stage,
    memo: h.memo,
    changedAt: h.changed_at,
  }))

  return NextResponse.json({
    success: true,
    data: {
      application: mapDetailRow(data as Record<string, unknown>),
      stageHistories,
      linkedAssets: (assetLinks ?? []).map((link) => mapLinkedAssetRow(link as Record<string, unknown>)),
      scheduleEvents: (scheduleEvents ?? []).map((event) => mapScheduleEventRow(event as Record<string, unknown>)),
    },
  })
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } },
      { status: 401 }
    )
  }

  const { id } = await context.params

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: '올바른 JSON 형식이 아닙니다.' } },
      { status: 400 }
    )
  }

  const parsed = createApplicationSchema.partial().safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Validation failed' } },
      { status: 400 }
    )
  }

  const input = parsed.data

  const { data: existingApplication, error: existingError } = await supabase
    .from('applications')
    .select('current_stage, result_status, ended_at')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (existingError || !existingApplication) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '지원 항목을 찾을 수 없습니다.' } },
      { status: 404 }
    )
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }

  if (input.companyName !== undefined) updates.company_name = input.companyName
  if (input.roleName !== undefined) updates.role_name = input.roleName
  if (input.companyGroup !== undefined) updates.company_group = input.companyGroup
  if (input.industry !== undefined) updates.industry = input.industry
  if (input.employmentType !== undefined) updates.employment_type = input.employmentType
  if (input.sourcePlatform !== undefined) updates.source_platform = input.sourcePlatform
  if (input.postingUrl !== undefined) updates.posting_url = input.postingUrl || null
  if (input.postingTitle !== undefined) updates.posting_title = input.postingTitle
  if (input.postingSummary !== undefined) updates.posting_summary = input.postingSummary
  if (input.appliedAt !== undefined) updates.applied_at = input.appliedAt
  if (input.notes !== undefined) updates.notes = input.notes

  if (input.resultStatus !== undefined) updates.result_status = input.resultStatus

  const nextStage = (input.currentStage ?? existingApplication.current_stage) as ApplicationStage
  const nextResultStatus = (input.resultStatus ?? existingApplication.result_status) as ResultStatus
  const now = new Date().toISOString()
  const wasEnded = isEndedApplication(
    existingApplication.current_stage as ApplicationStage,
    existingApplication.result_status as ResultStatus,
  )
  const nextEnded = isEndedApplication(nextStage, nextResultStatus)

  if (input.currentStage !== undefined) {
    updates.current_stage = input.currentStage
  }

  updates.ended_at = nextEnded
    ? (wasEnded ? (existingApplication.ended_at ?? now) : now)
    : null

  const { data: rows, error: updateError } = await supabase
    .from('applications')
    .update(updates)
    .eq('id', id)
    .eq('user_id', user.id)
    .select('*')

  if (updateError) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: updateError.message } },
      { status: 500 }
    )
  }

  if (!rows || rows.length === 0) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '지원 항목을 찾을 수 없습니다.' } },
      { status: 404 }
    )
  }

  return NextResponse.json({
    success: true,
    data: { application: mapDetailRow(rows[0] as Record<string, unknown>) },
  })
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } },
      { status: 401 }
    )
  }

  const { id } = await context.params

  const { data: rows, error } = await supabase
    .from('applications')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id')

  if (error) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: '지원 정보를 불러오지 못했습니다.' } },
      { status: 500 }
    )
  }

  if (!rows || rows.length === 0) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '지원 항목을 찾을 수 없습니다.' } },
      { status: 404 }
    )
  }

  return NextResponse.json({ success: true, data: { id } })
}
