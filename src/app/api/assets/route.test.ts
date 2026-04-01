import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'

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

describe('GET /api/assets', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    const supabase = makeSupabaseMock()
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET(new NextRequest('http://localhost:3000/api/assets'))

    expect(res.status).toBe(401)
  })

  it('returns paginated assets with usedCount', async () => {
    const supabase = makeSupabaseMock()
    const orderMock = vi.fn().mockReturnValue({
      range: vi.fn().mockResolvedValue({
        data: [
          {
            id: 'asset-1',
            type: 'resume',
            title: 'Frontend Resume v3',
            file_url: 'https://example.com/resume.pdf',
            external_url: null,
            version_label: 'v3',
            updated_at: '2026-03-28T10:00:00Z',
            application_asset_links: [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }],
          },
        ],
        error: null,
        count: 1,
      }),
    })

    supabase.from.mockImplementation((table: string) => {
      if (table === 'assets') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              order: orderMock,
            }),
          }),
        }
      }
      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET(new NextRequest('http://localhost:3000/api/assets?page=1&pageSize=20'))
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data[0]).toEqual({
      id: 'asset-1',
      type: 'resume',
      title: 'Frontend Resume v3',
      fileUrl: 'https://example.com/resume.pdf',
      externalUrl: null,
      versionLabel: 'v3',
      updatedAt: '2026-03-28T10:00:00Z',
      usedCount: 4,
      tags: [],
    })
    expect(body.meta).toEqual({
      page: 1,
      pageSize: 20,
      total: 1,
    })
  })
})

