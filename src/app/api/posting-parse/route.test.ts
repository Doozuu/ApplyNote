import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from './route'

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

import { createClient } from '@/lib/supabase/server'

const mockUser = { id: 'user-123', email: 'test@example.com' }

function makeSupabaseMock() {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: mockUser }, error: null }),
    },
    from: vi.fn(),
  }
}

describe('POST /api/posting-parse', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.unstubAllGlobals()
  })

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock()
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/posting-parse', {
      method: 'POST',
      body: JSON.stringify({ sourceUrl: 'https://careers.kakao.com/jobs/123' }),
    })

    const res = await POST(req)

    expect(res.status).toBe(401)
  })

  it('returns 400 when sourceUrl is invalid', async () => {
    const supabase = makeSupabaseMock()
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/posting-parse', {
      method: 'POST',
      body: JSON.stringify({ sourceUrl: 'not-a-url' }),
    })
    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  it('returns 400 when sourceUrl points to a blocked internal address', async () => {
    const supabase = makeSupabaseMock()
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const req = new NextRequest('http://localhost:3000/api/posting-parse', {
      method: 'POST',
      body: JSON.stringify({ sourceUrl: 'http://127.0.0.1:3000/private' }),
    })
    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.error.code).toBe('VALIDATION_ERROR')
    expect(body.error.message).toContain('내부 네트워크 주소')
  })

  it('fetches the url, parses fields, and stores parse results', async () => {
    const insertParseResult = vi.fn().mockResolvedValue({ error: null })
    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'posting_parse_results') {
        return { insert: insertParseResult }
      }

      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue(`
          <html>
            <head>
              <title>카카오 | 백엔드 개발자</title>
              <meta property="og:description" content="대규모 트래픽 환경에서 백엔드 서비스를 개발합니다." />
            </head>
            <body>지원 마감 2026.04.15</body>
          </html>
        `),
      }),
    )

    const req = new NextRequest('http://localhost:3000/api/posting-parse', {
      method: 'POST',
      body: JSON.stringify({ sourceUrl: 'https://careers.kakao.com/jobs/123' }),
    })
    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data.companyName).toBe('카카오')
    expect(body.data.roleName).toBe('백엔드 개발자')
    expect(body.data.postingSummary).toContain('대규모 트래픽')
    expect(body.data.deadlineAt).toBe('2026-04-15')
    expect(body.data.sourcePlatform).toBe('company_site')
    expect(insertParseResult).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'user-123',
        source_url: 'https://careers.kakao.com/jobs/123',
        parsed_company_name: '카카오',
        parsed_role_name: '백엔드 개발자',
        parsed_deadline_at: '2026-04-15',
      }),
    )
  })
})
