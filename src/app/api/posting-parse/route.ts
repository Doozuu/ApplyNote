import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import type { SourcePlatform } from '@/constants/application-stage'

const parsePostingSchema = z.object({
  sourceUrl: z.string().url('올바른 URL을 입력해주세요'),
})

function extractMetaContent(html: string, key: string) {
  const propertyRegex = new RegExp(`<meta[^>]+property=["']${key}["'][^>]+content=["']([^"']+)["'][^>]*>`, 'i')
  const nameRegex = new RegExp(`<meta[^>]+name=["']${key}["'][^>]+content=["']([^"']+)["'][^>]*>`, 'i')
  return html.match(propertyRegex)?.[1] ?? html.match(nameRegex)?.[1] ?? null
}

function extractTitle(html: string) {
  return html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() ?? null
}

function normalizeWhitespace(value: string | null) {
  return value?.replace(/\s+/g, ' ').trim() ?? null
}

function inferSourcePlatform(sourceUrl: string): SourcePlatform {
  const hostname = new URL(sourceUrl).hostname.toLowerCase()
  if (hostname.includes('saramin')) return 'saramin'
  if (hostname.includes('jobkorea')) return 'jobkorea'
  if (hostname.includes('wanted')) return 'wanted'
  if (hostname.includes('linkedin')) return 'linkedin'
  if (hostname) return 'company_site'
  return 'other'
}

function inferCompanyAndRole(title: string | null) {
  if (!title) return { companyName: null, roleName: null }

  const parts = title
    .split(/\s*[|·\-–—:]\s*/)
    .map((part) => part.trim())
    .filter(Boolean)

  if (parts.length >= 2) {
    return {
      companyName: parts[0] ?? null,
      roleName: parts[1] ?? null,
    }
  }

  return { companyName: null, roleName: title }
}

function extractDeadlineAt(html: string) {
  const match = html.match(/(20\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})/)
  if (!match) return null

  const [, year, month, day] = match
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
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

  const parsed = parsePostingSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Validation failed' } },
      { status: 400 },
    )
  }

  const sourceUrl = parsed.data.sourceUrl

  let html: string
  try {
    const response = await fetch(sourceUrl, {
      headers: {
        'User-Agent': 'ApplyNoteBot/1.0',
      },
    })

    if (!response.ok) {
      return NextResponse.json(
        { success: false, error: { code: 'FETCH_FAILED', message: '공고 페이지를 불러오지 못했습니다.' } },
        { status: 502 },
      )
    }

    html = await response.text()
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'FETCH_FAILED', message: '공고 페이지를 불러오지 못했습니다.' } },
      { status: 502 },
    )
  }

  const postingTitle = normalizeWhitespace(extractMetaContent(html, 'og:title') ?? extractTitle(html))
  const postingSummary = normalizeWhitespace(
    extractMetaContent(html, 'og:description') ?? extractMetaContent(html, 'description'),
  )
  const { companyName, roleName } = inferCompanyAndRole(postingTitle)
  const deadlineAt = extractDeadlineAt(html)
  const sourcePlatform = inferSourcePlatform(sourceUrl)

  await supabase.from('posting_parse_results').insert({
    user_id: user.id,
    source_url: sourceUrl,
    parsed_company_name: companyName,
    parsed_role_name: roleName,
    parsed_summary: postingSummary,
    parsed_deadline_at: deadlineAt,
    parser_name: 'metadata-parser',
  })

  return NextResponse.json({
    success: true,
    data: {
      sourceUrl,
      companyName,
      roleName,
      postingTitle,
      postingSummary,
      deadlineAt,
      sourcePlatform,
      parserName: 'metadata-parser',
    },
  })
}
