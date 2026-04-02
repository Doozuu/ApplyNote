import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { APPLICATION_STAGES, isEndedApplication } from '@/constants/application-stage'
import type { ApplicationStage, ResultStatus } from '@/constants/application-stage'

type RouteContext = { params: Promise<{ id: string }> }

const stageChangeSchema = z.object({
  nextStage: z.enum(APPLICATION_STAGES as [string, ...string[]]),
  memo: z.string().optional(),
})

export async function POST(request: NextRequest, context: RouteContext) {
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

  const parsed = stageChangeSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Validation failed' } },
      { status: 400 }
    )
  }

  const { nextStage, memo } = parsed.data

  // Fetch current application
  const { data: app, error: fetchError } = await supabase
    .from('applications')
    .select('id, current_stage, result_status, user_id, ended_at')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !app) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: '지원 항목을 찾을 수 없습니다.' } },
      { status: 404 }
    )
  }

  const previousStage = app.current_stage as ApplicationStage
  const now = new Date().toISOString()
  const wasEnded = isEndedApplication(app.current_stage as ApplicationStage, app.result_status as ResultStatus)
  const isEnded = isEndedApplication(nextStage as ApplicationStage, app.result_status as ResultStatus)

  // Update application
  const { error: updateError } = await supabase
    .from('applications')
    .update({
      current_stage: nextStage as ApplicationStage,
      ended_at: isEnded ? (wasEnded ? (app.ended_at ?? now) : now) : null,
      last_activity_at: now,
      updated_at: now,
    })
    .eq('id', id)
    .eq('user_id', user.id)

  if (updateError) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: updateError.message } },
      { status: 500 }
    )
  }

  // Insert stage history
  await supabase.from('application_stage_histories').insert({
    application_id: id,
    changed_by: user.id,
    previous_stage: previousStage,
    next_stage: nextStage as ApplicationStage,
    memo: memo ?? null,
  })

  // Insert activity
  await supabase.from('activities').insert({
    user_id: user.id,
    type: 'stage_changed',
    title: `전형 단계가 변경됐어요`,
    application_id: id,
  })

  return NextResponse.json({
    success: true,
    data: { applicationId: id, previousStage, nextStage },
  })
}
