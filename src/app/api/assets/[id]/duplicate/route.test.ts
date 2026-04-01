import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from './route'

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

import { createClient } from '@/lib/supabase/server'

const mockUser = { id: 'user-123', email: 'test@example.com' }
const params = Promise.resolve({ id: 'asset-1' })

function makeSupabaseMock() {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: mockUser }, error: null }),
    },
    from: vi.fn(),
  }
}

describe('POST /api/assets/[id]/duplicate', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 404 when source asset is not found', async () => {
    const supabase = makeSupabaseMock()
    supabase.from.mockImplementation((table: string) => {
      if (table === 'assets') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({ data: null, error: { code: 'PGRST116' } }),
              }),
            }),
          }),
        }
      }
      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await POST(
      new NextRequest('http://localhost:3000/api/assets/asset-1/duplicate', {
        method: 'POST',
        body: JSON.stringify({ newTitle: 'Frontend Resume v4', versionLabel: 'v4' }),
      }),
      { params },
    )

    expect(res.status).toBe(404)
  })

  it('duplicates asset with a new title and sourceAssetId', async () => {
    const insertActivity = vi.fn().mockResolvedValue({ error: null })
    const supabase = makeSupabaseMock()

    supabase.from.mockImplementation((table: string) => {
      if (table === 'assets') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: {
                    id: 'asset-1',
                    user_id: 'user-123',
                    type: 'resume',
                    title: 'Frontend Resume v3',
                    file_url: 'https://example.com/resume-v3.pdf',
                    external_url: null,
                    content_text: null,
                    version_label: 'v3',
                  },
                  error: null,
                }),
              }),
            }),
          }),
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockResolvedValue({
              data: [
                {
                  id: 'asset-2',
                  type: 'resume',
                  title: 'Frontend Resume v4',
                  file_url: 'https://example.com/resume-v3.pdf',
                  external_url: null,
                  content_text: null,
                  version_label: 'v4',
                  source_asset_id: 'asset-1',
                  created_at: '2026-03-30T10:00:00Z',
                  updated_at: '2026-03-30T10:00:00Z',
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

      return {}
    })
    vi.mocked(createClient).mockResolvedValue(supabase as never)

    const res = await POST(
      new NextRequest('http://localhost:3000/api/assets/asset-1/duplicate', {
        method: 'POST',
        body: JSON.stringify({ newTitle: 'Frontend Resume v4', versionLabel: 'v4' }),
      }),
      { params },
    )
    const body = await res.json()

    expect(res.status).toBe(201)
    expect(body.success).toBe(true)
    expect(body.data.title).toBe('Frontend Resume v4')
    expect(body.data.sourceAssetId).toBe('asset-1')
    expect(insertActivity).toHaveBeenCalledWith({
      user_id: 'user-123',
      type: 'asset_created',
      title: '지원 자료가 복제됐어요',
      asset_id: 'asset-2',
    })
  })
})