describe('POST /api/assets', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 400 when no content source is provided', async () => {
    const supabase = makeSupabaseMock()
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await POST(
      new NextRequest('http://localhost:3000/api/assets', {
        method: 'POST',
        body: JSON.stringify({
          type: 'resume',
          title: 'Frontend Resume v3',
        }),
      }),
    )
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  it('creates an asset and writes activity', async () => {
    const insertActivity = vi.fn().mockResolvedValue({ error: null })
    const insertTagLinks = vi.fn().mockResolvedValue({ error: null })
    const supabase = makeSupabaseMock()

    supabase.from.mockImplementation((table: string) => {
      if (table === 'assets') {
        return {
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockResolvedValue({
              data: [
                {
                  id: 'asset-1',
                  type: 'resume',
                  title: 'Frontend Resume v3',
                  file_url: 'https://example.com/resume.pdf',
                  external_url: null,
                  version_label: 'v3',
                  content_text: null,
                  created_at: '2026-03-28T10:00:00Z',
                  updated_at: '2026-03-28T10:00:00Z',
                },
              ],
              error: null,
            }),
          }),
        }
      }

      if (table === 'activities') {
        return { insert: insertActivity }
      }

      if (table === 'tags') {
        return {
          upsert: vi.fn().mockReturnValue({
            select: vi.fn().mockResolvedValue({
              data: [
                { id: 'tag-1', name: '백엔드' },
                { id: 'tag-2', name: '2026 상반기' },
              ],
              error: null,
            }),
          }),
        }
      }

      if (table === 'asset_tag_links') {
        return {
          insert: insertTagLinks,
        }
      }

      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await POST(
      new NextRequest('http://localhost:3000/api/assets', {
        method: 'POST',
        body: JSON.stringify({
          type: 'resume',
          title: 'Frontend Resume v3',
          fileUrl: 'https://example.com/resume.pdf',
          versionLabel: 'v3',
          tags: ['백엔드', '2026 상반기'],
        }),
      }),
    )
    const body = await res.json()

    expect(res.status).toBe(201)
    expect(body.success).toBe(true)
    expect(body.data.title).toBe('Frontend Resume v3')
    expect(insertActivity).toHaveBeenCalledWith({
      user_id: 'user-123',
      type: 'asset_created',
      title: '지원 자료가 생성됐어요',
      asset_id: 'asset-1',
    })
    expect(insertTagLinks).toHaveBeenCalledWith([
      { asset_id: 'asset-1', tag_id: 'tag-1' },
      { asset_id: 'asset-1', tag_id: 'tag-2' },
    ])
  })

  it('accepts a storage path for uploaded files', async () => {
    const insertActivity = vi.fn().mockResolvedValue({ error: null })
    const supabase = makeSupabaseMock()

    supabase.from.mockImplementation((table: string) => {
      if (table === 'assets') {
        return {
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockResolvedValue({
              data: [
                {
                  id: 'asset-3',
                  type: 'resume',
                  title: 'Storage Resume',
                  file_url: 'user-123/123456789-resume.pdf',
                  external_url: null,
                  version_label: null,
                  content_text: null,
                  created_at: '2026-03-28T10:00:00Z',
                  updated_at: '2026-03-28T10:00:00Z',
                },
              ],
              error: null,
            }),
          }),
        }
      }

      if (table === 'activities') {
        return { insert: insertActivity }
      }

      return {
        insert: vi.fn().mockResolvedValue({ error: null }),
      }
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await POST(
      new NextRequest('http://localhost:3000/api/assets', {
        method: 'POST',
        body: JSON.stringify({
          type: 'resume',
          title: 'Storage Resume',
          fileUrl: 'user-123/123456789-resume.pdf',
        }),
      }),
    )

    expect(res.status).toBe(201)
  })

  it('reuses existing tags without failing on unique constraints', async () => {
    const insertActivity = vi.fn().mockResolvedValue({ error: null })
    const insertTagLinks = vi.fn().mockResolvedValue({ error: null })
    const upsertTags = vi.fn().mockReturnValue({
      select: vi.fn().mockResolvedValue({
        data: [
          { id: 'tag-1', name: '백엔드' },
          { id: 'tag-2', name: '면접' },
        ],
        error: null,
      }),
    })
    const supabase = makeSupabaseMock()

    supabase.from.mockImplementation((table: string) => {
      if (table === 'assets') {
        return {
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockResolvedValue({
              data: [
                {
                  id: 'asset-4',
                  type: 'document',
                  title: 'Interview Notes',
                  file_url: null,
                  external_url: null,
                  version_label: null,
                  content_text: 'memo',
                  created_at: '2026-03-28T10:00:00Z',
                  updated_at: '2026-03-28T10:00:00Z',
                },
              ],
              error: null,
            }),
          }),
        }
      }

      if (table === 'tags') {
        return {
          upsert: upsertTags,
        }
      }

      if (table === 'asset_tag_links') {
        return {
          insert: insertTagLinks,
        }
      }

      if (table === 'activities') {
        return { insert: insertActivity }
      }

      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await POST(
      new NextRequest('http://localhost:3000/api/assets', {
        method: 'POST',
        body: JSON.stringify({
          type: 'document',
          title: 'Interview Notes',
          contentText: 'memo',
          tags: ['백엔드', '면접'],
        }),
      }),
    )
    const body = await res.json()

    expect(res.status).toBe(201)
    expect(body.success).toBe(true)
    expect(upsertTags).toHaveBeenCalledWith(
      [
        { user_id: 'user-123', name: '백엔드', category: 'asset' },
        { user_id: 'user-123', name: '면접', category: 'asset' },
      ],
      { onConflict: 'user_id,name,category' },
    )
    expect(insertTagLinks).toHaveBeenCalledWith([
      { asset_id: 'asset-4', tag_id: 'tag-1' },
      { asset_id: 'asset-4', tag_id: 'tag-2' },
    ])
  })

  it('creates cover letter items when creating a cover letter asset', async () => {
    const supabase = makeSupabaseMock()
    const insertCoverLetterItems = vi.fn().mockResolvedValue({ error: null })

    supabase.from.mockImplementation((table: string) => {
      if (table === 'assets') {
        return {
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockResolvedValue({
              data: [
                {
                  id: 'asset-2',
                  type: 'cover_letter',
                  title: '카카오 백엔드 자기소개서',
                  file_url: null,
                  external_url: null,
                  version_label: null,
                  content_text: null,
                  created_at: '2026-03-28T10:00:00Z',
                  updated_at: '2026-03-28T10:00:00Z',
                },
              ],
              error: null,
            }),
          }),
        }
      }

      if (table === 'cover_letter_items') {
        return { insert: insertCoverLetterItems }
      }

      if (table === 'activities') {
        return { insert: vi.fn().mockResolvedValue({ error: null }) }
      }

      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await POST(
      new NextRequest('http://localhost:3000/api/assets', {
        method: 'POST',
        body: JSON.stringify({
          type: 'cover_letter',
          title: '카카오 백엔드 자기소개서',
          coverLetterItems: [
            { question: '지원 동기', answer: '사용자를 돕는 제품을 만들고 싶습니다.' },
            { question: '협업 경험', answer: '서비스 운영 중 장애 대응 경험이 있습니다.' },
          ],
        }),
      }),
    )

    expect(res.status).toBe(201)
    expect(insertCoverLetterItems).toHaveBeenCalledWith([
      {
        asset_id: 'asset-2',
        question: '지원 동기',
        answer: '사용자를 돕는 제품을 만들고 싶습니다.',
        sort_order: 0,
      },
      {
        asset_id: 'asset-2',
        question: '협업 경험',
        answer: '서비스 운영 중 장애 대응 경험이 있습니다.',
        sort_order: 1,
      },
    ])
  })
})
