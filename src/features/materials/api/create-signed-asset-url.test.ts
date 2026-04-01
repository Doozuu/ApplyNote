import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createSignedAssetUrl } from './create-signed-asset-url'

const { mockSignedUrl } = vi.hoisted(() => ({
  mockSignedUrl: vi.fn(),
}))

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    storage: {
      from: () => ({
        createSignedUrl: mockSignedUrl,
      }),
    },
  }),
}))

describe('createSignedAssetUrl', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSignedUrl.mockResolvedValue({
      data: { signedUrl: 'https://signed.example.com/file.pdf' },
      error: null,
    })
  })

  it('creates a signed url for a private asset path', async () => {
    const signedUrl = await createSignedAssetUrl('user-123/123456789-resume.pdf')

    expect(mockSignedUrl).toHaveBeenCalledWith('user-123/123456789-resume.pdf', 600)
    expect(signedUrl).toBe('https://signed.example.com/file.pdf')
  })
})
