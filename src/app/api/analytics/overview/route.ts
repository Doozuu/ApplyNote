import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { filterApplicationsByPeriod, getAvailableAnalyticsPeriods, parseAnalyticsPeriod } from '../_shared'

const documentPassStages = new Set([
  'document_pass',
  'aptitude_test',
  'test_or_assignment',
  'first_interview',
  'second_interview',
  'final_interview',
  'offer',
])

const interviewStages = new Set([
  'first_interview',
  'second_interview',
  'final_interview',
  'offer',
])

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

  const period = parseAnalyticsPeriod(request.nextUrl.searchParams.get('period'))
  const { data, error } = await supabase
    .from('applications')
    .select('current_stage, applied_at, created_at, ended_at')
    .eq('user_id', user.id)

  if (error) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: '분석 데이터를 불러오지 못했습니다.' } },
      { status: 500 },
    )
  }

  const filtered = filterApplicationsByPeriod(data ?? [], period)
  const availablePeriods = getAvailableAnalyticsPeriods(data ?? [])
  const completedProcessDays = filtered
    .filter((row) => row.ended_at && row.applied_at)
    .map((row) => (new Date(row.ended_at as string).getTime() - new Date(`${row.applied_at as string}T00:00:00`).getTime()) / 86400000)

  const avgProcessDays = completedProcessDays.length > 0
    ? completedProcessDays.reduce((sum, value) => sum + value, 0) / completedProcessDays.length
    : null

  return NextResponse.json({
    success: true,
    data: {
      totalApplications: filtered.length,
      documentPassOrBeyondCount: filtered.filter((row) => documentPassStages.has(row.current_stage)).length,
      interviewOrBeyondCount: filtered.filter((row) => interviewStages.has(row.current_stage)).length,
      offerCount: filtered.filter((row) => row.current_stage === 'offer').length,
      avgProcessDays,
      availablePeriods,
    },
  })
}
