import { NextResponse, type NextRequest } from 'next/server'
import { format, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import { createClient } from '@/lib/supabase/server'
import { filterApplicationsByPeriod, getApplicationReferenceDate, parseAnalyticsPeriod } from '../_shared'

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
    .select('applied_at, created_at, current_stage, ended_at')
    .eq('user_id', user.id)

  if (error) {
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: '분석 데이터를 불러오지 못했습니다.' } },
      { status: 500 },
    )
  }

  const filtered = filterApplicationsByPeriod(data ?? [], period)
  const grouped = filtered.reduce<Record<string, number>>((acc, item) => {
    const date = getApplicationReferenceDate(item)
    const key = format(date, 'yyyy-MM-01')
    acc[key] = (acc[key] ?? 0) + 1
    return acc
  }, {})

  return NextResponse.json({
    success: true,
    data: Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([monthBucket, count]) => ({
        month: format(parseISO(`${monthBucket}T00:00:00Z`), 'M월', { locale: ko }),
        count,
      })),
  })
}
