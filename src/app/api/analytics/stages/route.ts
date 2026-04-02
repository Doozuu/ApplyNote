import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { filterApplicationsByPeriod, parseAnalyticsPeriod } from '../_shared'

const stageLabels = [
  { key: 'applied', label: '지원 완료', field: 'applied_count' },
  { key: 'document_pass', label: '서류 합격+', field: 'document_pass_count' },
  { key: 'test_or_assignment', label: '과제·테스트', field: 'test_or_assignment_count' },
  { key: 'interview', label: '면접 진행', field: 'interview_count' },
  { key: 'offer', label: '최종 합격', field: 'offer_count' },
  { key: 'rejected', label: '불합격', field: 'rejected_count' },
] as const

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
  const row = {
    applied_count: filtered.length,
    document_pass_count: filtered.filter((item) => ['document_pass', 'test_or_assignment', 'first_interview', 'second_interview', 'final_interview', 'offer'].includes(item.current_stage)).length,
    test_or_assignment_count: filtered.filter((item) => ['test_or_assignment', 'first_interview', 'second_interview', 'final_interview', 'offer'].includes(item.current_stage)).length,
    interview_count: filtered.filter((item) => ['first_interview', 'second_interview', 'final_interview', 'offer'].includes(item.current_stage)).length,
    offer_count: filtered.filter((item) => item.current_stage === 'offer').length,
    rejected_count: filtered.filter((item) => item.current_stage === 'rejected').length,
  } as Record<string, number | null>

  return NextResponse.json({
    success: true,
    data: stageLabels.map((stage) => ({
      key: stage.key,
      label: stage.label,
      count: row[stage.field] ?? 0,
    })),
  })
}
