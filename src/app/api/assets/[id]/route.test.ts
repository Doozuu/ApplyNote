import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { DELETE, GET, PATCH } from './route'

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

import { createClient } from '@/lib/supabase/server'

const mockUser = { id: 'user-123', email: 'test@example.com' }
const params = Promise.resolve({ id: 'asset-1' })

const mockAsset = {
  id: 'asset-1',
  user_id: 'user-123',
  type: 'cover_letter',
  title: '네이버 FE 자기소개서',
  file_url: null,
  external_url: null,
  content_text: '지원 동기 초안',
  version_label: 'v2',
  source_asset_id: null,
  created_at: '2026-03-28T10:00:00Z',
  updated_at: '2026-03-29T10:00:00Z',
  asset_tag_links: [
    {
      tag: {
        name: '백엔드',
      },
    },
  ],
  application_asset_links: [
    {
      usage_type: 'submitted',
      application: {
        id: 'app-1',
        company_name: '네이버',
        role_name: 'Frontend Engineer',
      },
    },
  ],
  cover_letter_items: [
    {
      id: 'item-1',
      question: '지원 동기',
      answer: '문제를 구조적으로 풀어내는 일을 좋아합니다.',
      sort_order: 0,
    },
  ],
}

function makeSupabaseMock() {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: mockUser }, error: null }),
    },
    from: vi.fn(),
  }
}

describe('GET /api/assets/[id]', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 404 when asset is not found', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: null, error: { code: 'PGRST116' } }),
          }),
        }),
      }),
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET(new NextRequest('http://localhost:3000/api/assets/asset-1'), { params })

    expect(res.status).toBe(404)
  })

  it('returns asset detail with linked applications and cover letter items', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: mockAsset, error: null }),
          }),
        }),
      }),
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await GET(new NextRequest('http://localhost:3000/api/assets/asset-1'), { params })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data.asset).toEqual({
      id: 'asset-1',
      type: 'cover_letter',
      title: '네이버 FE 자기소개서',
      fileUrl: null,
      externalUrl: null,
      contentText: '지원 동기 초안',
      versionLabel: 'v2',
      sourceAssetId: null,
      createdAt: '2026-03-28T10:00:00Z',
      updatedAt: '2026-03-29T10:00:00Z',
      tags: ['백엔드'],
    })
    expect(body.data.linkedApplications[0]).toEqual({
      applicationId: 'app-1',
      companyName: '네이버',
      roleName: 'Frontend Engineer',
      usageType: 'submitted',
    })
    expect(body.data.coverLetterItems[0].question).toBe('지원 동기')
  })
})

describe('PATCH /api/assets/[id]', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 400 when update payload is invalid', async () => {
    const supabase = makeSupabaseMock()
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await PATCH(
      new NextRequest('http://localhost:3000/api/assets/asset-1', {
        method: 'PATCH',
        body: JSON.stringify({ fileUrl: 'not-a-url' }),
      }),
      { params },
    )
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  it('updates asset and returns normalized response', async () => {
    const updatedAsset = { ...mockAsset, title: '네이버 FE 자기소개서 v3', version_label: 'v3' }
    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'assets') {
        return {
          update: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                select: vi.fn().mockResolvedValue({ data: [updatedAsset], error: null }),
              }),
            }),
          }),
        }
      }

      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await PATCH(
      new NextRequest('http://localhost:3000/api/assets/asset-1', {
        method: 'PATCH',
        body: JSON.stringify({ title: '네이버 FE 자기소개서 v3', versionLabel: 'v3' }),
      }),
      { params },
    )
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data.title).toBe('네이버 FE 자기소개서 v3')
    expect(body.data.versionLabel).toBe('v3')
  })

  it('replaces cover letter items when they are provided', async () => {
    const deleteCoverLetterItems = vi.fn().mockReturnValue({
      eq: vi.fn().mockResolvedValue({ error: null }),
    })
    const insertCoverLetterItems = vi.fn().mockResolvedValue({ error: null })
    const supabase = makeSupabaseMock()

    supabase.from.mockImplementation((table: string) => {
      if (table === 'assets') {
        return {
          update: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                select: vi.fn().mockResolvedValue({ data: [mockAsset], error: null }),
              }),
            }),
          }),
        }
      }

      if (table === 'cover_letter_items') {
        return {
          delete: deleteCoverLetterItems,
          insert: insertCoverLetterItems,
        }
      }

      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await PATCH(
      new NextRequest('http://localhost:3000/api/assets/asset-1', {
        method: 'PATCH',
        body: JSON.stringify({
          title: '네이버 FE 자기소개서',
          coverLetterItems: [
            { question: '지원 동기', answer: '새 답변' },
            { question: '협업 경험', answer: '프로젝트 협업 사례' },
          ],
        }),
      }),
      { params },
    )

    expect(res.status).toBe(200)
    expect(deleteCoverLetterItems).toHaveBeenCalled()
    expect(insertCoverLetterItems).toHaveBeenCalledWith([
      { asset_id: 'asset-1', question: '지원 동기', answer: '새 답변', sort_order: 0 },
      { asset_id: 'asset-1', question: '협업 경험', answer: '프로젝트 협업 사례', sort_order: 1 },
    ])
  })
})

describe('DELETE /api/assets/[id]', () => {
  beforeEach(() => vi.clearAllMocks())

  it('deletes the asset and returns its id', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockReturnValue({
      delete: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            select: vi.fn().mockResolvedValue({ data: [{ id: 'asset-1' }], error: null }),
          }),
        }),
      }),
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await DELETE(new NextRequest('http://localhost:3000/api/assets/asset-1', { method: 'DELETE' }), { params })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.data.id).toBe('asset-1')
  })
})
