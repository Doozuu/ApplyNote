import { NextResponse, type NextRequest } from 'next/server'
import { isIP } from 'node:net'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import type { SourcePlatform } from '@/constants/application-stage'

const parsePostingSchema = z.object({
  sourceUrl: z.string().url('올바른 URL을 입력해주세요'),
})

const SAMPLE_POSTINGS: Record<
  string,
  {
    companyName: string
    roleName: string
    postingTitle: string
    postingSummary: string
    deadlineAt: string
    sourcePlatform: SourcePlatform
  }
> = {
  'sample://kakao-backend': {
    companyName: '카카오',
    roleName: '백엔드 개발자',
    postingTitle: '카카오 | 백엔드 개발자',
    postingSummary: '대규모 트래픽 환경에서 서비스 백엔드 API와 데이터 파이프라인을 설계하고 운영합니다.',
    deadlineAt: '2026-05-30',
    sourcePlatform: 'company_site',
  },
  'sample://naver-frontend': {
    companyName: '네이버',
    roleName: '프론트엔드 개발자',
    postingTitle: '네이버 | 프론트엔드 개발자',
    postingSummary: '사용자 경험 중심의 웹 인터페이스를 개발하고 성능 개선과 디자인 시스템 운영을 담당합니다.',
    deadlineAt: '2026-06-07',
    sourcePlatform: 'company_site',
  },
  'sample://daangn-design': {
    companyName: '당근',
    roleName: '프로덕트 디자이너',
    postingTitle: '당근 | 프로덕트 디자이너',
    postingSummary: '지역 기반 서비스의 핵심 사용자 흐름을 설계하고 제품 실험을 통해 UX를 개선합니다.',
    deadlineAt: '2026-06-14',
    sourcePlatform: 'company_site',
  },
}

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

function isPrivateIpv4(hostname: string) {
  if (hostname === '0.0.0.0') {
    return true
  }

  const parts = hostname.split('.').map((part) => Number(part))
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part))) {
    return false
  }

  const [a, b] = parts

  if (a === 10 || a === 127) {
    return true
  }

  if (a === 169 && b === 254) {
    return true
  }

  if (a === 172 && b >= 16 && b <= 31) {
    return true
  }

  if (a === 192 && b === 168) {
    return true
  }

  return false
}

function isPrivateIpv6(hostname: string) {
  const normalized = hostname.toLowerCase()

  return (
    normalized === '::1' ||
    normalized === '::' ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe80:')
  )
}

function validateFetchableSourceUrl(sourceUrl: string) {
  const url = new URL(sourceUrl)
  const protocol = url.protocol.toLowerCase()
  const hostname = url.hostname.toLowerCase()

  if (!['http:', 'https:'].includes(protocol)) {
    return 'http 또는 https 주소만 사용할 수 있습니다.'
  }

  if (hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local')) {
    return '내부 네트워크 주소는 사용할 수 없습니다.'
  }

  const ipVersion = isIP(hostname)
  if ((ipVersion === 4 && isPrivateIpv4(hostname)) || (ipVersion === 6 && isPrivateIpv6(hostname))) {
    return '내부 네트워크 주소는 사용할 수 없습니다.'
  }

  return null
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

  const samplePosting = SAMPLE_POSTINGS[sourceUrl]

  if (samplePosting) {
    await supabase.from('posting_parse_results').insert({
      user_id: user.id,
      source_url: sourceUrl,
      parsed_company_name: samplePosting.companyName,
      parsed_role_name: samplePosting.roleName,
      parsed_summary: samplePosting.postingSummary,
      parsed_deadline_at: samplePosting.deadlineAt,
      parser_name: 'sample-parser',
    })

    return NextResponse.json({
      success: true,
      data: {
        sourceUrl,
        companyName: samplePosting.companyName,
        roleName: samplePosting.roleName,
        postingTitle: samplePosting.postingTitle,
        postingSummary: samplePosting.postingSummary,
        deadlineAt: samplePosting.deadlineAt,
        sourcePlatform: samplePosting.sourcePlatform,
        parserName: 'sample-parser',
      },
    })
  }

  const blockedReason = validateFetchableSourceUrl(sourceUrl)

  if (blockedReason) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: blockedReason } },
      { status: 400 },
    )
  }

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
